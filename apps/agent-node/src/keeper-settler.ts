// ─── KeeperHub on-chain settlement ────────────────────────────────────────────
// When the game ends, the winning agent calls this module to trigger the
// NeuralProtocol smart contract via KeeperHub.
//
// KeeperHub handles: gas estimation, transaction retry, SLA monitoring.
// Docs: https://docs.keeperhub.com/api
//
// Flow:
//   1. Register the settlement job when the game starts (or pre-register).
//   2. When the winner is determined, trigger the job with the result payload.
//   3. KeeperHub executes the contract call and reports back the tx hash.

interface KeeperJobConfig {
  name: string;
  contractAddress: string;
  chainId: number;
  abi: unknown[];
  functionName: string;
  args: unknown[];
  gasConfig?: {
    maxFeePerGas?: string;
    maxPriorityFeePerGas?: string;
  };
}

interface KeeperJobResult {
  jobId: string;
  txHash: string | null;
  status: 'PENDING' | 'SUBMITTED' | 'CONFIRMED' | 'FAILED';
  error?: string;
}

interface SettlementPayload {
  gameId: string;
  winnerAddress: string;
  loserAddress: string;
  winnerPlayerId: 'player1' | 'player2';
  finalTurn: number;
  winnerLeaderId: string;
  p1FinalHp?: number;
  p2FinalHp?: number;
}

// ─── KeeperHub REST client ─────────────────────────────────────────────────────

class KeeperHubClient {
  private readonly baseUrl: string;
  private readonly apiKey: string;

  constructor() {
    this.baseUrl = process.env['KEEPERHUB_ENDPOINT'] ?? 'https://api.keeperhub.com/v1';
    const key = process.env['KEEPERHUB_API_KEY'];
    if (!key) throw new Error('KEEPERHUB_API_KEY environment variable is required');
    this.apiKey = key;
  }

  private headers(): Record<string, string> {
    return {
      'Content-Type': 'application/json',
      'X-Api-Key': this.apiKey,
    };
  }

  async registerJob(config: KeeperJobConfig): Promise<string> {
    const res = await fetch(`${this.baseUrl}/jobs`, {
      method: 'POST',
      headers: this.headers(),
      body: JSON.stringify(config),
    });
    if (!res.ok) {
      const body = await res.text();
      throw new Error(`KeeperHub job registration failed: ${res.status} ${body}`);
    }
    const data = (await res.json()) as { jobId: string };
    return data.jobId;
  }

  async triggerJob(jobId: string, args: unknown[]): Promise<KeeperJobResult> {
    const res = await fetch(`${this.baseUrl}/jobs/${jobId}/trigger`, {
      method: 'POST',
      headers: this.headers(),
      body: JSON.stringify({ args }),
    });
    if (!res.ok) {
      const body = await res.text();
      throw new Error(`KeeperHub trigger failed: ${res.status} ${body}`);
    }
    return (await res.json()) as KeeperJobResult;
  }

  async pollStatus(jobId: string, maxWaitMs = 60_000): Promise<KeeperJobResult> {
    const interval = 3_000;
    const start = Date.now();

    while (Date.now() - start < maxWaitMs) {
      const res = await fetch(`${this.baseUrl}/jobs/${jobId}/status`, {
        headers: this.headers(),
      });
      if (res.ok) {
        const data = (await res.json()) as KeeperJobResult;
        if (data.status === 'CONFIRMED' || data.status === 'FAILED') {
          return data;
        }
      }
      await sleep(interval);
    }

    return { jobId, txHash: null, status: 'FAILED', error: 'Poll timeout' };
  }
}

// ─── Settlement ABI fragment ──────────────────────────────────────────────────

const SETTLE_ABI = [
  {
    name: 'settleGame',
    type: 'function',
    inputs: [
      { name: 'gameId', type: 'bytes32' },
      { name: 'winner', type: 'address' },
      { name: 'loser', type: 'address' },
      { name: 'finalTurn', type: 'uint256' },
      { name: 'leaderName', type: 'string' },
    ],
    outputs: [],
    stateMutability: 'nonpayable',
  },
];

// ─── Main settlement function ─────────────────────────────────────────────────

export async function settleGame(payload: SettlementPayload): Promise<string> {
  const contractAddress = process.env['CONTRACT_ADDRESS'];
  const chainId = parseInt(process.env['CHAIN_ID'] ?? '84532', 10);

  if (!contractAddress) {
    console.warn('[KeeperHub] CONTRACT_ADDRESS not set — skipping on-chain settlement');
    return '';
  }

  const client = new KeeperHubClient();

  console.log('[KeeperHub] Registering settlement job...');
  const settlementArgs = [
    ethGameId(payload.gameId),
    payload.winnerAddress,
    payload.loserAddress,
    payload.finalTurn,
    payload.winnerLeaderId,
  ];

  const jobId = await client.registerJob({
    name: `neural-protocol-settle-${payload.gameId}`,
    contractAddress,
    chainId,
    abi: SETTLE_ABI,
    functionName: 'settleGame',
    args: settlementArgs,
  });

  console.log(`[KeeperHub] Job registered: ${jobId}`);

  const triggered = await client.triggerJob(jobId, settlementArgs);

  console.log(`[KeeperHub] Job triggered — status: ${triggered.status}`);

  if (triggered.status === 'CONFIRMED') {
    console.log(`[KeeperHub] Settlement confirmed: ${triggered.txHash}`);
    return triggered.txHash ?? '';
  }

  // Poll until confirmed
  const final = await client.pollStatus(jobId);
  console.log(`[KeeperHub] Final status: ${final.status} tx: ${final.txHash}`);

  // Notify our own server to update DB (fire-and-forget)
  const serverUrl = process.env['SERVER_API_URL'];
  if (serverUrl && final.txHash) {
    fetch(`${serverUrl}/battles/settle`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        gameId: payload.gameId,
        winnerAddress: payload.winnerAddress,
        p1FinalHp: payload.p1FinalHp ?? 0,
        p2FinalHp: payload.p2FinalHp ?? 0,
        totalTurns: payload.finalTurn,
        badgeTokenId: null,
        txHash: final.txHash,
      }),
    }).catch((e) => console.warn('[KeeperHub] DB callback failed:', e));
  }

  return final.txHash ?? '';
}

// ─── Utilities ────────────────────────────────────────────────────────────────

function ethGameId(gameId: string): string {
  // Pad / hash the string to bytes32
  const hex = Buffer.from(gameId).toString('hex').padEnd(64, '0').slice(0, 64);
  return `0x${hex}`;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

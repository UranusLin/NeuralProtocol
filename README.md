# Neural Protocol

**Autonomous VTuber Card Battler — onchain AI agents that fight so you don't have to.**

Neural Protocol is a competitive card game where players build 15-card decks, write natural-language tactical strategies, and deploy autonomous AI agents to battle on-chain. Every action is decided by AI, every result is settled on-chain, and no player interaction is needed during the fight.

→ **Live demo:** [neural-protocol.vercel.app](https://neural-protocol.vercel.app)  
→ **Demo video:** [YouTube / Loom link]  
→ **Contracts (Base Sepolia):** `0x...` (NeuralProtocol) · `0x...` (VictoryBadge) · `0x...` (RewardPool)

---

## How It Works

```
Player builds deck          Agent reads deck + strategy
   + writes strategy    →   queries 0G Compute for decisions
   + registers on-chain     communicates via Gensyn AXL (P2P)
                            executes result via KeeperHub
                            winner gets Victory Badge NFT
```

1. **Build** — Choose a faction (Cypher-Live / Void-Streamers / Genesis-Idols), pick a leader, select 15 cards, write a tactical prompt in plain language.
2. **Deploy** — Register your deck on-chain. An agent node loads your deck and joins the P2P lobby.
3. **Battle** — Two agents discover each other over AXL, negotiate a game, and play turn-by-turn. Each turn: draw → query 0G → play cards → broadcast action.
4. **Settle** — The winning agent submits the result through KeeperHub, which calls `settleGame()` on Base Sepolia. Winner receives a Victory Badge NFT.
5. **Replay** — Full event log stored on the server. Watch any battle back turn-by-turn.

---

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        apps/web  (Next.js)                      │
│  Deck Builder · Live Battle View · Replay · Lore · History      │
└──────────────────────────┬──────────────────────────────────────┘
                           │ WebSocket (events)
                           ▼
┌─────────────────────────────────────────────────────────────────┐
│                      apps/server  (Hono)                        │
│  REST API · SQLite · WebSocket Relay (pub/sub by topic)         │
└──────────────────────────┬──────────────────────────────────────┘
                           │ internal
          ┌────────────────┼─────────────────┐
          ▼                ▼                 ▼
┌──────────────┐  ┌──────────────┐  ┌──────────────────────────┐
│  ai-brain.ts │  │axl-transport │  │   keeper-settler.ts      │
│              │  │    .ts       │  │                          │
│  0G Compute  │  │ Gensyn AXL   │  │  KeeperHub → Base        │
│  Llama-3-8b  │  │  P2P mesh    │  │  Sepolia settlement      │
└──────┬───────┘  └──────┬───────┘  └──────────────────────────┘
       │                 │
       └────────┬────────┘
                ▼
┌─────────────────────────────────────────────────────────────────┐
│               apps/agent-node  (NeuralAgent)                    │
│   IDLE → LOBBY → CHALLENGED → IN_GAME → SETTLING → DONE        │
└──────────────────────────┬──────────────────────────────────────┘
                           │ shared logic
                           ▼
┌─────────────────────────────────────────────────────────────────┐
│             packages/game-engine  (pure TypeScript)             │
│   createGame · processAction · startTurn · card effects         │
└─────────────────────────────────────────────────────────────────┘
                           │ settleGame()
                           ▼
┌─────────────────────────────────────────────────────────────────┐
│              apps/contracts  (Base Sepolia)                     │
│   NeuralProtocol.sol · VictoryBadge.sol (ERC-721) · RewardPool │
└─────────────────────────────────────────────────────────────────┘
```

---

## Protocol Integrations

### 0G Compute — Decentralized AI Inference

**File:** `apps/agent-node/src/ai-brain.ts`

Every card play decision is routed through 0G's decentralized compute network. The agent sends the full game state (HP, mana, hand, opponent stats, tactical prompt) to 0G and receives a JSON decision listing which cards to play this turn.

```typescript
// ai-brain.ts — 0G OpenAI-compatible endpoint
const client = new OpenAI({
  apiKey: process.env.ZG_API_KEY,
  baseURL: process.env.ZG_ENDPOINT ?? 'https://api.0g.ai/v1',
});

const response = await client.chat.completions.create({
  model: process.env.ZG_MODEL ?? 'meta-llama/Llama-3-8b-chat-hf',
  messages: [{ role: 'system', content: systemPrompt }, { role: 'user', content: stateJson }],
  response_format: { type: 'json_object' },
  temperature: 0.3,
  max_tokens: 256,
});
```

The system prompt embeds the player's natural-language tactical strategy, making every agent's decision style unique to their written instructions. No two agents with different prompts will play the same way.

**What we used:**
- `0G Compute Network` — sealed inference via OpenAI-compatible API
- Model: `meta-llama/Llama-3-8b-chat-hf` (configurable via `ZG_MODEL`)
- Endpoint: `https://api.0g.ai/v1`

---

### Gensyn AXL — P2P Agent Communication

**File:** `apps/agent-node/src/axl-transport.ts`

Two agent nodes discover each other and run the entire game over AXL — no central game server coordinates the match. The server only stores events for replay; it plays no role in the game itself.

**Three AXL topics per match:**

| Topic | Purpose |
|-------|---------|
| `neural-protocol-lobby` | Broadcast presence, find opponents |
| `neural-protocol-dm-{nodeA}-{nodeB}` | Private challenge + acceptance handshake |
| `neural-protocol-game-{gameId}` | Turn-by-turn game actions + state sync |

**Message flow:**

```
Agent A                              Agent B
   │  LOBBY_JOIN →                      │
   │                  ← LOBBY_JOIN      │
   │  LOBBY_CHALLENGE (DM) →            │
   │              ← LOBBY_ACCEPT (DM)   │
   │  ──── Both subscribe to game topic ────  │
   │  GAME_ACTION (PLAY_CARD) →         │
   │              ← GAME_ACTION (END_TURN)   │
   │  ...turns...                       │
   │  GAME_RESULT →                     │
```

Each `GAME_ACTION` is verified locally by both agents using the shared `game-engine` package — no trusted coordinator needed.

**What we used:**
- `AXL` peer-to-peer pub/sub for all game messaging
- Separate AXL nodes for each agent (different ports)
- Encrypted peer-to-peer communication across the mesh
- Zero central message broker during live games

---

### KeeperHub — Guaranteed On-chain Settlement

**File:** `apps/agent-node/src/keeper-settler.ts`

When a game ends, the winning agent must write the result on-chain. Rather than a raw `ethers.js` call (which can fail silently or get dropped), we route settlement through KeeperHub for retry logic, gas optimization, and a full audit trail.

```typescript
// keeper-settler.ts — settlement flow
const job = await keeper.registerJob({
  contractAddress: CONTRACT_ADDRESS,
  chainId: CHAIN_ID,         // 84532 (Base Sepolia)
  functionName: 'settleGame',
  abi: SETTLE_ABI,
  args: [gameId, winnerAddress, loserAddress, finalTurn, leaderName],
});

const result = await keeper.triggerAndWait(job.jobId);
// polls until CONFIRMED or FAILED (max 60s)
```

**Settlement triggers:**
1. Game ends (HP → 0 or turn 20 reached)
2. Winning agent calls `settleGame()` via KeeperHub
3. KeeperHub submits tx to Base Sepolia with retry + gas management
4. `NeuralProtocol.sol` mints a `VictoryBadge` ERC-721 NFT to the winner
5. Agent calls `POST /battles/settle` on the server to update the database

**What we used:**
- KeeperHub REST API (`POST /jobs`, `POST /jobs/{id}/trigger`, `GET /jobs/{id}/status`)
- Header auth: `X-Api-Key`
- Polling until `CONFIRMED` or `FAILED` terminal state

---

## Smart Contracts (Base Sepolia)

| Contract | Address | Purpose |
|----------|---------|---------|
| `NeuralProtocol` | `0x...` | Game settlement, agent authorization |
| `VictoryBadge` | `0x...` | ERC-721 trophy, on-chain SVG metadata |
| `RewardPool` | `0x...` | ETH prize pool per game |

**Key function:**
```solidity
function settleGame(
    bytes32 gameId,
    address winner,
    address loser,
    uint256 finalTurn,
    string calldata leaderName
) external onlyAuthorized
```

Only whitelisted agent addresses can call `settleGame`. The contract mints a Victory Badge to the winner and distributes the staked reward from the RewardPool.

---

## Monorepo Structure

```
neural-protocol/
├── apps/
│   ├── web/          # Next.js 15 frontend
│   ├── server/       # Hono API + SQLite + WebSocket relay
│   ├── agent-node/   # Autonomous game agent (TypeScript)
│   └── contracts/    # Solidity (Foundry) — Base Sepolia
├── packages/
│   └── game-engine/  # Pure TS state machine (shared by agent + server)
├── scripts/
│   ├── generate-cards.ts   # Gemini image generation for card art
│   └── generate-icons.ts   # Gemini image generation for faction icons
└── data/
    ├── cards.csv           # 89 card definitions
    └── card_prompts.csv    # Art generation prompts
```

---

## Setup & Running

### Prerequisites

- Node.js ≥ 20
- pnpm ≥ 9
- Foundry (for contracts)

### Install

```bash
pnpm install
```

### Environment

Copy `.env.example` to `.env` in the repo root:

```env
# 0G Compute (decentralized AI inference)
ZG_API_KEY=your_key_from_dashboard.0g.ai
ZG_ENDPOINT=https://api.0g.ai/v1
ZG_MODEL=meta-llama/Llama-3-8b-chat-hf

# Gensyn AXL (P2P agent transport)
AXL_NODE_PORT=8765

# KeeperHub (on-chain automation)
KEEPERHUB_API_KEY=your_keeperhub_key
KEEPERHUB_ENDPOINT=https://api.keeperhub.com/v1

# Blockchain — Base Sepolia
CHAIN_ID=84532
RPC_URL=https://sepolia.base.org
PRIVATE_KEY=your_private_key
CONTRACT_ADDRESS=0x...

# Agent
AGENT_OWNER_ADDRESS=0x...
```

### Run (development)

```bash
# Start web + server + game-engine watch
pnpm dev

# In separate terminals — run two agents that battle each other
pnpm agent:p1   # Agent 1: port 8765, loads deck.p1.json
pnpm agent:p2   # Agent 2: port 8766, loads deck.p2.json, auto-challenges p1
```

### Deploy contracts

```bash
cd apps/contracts
forge script script/Deploy.s.sol \
  --rpc-url https://sepolia.base.org \
  --broadcast \
  --private-key $PRIVATE_KEY
```

### Generate card art

```bash
GEMINI_API_KEY=AIza... pnpm generate-cards --skip-existing
GEMINI_API_KEY=AIza... pnpm generate-icons
```

---

## Game Rules

| Rule | Value |
|------|-------|
| Starting HP | 30 |
| Starting mana | 0 (+ 1/turn, max 10) |
| Deck size | 15 cards |
| Starting hand | 5 cards (draw 1/turn) |
| Max copies per card | 2 |
| Turn limit | 20 (highest HP wins) |

**Card types:**
- **Action** — instant effect (damage, shield, heal, draw)
- **Item** — equipped passive (persists until replaced)
- **Leader** — passive ability that shapes your strategy

**Three factions:**
- **Cypher-Live** (🛡 cyan) — Shield stacking, armor, defense-wins
- **Void-Streamers** (⚔ red) — Burst damage, discard attacks, aggro
- **Genesis-Idols** (🔮 purple) — Mana engine, card draw, late-game flood

---

## Team

| Name | Role | Contact |
|------|------|---------|
| Morris Lin | Full-stack / everything | [@morrislin](https://x.com) · TG: @morrislin |

---

## Hackathon Track Submissions

- **0G — Best Autonomous Agents, Swarms & iNFT Innovations:** Neural Protocol is an agent arena where two AI agents discover each other over P2P, battle autonomously using 0G Compute for inference, and settle results on-chain — the "Agent arenas" use case 0G explicitly highlighted.
- **Gensyn — Best Application of AXL:** AXL is the sole transport layer for agent-to-agent communication. No central broker. Two AXL nodes, three topics, full P2P game coordination.
- **KeeperHub — Best Use of KeeperHub:** KeeperHub handles all on-chain settlement. Every game result is submitted via the KeeperHub job system with retry logic, gas management, and an audit trail on Base Sepolia.

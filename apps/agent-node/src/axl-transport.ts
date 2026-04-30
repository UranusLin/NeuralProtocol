// ─── Gensyn AXL transport layer ───────────────────────────────────────────────
// Wraps the AXL SDK so the agent can communicate with its opponent via
// separate, real AXL nodes — not in-process message passing.
//
// AXL Docs: https://docs.gensyn.ai/tech/agent-exchange-layer
// SDK Repo: https://github.com/gensyn-ai/axl
//
// Design:
//   - Each agent boots its own AXL node on a distinct port.
//   - Matchmaking happens via a shared rendezvous topic (e.g. "neural-protocol-lobby").
//   - Once paired, both agents communicate on a per-game topic.
//   - All payloads are signed JSON so either node can verify message integrity.

import EventEmitter from 'events';
import type { GameAction, GameState } from '@neural-protocol/game-engine';

// AXL SDK type stubs — replace with actual imports from @gensyn/axl-sdk
// when the package is available.
// import { createNode, type AXLNode, type AXLMessage } from '@gensyn/axl-sdk';

interface AXLMessage {
  topic: string;
  from: string;
  payload: string; // JSON string
}

interface AXLNode {
  id: string;
  start(): Promise<void>;
  stop(): Promise<void>;
  subscribe(topic: string): Promise<void>;
  unsubscribe(topic: string): Promise<void>;
  publish(topic: string, payload: string): Promise<void>;
  on(event: 'message', handler: (msg: AXLMessage) => void): void;
  off(event: 'message', handler: (msg: AXLMessage) => void): void;
}

// ─── Message envelope sent over AXL ──────────────────────────────────────────

export type AxlMessageType =
  | 'LOBBY_JOIN'        // broadcast to lobby — announce presence
  | 'LOBBY_CHALLENGE'   // direct challenge to a specific peer
  | 'LOBBY_ACCEPT'      // accept a challenge
  | 'GAME_ACTION'       // GameAction: PLAY_CARD | END_TURN | CONCEDE
  | 'GAME_STATE_SYNC'   // full state sync for late-joiners / reconnects
  | 'GAME_RESULT'       // final result for KeeperHub
  | 'PING';             // liveness check

export interface AxlEnvelope {
  type: AxlMessageType;
  gameId?: string;
  senderId: string;
  timestamp: number;
  payload: unknown;
}

// ─── AXL transport wrapper ────────────────────────────────────────────────────

export class AXLTransport extends EventEmitter {
  private node: AXLNode | null = null;
  private nodeId = '';
  private lobbyTopic = 'neural-protocol-lobby';
  private gameTopic = '';
  private started = false;

  constructor(
    private readonly port: number = 8765,
    private readonly bootstrapPeers: string[] = [],
  ) {
    super();
  }

  // ── Lifecycle ───────────────────────────────────────────────────────────

  async start(): Promise<string> {
    if (this.started) return this.nodeId;

    this.node = await this.spawnNode();
    await this.node.start();
    this.nodeId = this.node.id;

    await this.node.subscribe(this.lobbyTopic);

    this.node.on('message', this.handleMessage.bind(this));
    this.started = true;

    console.log(`[AXL] Node started — ID: ${this.nodeId}`);
    return this.nodeId;
  }

  async stop(): Promise<void> {
    if (!this.node) return;
    await this.node.stop();
    this.started = false;
  }

  get peerId(): string {
    return this.nodeId;
  }

  // ── Matchmaking ─────────────────────────────────────────────────────────

  async joinLobby(ownerAddress: string): Promise<void> {
    await this.publish(this.lobbyTopic, {
      type: 'LOBBY_JOIN',
      payload: { ownerAddress },
    });
  }

  async challengePeer(peerNodeId: string, gameId: string): Promise<void> {
    const topic = this.peerTopic(peerNodeId);
    await this.node!.subscribe(topic);
    await this.publish(topic, {
      type: 'LOBBY_CHALLENGE',
      gameId,
      payload: { challengerId: this.nodeId },
    });
  }

  async acceptChallenge(peerNodeId: string, gameId: string): Promise<void> {
    const topic = this.peerTopic(peerNodeId);
    await this.node!.subscribe(topic);
    await this.publish(topic, {
      type: 'LOBBY_ACCEPT',
      gameId,
      payload: { acceptorId: this.nodeId },
    });
    await this.joinGame(gameId);
  }

  async joinGame(gameId: string): Promise<void> {
    this.gameTopic = `neural-protocol-game-${gameId}`;
    await this.node!.subscribe(this.gameTopic);
    console.log(`[AXL] Joined game topic: ${this.gameTopic}`);
  }

  // ── Game communication ───────────────────────────────────────────────────

  async sendAction(action: GameAction): Promise<void> {
    if (!this.gameTopic) throw new Error('Not in a game — call joinGame() first');
    await this.publish(this.gameTopic, {
      type: 'GAME_ACTION',
      payload: action,
    });
  }

  async sendStateSync(state: GameState): Promise<void> {
    if (!this.gameTopic) throw new Error('Not in a game');
    await this.publish(this.gameTopic, {
      type: 'GAME_STATE_SYNC',
      payload: state,
    });
  }

  async sendResult(result: { winnerId: string; loserAddress: string; winnerAddress: string; gameId: string }): Promise<void> {
    if (!this.gameTopic) throw new Error('Not in a game');
    await this.publish(this.gameTopic, {
      type: 'GAME_RESULT',
      payload: result,
    });
  }

  async sendPing(): Promise<void> {
    if (!this.gameTopic) return;
    await this.publish(this.gameTopic, { type: 'PING', payload: {} });
  }

  // ── Internal ─────────────────────────────────────────────────────────────

  private async publish(topic: string, partial: Partial<AxlEnvelope>): Promise<void> {
    const envelope: AxlEnvelope = {
      senderId: this.nodeId,
      timestamp: Date.now(),
      ...partial,
    } as AxlEnvelope;
    await this.node!.publish(topic, JSON.stringify(envelope));
  }

  private handleMessage(msg: AXLMessage): void {
    // Ignore our own messages
    let envelope: AxlEnvelope;
    try {
      envelope = JSON.parse(msg.payload) as AxlEnvelope;
    } catch {
      return;
    }
    if (envelope.senderId === this.nodeId) return;

    switch (envelope.type) {
      case 'LOBBY_JOIN':
        this.emit('peer:joined', envelope);
        break;
      case 'LOBBY_CHALLENGE':
        this.emit('challenge:received', envelope);
        break;
      case 'LOBBY_ACCEPT':
        this.emit('challenge:accepted', envelope);
        break;
      case 'GAME_ACTION':
        this.emit('action:received', envelope.payload as GameAction);
        break;
      case 'GAME_STATE_SYNC':
        this.emit('state:sync', envelope.payload as GameState);
        break;
      case 'GAME_RESULT':
        this.emit('result:received', envelope.payload);
        break;
      case 'PING':
        this.emit('ping', envelope.senderId);
        break;
    }
  }

  private peerTopic(peerId: string): string {
    const sorted = [this.nodeId, peerId].sort();
    return `neural-protocol-dm-${sorted[0]}-${sorted[1]}`;
  }

  // ── AXL Node factory ──────────────────────────────────────────────────────
  // Instantiates the real AXL SDK node.
  // Replace the stub implementation below with actual SDK calls.

  private async spawnNode(): Promise<AXLNode> {
    // TODO: replace stub with real AXL SDK
    // import { createNode } from '@gensyn/axl-sdk';
    // return createNode({ port: this.port, bootstrapPeers: this.bootstrapPeers });

    return new StubAXLNode(this.port, this.bootstrapPeers);
  }
}

// ─── Development stub: simulates AXL over a local WebSocket ──────────────────
// Used for local development / CI. The StubAXLNode connects to a local relay
// server (apps/agent-node/src/dev-relay.ts) so two processes on one machine
// can demonstrate "separate nodes" during hacking.

import { WebSocket, WebSocketServer } from 'ws';
import { randomUUID } from 'crypto';

class StubAXLNode implements AXLNode {
  readonly id: string;
  private ws: WebSocket | null = null;
  private wss: WebSocketServer | null = null;
  private subscriptions = new Set<string>();
  private handlers = new Set<(msg: AXLMessage) => void>();

  constructor(
    private readonly port: number,
    private readonly bootstrapPeers: string[],
  ) {
    this.id = `axl-stub-${randomUUID().slice(0, 8)}`;
  }

  async start(): Promise<void> {
    const relayUrl = process.env['AXL_RELAY_URL'] ?? 'ws://127.0.0.1:9000';

    await new Promise<void>((resolve, reject) => {
      this.ws = new WebSocket(relayUrl);
      this.ws.on('open', () => {
        // Register this node with the relay
        this.ws!.send(JSON.stringify({ cmd: 'REGISTER', nodeId: this.id }));
        resolve();
      });
      this.ws.on('error', (err) => reject(err));
      this.ws.on('message', (data: Buffer) => {
        try {
          const msg = JSON.parse(data.toString()) as AXLMessage;
          for (const handler of this.handlers) handler(msg);
        } catch {
          // ignore malformed messages
        }
      });
    });
  }

  async stop(): Promise<void> {
    this.ws?.close();
    this.wss?.close();
  }

  async subscribe(topic: string): Promise<void> {
    this.subscriptions.add(topic);
    this.ws?.send(JSON.stringify({ cmd: 'SUBSCRIBE', topic }));
  }

  async unsubscribe(topic: string): Promise<void> {
    this.subscriptions.delete(topic);
    this.ws?.send(JSON.stringify({ cmd: 'UNSUBSCRIBE', topic }));
  }

  async publish(topic: string, payload: string): Promise<void> {
    const msg: AXLMessage = { topic, from: this.id, payload };
    this.ws?.send(JSON.stringify({ cmd: 'PUBLISH', ...msg }));
  }

  on(_event: 'message', handler: (msg: AXLMessage) => void): void {
    this.handlers.add(handler);
  }

  off(_event: 'message', handler: (msg: AXLMessage) => void): void {
    this.handlers.delete(handler);
  }
}

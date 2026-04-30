// ─── WebSocket relay — production version of dev-relay.ts ────────────────────
// Integrated into the Hono server (not a separate process).
// All agent nodes connect here for pub/sub message routing.
// Also records game events to SQLite as they flow through.

import { WebSocketServer, WebSocket } from 'ws';
import type { IncomingMessage } from 'http';
import type { Server } from 'http';
import { EventRepo, BattleRepo, PlayerRepo } from './db.js';

interface Client {
  ws: WebSocket;
  nodeId: string;
  subscriptions: Set<string>;
}

const clients = new Map<string, Client>();

interface RelayMessage {
  cmd: 'REGISTER' | 'SUBSCRIBE' | 'UNSUBSCRIBE' | 'PUBLISH';
  nodeId?: string;
  topic?: string;
  payload?: string;
}

interface AxlEnvelope {
  type: string;
  gameId?: string;
  senderId: string;
  payload: unknown;
  timestamp: number;
}

export function attachRelay(httpServer: Server): WebSocketServer {
  const wss = new WebSocketServer({ server: httpServer, path: '/relay' });

  wss.on('connection', (ws: WebSocket, _req: IncomingMessage) => {
    let nodeId = '';

    ws.on('message', (raw) => {
      let msg: RelayMessage;
      try {
        msg = JSON.parse(raw.toString()) as RelayMessage;
      } catch {
        return;
      }

      switch (msg.cmd) {
        case 'REGISTER': {
          nodeId = msg.nodeId ?? `node-${Date.now()}`;
          clients.set(nodeId, { ws, nodeId, subscriptions: new Set() });
          console.log(`[Relay] +node ${nodeId} (${clients.size} total)`);
          break;
        }

        case 'SUBSCRIBE': {
          const c = clients.get(nodeId);
          if (c && msg.topic) c.subscriptions.add(msg.topic);
          break;
        }

        case 'UNSUBSCRIBE': {
          const c = clients.get(nodeId);
          if (c && msg.topic) c.subscriptions.delete(msg.topic);
          break;
        }

        case 'PUBLISH': {
          if (!msg.topic || !msg.payload) break;

          // Intercept game events for persistence
          persistIfGameEvent(msg.topic, msg.payload);

          // Fan out to subscribers
          for (const [id, client] of clients.entries()) {
            if (id === nodeId) continue;
            if (!client.subscriptions.has(msg.topic)) continue;
            if (client.ws.readyState !== WebSocket.OPEN) continue;
            client.ws.send(JSON.stringify({
              topic: msg.topic,
              from: nodeId,
              payload: msg.payload,
            }));
          }
          break;
        }
      }
    });

    ws.on('close', () => {
      if (nodeId) {
        clients.delete(nodeId);
        console.log(`[Relay] -node ${nodeId} (${clients.size} remaining)`);
      }
    });
  });

  return wss;
}

// ─── Persist game events that flow through the relay ─────────────────────────

function persistIfGameEvent(topic: string, payload: string): void {
  if (!topic.startsWith('neural-protocol-game-')) return;

  let envelope: AxlEnvelope;
  try {
    envelope = JSON.parse(payload) as AxlEnvelope;
  } catch {
    return;
  }

  switch (envelope.type) {
    case 'GAME_STATE_SYNC': {
      // First state sync = game started. Register both players.
      const state = envelope.payload as {
        id: string;
        players: {
          player1: { id: string; leader: { id: string } };
          player2: { id: string; leader: { id: string } };
        };
      };
      const p1 = state.players.player1;
      const p2 = state.players.player2;

      PlayerRepo.upsert(p1.id);
      PlayerRepo.upsert(p2.id);

      try {
        BattleRepo.create(state.id, p1.id, p2.id, p1.leader.id, p2.leader.id);
      } catch {
        // Battle might already exist (idempotent)
      }
      break;
    }

    case 'GAME_ACTION': {
      const action = envelope.payload as { type: string; playerId: string; cardInstanceId?: string };
      const gameId = envelope.gameId ?? topic.replace('neural-protocol-game-', '');
      EventRepo.insert(gameId, 0, action.type, action.playerId, action);
      break;
    }

    case 'GAME_RESULT': {
      const result = envelope.payload as {
        gameId: string;
        winnerAddress: string;
        loserAddress: string;
      };
      // Settlement is triggered separately by KeeperHub callback;
      // here we just persist the preliminary result.
      console.log(`[Relay] Game over: ${result.gameId} winner=${result.winnerAddress}`);
      break;
    }
  }
}

// ─── HTTP callback: called by keeper-settler.ts after KeeperHub confirms tx ──

export interface SettleCallbackPayload {
  gameId: string;
  winnerAddress: string;
  p1FinalHp: number;
  p2FinalHp: number;
  totalTurns: number;
  badgeTokenId: number | null;
  txHash: string | null;
}

export function handleSettleCallback(payload: SettleCallbackPayload): void {
  BattleRepo.settle(
    payload.gameId,
    payload.winnerAddress,
    payload.p1FinalHp,
    payload.p2FinalHp,
    payload.totalTurns,
    payload.badgeTokenId,
    payload.txHash,
  );
}

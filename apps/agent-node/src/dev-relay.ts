// ─── Local development relay server ───────────────────────────────────────────
// Acts as a simple pub/sub relay so two agent processes on one machine can
// connect to the same "AXL network" during local development.
//
// Start with: npx tsx src/dev-relay.ts
// Two agents on ports 8765 and 8766 will both connect here on port 9000.

import { WebSocketServer, WebSocket } from 'ws';

interface Client {
  ws: WebSocket;
  nodeId: string;
  subscriptions: Set<string>;
}

const clients = new Map<string, Client>();
const wss = new WebSocketServer({ port: 9000 });

wss.on('connection', (ws) => {
  let nodeId = '';

  ws.on('message', (data) => {
    try {
      const msg = JSON.parse(data.toString()) as {
        cmd: string;
        nodeId?: string;
        topic?: string;
        from?: string;
        payload?: string;
      };

      switch (msg.cmd) {
        case 'REGISTER': {
          nodeId = msg.nodeId ?? `node-${Date.now()}`;
          clients.set(nodeId, { ws, nodeId, subscriptions: new Set() });
          console.log(`[Relay] Node registered: ${nodeId} (${clients.size} total)`);
          break;
        }

        case 'SUBSCRIBE': {
          const client = clients.get(nodeId);
          if (client && msg.topic) {
            client.subscriptions.add(msg.topic);
            console.log(`[Relay] ${nodeId} subscribed to: ${msg.topic}`);
          }
          break;
        }

        case 'UNSUBSCRIBE': {
          const client = clients.get(nodeId);
          if (client && msg.topic) client.subscriptions.delete(msg.topic);
          break;
        }

        case 'PUBLISH': {
          if (!msg.topic || !msg.payload) break;
          console.log(`[Relay] ${nodeId} → topic:${msg.topic} (${msg.payload.length} bytes)`);
          // Fan out to all subscribers of this topic (except sender)
          for (const [id, client] of clients.entries()) {
            if (id === nodeId) continue;
            if (!client.subscriptions.has(msg.topic)) continue;
            if (client.ws.readyState !== WebSocket.OPEN) continue;
            client.ws.send(JSON.stringify({ topic: msg.topic, from: nodeId, payload: msg.payload }));
          }
          break;
        }
      }
    } catch (err) {
      console.error('[Relay] Parse error:', err);
    }
  });

  ws.on('close', () => {
    if (nodeId) {
      clients.delete(nodeId);
      console.log(`[Relay] Node disconnected: ${nodeId} (${clients.size} remaining)`);
    }
  });
});

console.log('[Relay] Dev AXL relay started on ws://127.0.0.1:9000');

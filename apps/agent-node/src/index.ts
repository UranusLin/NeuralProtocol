// ─── Agent node entry point ────────────────────────────────────────────────────
// Usage:
//   npx tsx src/index.ts --port 8765 --deck ./deck.json
//   npx tsx src/index.ts --port 8766 --deck ./deck2.json --challenge <peerNodeId>
//
// The agent also exposes a local WebSocket on port (axlPort + 1000) so the
// Next.js frontend can subscribe to live battle events.

import 'dotenv/config';
import { program } from 'commander';
import { readFileSync } from 'fs';
import { WebSocketServer, WebSocket } from 'ws';
import type { DeckConfig } from '@neural-protocol/game-engine';
import { NeuralAgent } from './agent.js';
import type { AgentEvent } from './agent.js';
import { logInferenceMode } from './ai-brain.js';

program
  .option('-p, --port <number>', 'AXL node port', '8765')
  .option('-d, --deck <path>', 'Path to deck JSON config', './deck.json')
  .option('-c, --challenge <nodeId>', 'Immediately challenge this node ID after joining lobby')
  .parse();

const opts = program.opts<{ port: string; deck: string; challenge?: string }>();

// ─── Load deck config ─────────────────────────────────────────────────────────

let deckConfig: DeckConfig;
try {
  deckConfig = JSON.parse(readFileSync(opts.deck, 'utf-8')) as DeckConfig;
} catch {
  console.error(`Failed to read deck config: ${opts.deck}`);
  console.error('Create a deck.json file — see deck.example.json for format');
  process.exit(1);
}

// ─── Validate deck ────────────────────────────────────────────────────────────

if (!deckConfig.leaderId) { console.error('deck.json missing leaderId'); process.exit(1); }
if (!Array.isArray(deckConfig.cardIds) || deckConfig.cardIds.length !== 15) {
  console.error('deck.json must have exactly 15 cardIds');
  process.exit(1);
}

// ─── Start agent ──────────────────────────────────────────────────────────────

const axlPort = parseInt(opts.port, 10);
const agent = new NeuralAgent({ deckConfig, axlPort, bootstrapPeers: [] });

// ─── WebSocket bridge for the frontend ───────────────────────────────────────
// Frontend connects to ws://localhost:<wsBridgePort> and receives all events.

const wsBridgePort = axlPort + 1000;
const wss = new WebSocketServer({ port: wsBridgePort });
const bridgeClients = new Set<WebSocket>();

wss.on('connection', (ws) => {
  bridgeClients.add(ws);
  console.log(`[WS-Bridge] Frontend connected (${bridgeClients.size} clients)`);

  // Send current state immediately
  const currentState = agent.getState();
  if (currentState) {
    ws.send(JSON.stringify({ type: 'GAME_STATE', state: currentState }));
  }
  ws.send(JSON.stringify({ type: 'STATUS', status: agent.getStatus() }));

  ws.on('close', () => bridgeClients.delete(ws));
});

function broadcast(event: AgentEvent): void {
  const data = JSON.stringify(event);
  for (const client of bridgeClients) {
    if (client.readyState === WebSocket.OPEN) {
      client.send(data);
    }
  }
}

agent.on('event', broadcast);

// ─── Launch ───────────────────────────────────────────────────────────────────

async function main(): Promise<void> {
  logInferenceMode();
  await agent.start();
  await agent.joinLobby();

  if (opts.challenge) {
    console.log(`[Agent] Challenging ${opts.challenge}...`);
    await agent.challengePeer(opts.challenge);
  }

  console.log(`[WS-Bridge] Frontend bridge on ws://localhost:${wsBridgePort}`);
  console.log('[Agent] Running — press Ctrl+C to stop');
}

main().catch((err) => {
  console.error('[Agent] Fatal error:', err);
  process.exit(1);
});

process.on('SIGINT', async () => {
  console.log('\n[Agent] Shutting down...');
  await agent.stop();
  process.exit(0);
});

// ─── Neural Protocol backend server ───────────────────────────────────────────
// Hono app served via @hono/node-server.
// Also attaches the WebSocket relay on /relay (replaces standalone dev-relay.ts).
//
// Exposed routes:
//   GET  /health
//   GET  /players/:address
//   POST /players/:address/username
//   GET  /players/leaderboard/top
//   GET  /battles/recent
//   GET  /battles/:gameId
//   GET  /battles/:gameId/events
//   POST /battles/settle
//   POST /decks
//   GET  /decks/:hash
//   GET  /decks/player/:address
//   WS   /relay

import 'dotenv/config';
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { logger } from 'hono/logger';
import { serve } from '@hono/node-server';
import playerRoutes from './routes/players.js';
import battleRoutes from './routes/battles.js';
import deckRoutes from './routes/decks.js';
import { attachRelay } from './relay.js';

const app = new Hono();
const PORT = parseInt(process.env['PORT'] ?? '3001', 10);

// ── Middleware ─────────────────────────────────────────────────────────────────
app.use('*', logger());
app.use('*', cors({
  origin: process.env['ALLOWED_ORIGINS']?.split(',') ?? ['http://localhost:3000', 'https://*.vercel.app'],
  allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
}));

// ── Routes ─────────────────────────────────────────────────────────────────────
app.get('/health', (c) => c.json({ status: 'ok', ts: Date.now() }));
app.route('/players', playerRoutes);
app.route('/battles', battleRoutes);
app.route('/decks', deckRoutes);

// ── Start ──────────────────────────────────────────────────────────────────────
const server = serve({ fetch: app.fetch, port: PORT }, (info) => {
  console.log(`[Server] Listening on http://localhost:${info.port}`);
  console.log(`[Server] DB: ${process.env['DB_PATH'] ?? './neural.db'}`);
});

// Attach WebSocket relay to the same HTTP server
attachRelay(server as import('http').Server);
console.log(`[Relay] WebSocket relay on ws://localhost:${PORT}/relay`);

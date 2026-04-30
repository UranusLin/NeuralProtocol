// ─── Player API routes ────────────────────────────────────────────────────────

import { Hono } from 'hono';
import { PlayerRepo, BattleRepo } from '../db.js';

const app = new Hono();

// GET /players/:address — profile + recent battles
app.get('/:address', (c) => {
  const address = c.req.param('address').toLowerCase();
  const player = PlayerRepo.get(address);
  if (!player) {
    // Auto-create on first fetch
    PlayerRepo.upsert(address);
    return c.json({ wallet_address: address, wins: 0, losses: 0, rank_points: 1000 });
  }
  const battles = BattleRepo.forPlayer(address);
  return c.json({ player, battles });
});

// POST /players/:address/username — set display name
app.post('/:address/username', async (c) => {
  const address = c.req.param('address').toLowerCase();
  const body = await c.req.json<{ username: string }>();
  if (!body.username || body.username.length > 20) {
    return c.json({ error: 'username must be 1-20 characters' }, 400);
  }
  PlayerRepo.upsert(address);
  try {
    PlayerRepo.setUsername(address, body.username.trim());
  } catch {
    return c.json({ error: 'username taken' }, 409);
  }
  return c.json({ ok: true });
});

// GET /players/leaderboard — top 50 by rank points
app.get('/leaderboard/top', (c) => {
  const rows = PlayerRepo.leaderboard();
  return c.json(rows);
});

export default app;

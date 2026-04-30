// ─── Battle API routes ────────────────────────────────────────────────────────

import { Hono } from 'hono';
import { BattleRepo, EventRepo } from '../db.js';
import { handleSettleCallback } from '../relay.js';
import type { SettleCallbackPayload } from '../relay.js';

const app = new Hono();

// GET /battles/recent — last 10 completed battles (for live feed)
app.get('/recent', (c) => {
  return c.json(BattleRepo.recent());
});

// GET /battles/player/:address — battles for a specific wallet address
app.get('/player/:address', (c) => {
  const battles = BattleRepo.forPlayer(c.req.param('address').toLowerCase());
  return c.json(battles);
});

// GET /battles/:gameId — full battle detail
app.get('/:gameId', (c) => {
  const battle = BattleRepo.get(c.req.param('gameId'));
  if (!battle) return c.json({ error: 'not found' }, 404);
  return c.json(battle);
});

// GET /battles/:gameId/events — full event replay log
app.get('/:gameId/events', (c) => {
  const battle = BattleRepo.get(c.req.param('gameId'));
  if (!battle) return c.json({ error: 'not found' }, 404);
  return c.json(EventRepo.forBattle(c.req.param('gameId')));
});

// POST /battles/settle — called by keeper-settler.ts after KeeperHub confirms
// This endpoint closes the loop: on-chain confirmed → DB updated → player stats updated
app.post('/settle', async (c) => {
  const payload = await c.req.json<SettleCallbackPayload>();

  if (!payload.gameId || !payload.winnerAddress) {
    return c.json({ error: 'missing required fields' }, 400);
  }

  handleSettleCallback(payload);
  return c.json({ ok: true });
});

export default app;

// ─── Deck API routes ───────────────────────────────────────────────────────────

import { Hono } from 'hono';
import { DeckRepo } from '../db.js';

const app = new Hono();

interface SaveDeckBody {
  deck_hash: string;
  wallet_address: string;
  name: string;
  leader_id: string;
  card_ids: string[];
  tactical_prompt: string;
  tx_hash?: string;
}

// POST /decks — save deck content (called after on-chain registration)
app.post('/', async (c) => {
  const body = await c.req.json<SaveDeckBody>();

  if (!body.deck_hash || !body.wallet_address || !body.leader_id) {
    return c.json({ error: 'missing required fields' }, 400);
  }

  DeckRepo.upsert(
    body.deck_hash,
    body.wallet_address,
    body.name ?? 'Unnamed Deck',
    body.leader_id,
    body.card_ids ?? [],
    body.tactical_prompt ?? '',
  );

  if (body.tx_hash) {
    DeckRepo.setTxHash(body.deck_hash, body.tx_hash);
  }

  return c.json({ ok: true, deck_hash: body.deck_hash });
});

// PATCH /decks/:hash/tx — update tx hash after on-chain confirmation
app.patch('/:hash/tx', async (c) => {
  const { tx_hash } = await c.req.json<{ tx_hash: string }>();
  if (!tx_hash) return c.json({ error: 'missing tx_hash' }, 400);

  DeckRepo.setTxHash(c.req.param('hash'), tx_hash);
  return c.json({ ok: true });
});

// GET /decks/:hash — fetch deck by hash
app.get('/:hash', (c) => {
  const deck = DeckRepo.get(c.req.param('hash'));
  if (!deck) return c.json({ error: 'not found' }, 404);
  return c.json(deck);
});

// GET /decks/player/:address — all decks for a wallet
app.get('/player/:address', (c) => {
  const decks = DeckRepo.forWallet(c.req.param('address'));
  return c.json(decks);
});

export default app;

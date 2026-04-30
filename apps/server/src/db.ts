// ─── SQLite database setup and schema ─────────────────────────────────────────
// Using better-sqlite3 (synchronous, no connection pool needed for single-server).
// The DB file path is configured via DB_PATH env var (default: ./neural.db).

import Database from 'better-sqlite3';
import * as path from 'path';
import * as fs from 'fs';

const DB_PATH = process.env['DB_PATH'] ?? path.join(process.cwd(), 'neural.db');

// Ensure parent directory exists
const dir = path.dirname(DB_PATH);
if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

const db = new Database(DB_PATH);

// WAL mode: much better write performance for concurrent reads
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// ─── Schema ────────────────────────────────────────────────────────────────────

db.exec(`
  -- Players: registered by wallet address after first match
  CREATE TABLE IF NOT EXISTS players (
    wallet_address TEXT PRIMARY KEY,
    username       TEXT UNIQUE,
    wins           INTEGER NOT NULL DEFAULT 0,
    losses         INTEGER NOT NULL DEFAULT 0,
    total_turns    INTEGER NOT NULL DEFAULT 0,
    win_streak     INTEGER NOT NULL DEFAULT 0,
    best_streak    INTEGER NOT NULL DEFAULT 0,
    rank_points    INTEGER NOT NULL DEFAULT 1000,
    last_active    INTEGER,
    created_at     INTEGER NOT NULL DEFAULT (unixepoch())
  );

  -- Battles: one row per completed game
  CREATE TABLE IF NOT EXISTS battles (
    game_id         TEXT PRIMARY KEY,
    p1_address      TEXT NOT NULL,
    p2_address      TEXT NOT NULL,
    winner_address  TEXT,
    p1_leader       TEXT NOT NULL DEFAULT '',
    p2_leader       TEXT NOT NULL DEFAULT '',
    p1_final_hp     INTEGER NOT NULL DEFAULT 0,
    p2_final_hp     INTEGER NOT NULL DEFAULT 0,
    total_turns     INTEGER NOT NULL DEFAULT 0,
    badge_token_id  INTEGER,
    settle_tx_hash  TEXT,
    started_at      INTEGER NOT NULL DEFAULT (unixepoch()),
    ended_at        INTEGER,
    FOREIGN KEY (p1_address) REFERENCES players(wallet_address),
    FOREIGN KEY (p2_address) REFERENCES players(wallet_address)
  );
  CREATE INDEX IF NOT EXISTS idx_battles_p1 ON battles(p1_address);
  CREATE INDEX IF NOT EXISTS idx_battles_p2 ON battles(p2_address);
  CREATE INDEX IF NOT EXISTS idx_battles_winner ON battles(winner_address);
  CREATE INDEX IF NOT EXISTS idx_battles_started ON battles(started_at DESC);

  -- Battle events: full game log for replay and analytics
  CREATE TABLE IF NOT EXISTS battle_events (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    game_id     TEXT NOT NULL,
    turn        INTEGER NOT NULL,
    event_type  TEXT NOT NULL,
    player_id   TEXT,
    event_data  TEXT NOT NULL DEFAULT '{}',
    ts          INTEGER NOT NULL DEFAULT (unixepoch('subsec') * 1000),
    FOREIGN KEY (game_id) REFERENCES battles(game_id)
  );
  CREATE INDEX IF NOT EXISTS idx_events_game ON battle_events(game_id);

  -- Card ownership: Phase 2 (gacha) — created now so schema migrations are clean
  -- When gacha is live, this table tracks on-chain ERC-1155 balances mirrored off-chain.
  CREATE TABLE IF NOT EXISTS card_ownership (
    wallet_address TEXT NOT NULL,
    card_id        TEXT NOT NULL,
    quantity       INTEGER NOT NULL DEFAULT 0,
    obtained_at    INTEGER NOT NULL DEFAULT (unixepoch()),
    PRIMARY KEY (wallet_address, card_id),
    FOREIGN KEY (wallet_address) REFERENCES players(wallet_address)
  );

  -- Saved decks: full deck content keyed by SHA-256 hash (Option B)
  -- deck_hash is the canonical identifier; tx_hash links to on-chain registration.
  CREATE TABLE IF NOT EXISTS saved_decks (
    deck_hash      TEXT PRIMARY KEY,
    wallet_address TEXT NOT NULL,
    name           TEXT NOT NULL DEFAULT 'Unnamed Deck',
    leader_id      TEXT NOT NULL,
    card_ids_json  TEXT NOT NULL DEFAULT '[]',
    tactical_prompt TEXT NOT NULL DEFAULT '',
    tx_hash        TEXT,
    created_at     INTEGER NOT NULL DEFAULT (unixepoch())
  );
  CREATE INDEX IF NOT EXISTS idx_decks_wallet ON saved_decks(wallet_address);
`);

// ─── Typed query helpers ───────────────────────────────────────────────────────

export interface PlayerRow {
  wallet_address: string;
  username: string | null;
  wins: number;
  losses: number;
  total_turns: number;
  win_streak: number;
  best_streak: number;
  rank_points: number;
  last_active: number | null;
  created_at: number;
}

export interface BattleRow {
  game_id: string;
  p1_address: string;
  p2_address: string;
  winner_address: string | null;
  p1_leader: string;
  p2_leader: string;
  p1_final_hp: number;
  p2_final_hp: number;
  total_turns: number;
  badge_token_id: number | null;
  settle_tx_hash: string | null;
  started_at: number;
  ended_at: number | null;
}

// ── Players ────────────────────────────────────────────────────────────────────

const stmts = {
  upsertPlayer: db.prepare<[string]>(`
    INSERT INTO players (wallet_address, last_active)
    VALUES (?, unixepoch())
    ON CONFLICT(wallet_address) DO UPDATE SET last_active = unixepoch()
  `),

  getPlayer: db.prepare<[string], PlayerRow>(`
    SELECT * FROM players WHERE wallet_address = ?
  `),

  setUsername: db.prepare<[string, string]>(`
    UPDATE players SET username = ? WHERE wallet_address = ?
  `),

  leaderboard: db.prepare<[], PlayerRow>(`
    SELECT * FROM players ORDER BY rank_points DESC, wins DESC LIMIT 50
  `),

  recordWin: db.prepare<[number, string]>(`
    UPDATE players
    SET wins = wins + 1,
        total_turns = total_turns + ?,
        win_streak = win_streak + 1,
        best_streak = MAX(best_streak, win_streak + 1),
        rank_points = rank_points + 25,
        last_active = unixepoch()
    WHERE wallet_address = ?
  `),

  recordLoss: db.prepare<[number, string]>(`
    UPDATE players
    SET losses = losses + 1,
        total_turns = total_turns + ?,
        win_streak = 0,
        rank_points = MAX(0, rank_points - 15),
        last_active = unixepoch()
    WHERE wallet_address = ?
  `),

  // ── Battles ────────────────────────────────────────────────────────────────

  createBattle: db.prepare<[string, string, string, string, string]>(`
    INSERT INTO battles (game_id, p1_address, p2_address, p1_leader, p2_leader)
    VALUES (?, ?, ?, ?, ?)
  `),

  settleBattle: db.prepare<[string, number, number, number, number | null, string | null, string]>(`
    UPDATE battles
    SET winner_address = ?,
        p1_final_hp = ?,
        p2_final_hp = ?,
        total_turns = ?,
        badge_token_id = ?,
        settle_tx_hash = ?,
        ended_at = unixepoch()
    WHERE game_id = ?
  `),

  getBattle: db.prepare<[string], BattleRow>(`
    SELECT * FROM battles WHERE game_id = ?
  `),

  getPlayerBattles: db.prepare<[string, string], BattleRow>(`
    SELECT * FROM battles
    WHERE p1_address = ? OR p2_address = ?
    ORDER BY started_at DESC
    LIMIT 20
  `),

  recentBattles: db.prepare<[], BattleRow>(`
    SELECT * FROM battles
    WHERE ended_at IS NOT NULL
    ORDER BY ended_at DESC
    LIMIT 10
  `),

  // ── Events ────────────────────────────────────────────────────────────────

  insertEvent: db.prepare<[string, number, string, string | null, string]>(`
    INSERT INTO battle_events (game_id, turn, event_type, player_id, event_data)
    VALUES (?, ?, ?, ?, ?)
  `),

  getBattleEvents: db.prepare<[string]>(`
    SELECT * FROM battle_events WHERE game_id = ? ORDER BY id ASC
  `),
};

// ─── Exported repository functions ────────────────────────────────────────────

export const PlayerRepo = {
  upsert: (address: string) => stmts.upsertPlayer.run(address),
  get: (address: string): PlayerRow | undefined => stmts.getPlayer.get(address),
  setUsername: (address: string, username: string) => stmts.setUsername.run(username, address),
  leaderboard: (): PlayerRow[] => stmts.leaderboard.all(),
  recordWin: (address: string, turns: number) => stmts.recordWin.run(turns, address),
  recordLoss: (address: string, turns: number) => stmts.recordLoss.run(turns, address),
};

export const BattleRepo = {
  create: (gameId: string, p1: string, p2: string, p1Leader: string, p2Leader: string) =>
    stmts.createBattle.run(gameId, p1, p2, p1Leader, p2Leader),

  settle: (
    gameId: string,
    winner: string,
    p1Hp: number,
    p2Hp: number,
    turns: number,
    badgeTokenId: number | null,
    txHash: string | null,
  ) => {
    const battle = stmts.getBattle.get(gameId);
    if (!battle) return;

    stmts.settleBattle.run(winner, p1Hp, p2Hp, turns, badgeTokenId, txHash, gameId);

    const loser = winner === battle.p1_address ? battle.p2_address : battle.p1_address;
    PlayerRepo.recordWin(winner, turns);
    PlayerRepo.recordLoss(loser, turns);
  },

  get: (gameId: string): BattleRow | undefined => stmts.getBattle.get(gameId),
  forPlayer: (address: string): BattleRow[] => stmts.getPlayerBattles.all(address, address),
  recent: (): BattleRow[] => stmts.recentBattles.all(),
};

export const EventRepo = {
  insert: (gameId: string, turn: number, type: string, playerId: string | null, data: unknown) =>
    stmts.insertEvent.run(gameId, turn, type, playerId, JSON.stringify(data)),
  forBattle: (gameId: string) => stmts.getBattleEvents.all(gameId),
};

// ─── Deck repo ────────────────────────────────────────────────────────────────

export interface SavedDeckRow {
  deck_hash: string;
  wallet_address: string;
  name: string;
  leader_id: string;
  card_ids_json: string;
  tactical_prompt: string;
  tx_hash: string | null;
  created_at: number;
}

const deckStmts = {
  upsert: db.prepare<[string, string, string, string, string, string]>(`
    INSERT INTO saved_decks (deck_hash, wallet_address, name, leader_id, card_ids_json, tactical_prompt)
    VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(deck_hash) DO UPDATE SET
      name = excluded.name,
      tactical_prompt = excluded.tactical_prompt
  `),

  setTxHash: db.prepare<[string, string]>(`
    UPDATE saved_decks SET tx_hash = ? WHERE deck_hash = ?
  `),

  getByHash: db.prepare<[string], SavedDeckRow>(`
    SELECT * FROM saved_decks WHERE deck_hash = ?
  `),

  forWallet: db.prepare<[string], SavedDeckRow>(`
    SELECT * FROM saved_decks WHERE wallet_address = ? ORDER BY created_at DESC
  `),
};

export const DeckRepo = {
  upsert: (hash: string, wallet: string, name: string, leaderId: string, cardIds: string[], prompt: string) =>
    deckStmts.upsert.run(hash, wallet.toLowerCase(), name, leaderId, JSON.stringify(cardIds), prompt),

  setTxHash: (hash: string, txHash: string) =>
    deckStmts.setTxHash.run(txHash, hash),

  get: (hash: string): SavedDeckRow | undefined =>
    deckStmts.getByHash.get(hash),

  forWallet: (wallet: string): SavedDeckRow[] =>
    deckStmts.forWallet.all(wallet.toLowerCase()),
};

export default db;

export interface DemoBattleRow {
  game_id: string;
  p1_address: string;
  p2_address: string;
  winner_address: string | null;
  p1_leader: string;
  p2_leader: string;
  p1_final_hp: number;
  p2_final_hp: number;
  total_turns: number;
  ended_at: number | null;
}

export interface DemoEventRow {
  id: number;
  game_id: string;
  turn: number;
  event_type: string;
  player_id: string | null;
  event_data: string;
  ts: number;
}

function ev(
  gameId: string,
  id: number,
  turn: number,
  type: string,
  player: string | null,
  data: Record<string, unknown>,
): DemoEventRow {
  return {
    id,
    game_id: gameId,
    turn,
    event_type: type,
    player_id: player,
    event_data: JSON.stringify(data),
    ts: Date.now() + id * 500,
  };
}

// ─── Demo 1: Cypher/Iron-Bastion wins vs Void/Null.exe ──────────────────────
export const DEMO_BATTLE: DemoBattleRow = {
  game_id: 'demo',
  p1_address: '0xCyph3r000000000000000000000000000000001',
  p2_address: '0xV01dN000000000000000000000000000000002',
  winner_address: '0xCyph3r000000000000000000000000000000001',
  p1_leader: 'Iron-Bastion',
  p2_leader: 'Null.exe',
  p1_final_hp: 8,
  p2_final_hp: 0,
  total_turns: 12,
  ended_at: Date.now(),
};

const d1 = (id: number, turn: number, type: string, player: string | null, data: Record<string, unknown>) =>
  ev('demo', id, turn, type, player, data);

export const DEMO_EVENTS: DemoEventRow[] = [
  // Turn 1 — P1 draws Merkle Proof, plays it
  d1(1,  1, 'TURN_STARTED', 'player1', { mana: 1, maxMana: 1 }),
  d1(2,  1, 'CARD_DRAWN',   'player1', { cardName: 'Merkle Proof', handSize: 4 }),
  d1(3,  1, 'CARD_PLAYED',  'player1', { cardName: 'Merkle Proof', manaCost: 1 }),
  d1(4,  1, 'SHIELD_GAINED','player1', { delta: 1 }),

  // Turn 1 — P2 draws Null Pointer, plays it
  d1(5,  1, 'TURN_STARTED', 'player2', { mana: 1, maxMana: 1 }),
  d1(6,  1, 'CARD_DRAWN',   'player2', { cardName: 'Null Pointer', handSize: 4 }),
  d1(7,  1, 'CARD_PLAYED',  'player2', { cardName: 'Null Pointer', manaCost: 1 }),
  d1(8,  1, 'DAMAGE_DEALT', 'player2', { dealt: 2, absorbed: 1 }),

  // Turn 2 — P1 draws Firewall Protocol
  d1(9,  2, 'TURN_STARTED', 'player1', { mana: 2, maxMana: 2 }),
  d1(10, 2, 'CARD_DRAWN',   'player1', { cardName: 'Firewall Protocol', handSize: 4 }),
  d1(11, 2, 'CARD_PLAYED',  'player1', { cardName: 'Firewall Protocol', manaCost: 2 }),
  d1(12, 2, 'SHIELD_GAINED','player1', { delta: 3 }),

  // Turn 2 — P2 draws Void Spike
  d1(13, 2, 'TURN_STARTED', 'player2', { mana: 2, maxMana: 2 }),
  d1(14, 2, 'CARD_DRAWN',   'player2', { cardName: 'Void Spike', handSize: 4 }),
  d1(15, 2, 'CARD_PLAYED',  'player2', { cardName: 'Void Spike', manaCost: 2 }),
  d1(16, 2, 'DAMAGE_DEALT', 'player2', { dealt: 4, absorbed: 3 }),

  // Turn 3 — P1 deploys armor item
  d1(17, 3, 'TURN_STARTED', 'player1', { mana: 3, maxMana: 3 }),
  d1(18, 3, 'CARD_DRAWN',   'player1', { cardName: 'Hardware Security Module', handSize: 4 }),
  d1(19, 3, 'CARD_PLAYED',  'player1', { cardName: 'Hardware Security Module', manaCost: 3 }),
  d1(20, 3, 'SHIELD_GAINED','player1', { delta: 0 }),

  // Turn 3 — P2 hits harder
  d1(21, 3, 'TURN_STARTED', 'player2', { mana: 3, maxMana: 3 }),
  d1(22, 3, 'CARD_DRAWN',   'player2', { cardName: 'Lag Burst', handSize: 4 }),
  d1(23, 3, 'CARD_PLAYED',  'player2', { cardName: 'Lag Burst', manaCost: 2 }),
  d1(24, 3, 'DAMAGE_DEALT', 'player2', { dealt: 3, absorbed: 0 }),

  // Turn 4 — P1 big shield play (2 cards)
  d1(25, 4, 'TURN_STARTED', 'player1', { mana: 4, maxMana: 4 }),
  d1(26, 4, 'CARD_DRAWN',   'player1', { cardName: 'Zero-Knowledge Block', handSize: 5 }),
  d1(27, 4, 'CARD_PLAYED',  'player1', { cardName: 'Zero-Knowledge Block', manaCost: 3 }),
  d1(28, 4, 'SHIELD_GAINED','player1', { delta: 6 }),
  d1(29, 4, 'CARD_PLAYED',  'player1', { cardName: 'Hash Rate Surge', manaCost: 1 }),
  d1(30, 4, 'SHIELD_GAINED','player1', { delta: 2 }),

  // Turn 4 — P2 Corrupt Stream + double
  d1(31, 4, 'TURN_STARTED', 'player2', { mana: 4, maxMana: 4 }),
  d1(32, 4, 'CARD_DRAWN',   'player2', { cardName: 'Corrupted Stream', handSize: 4 }),
  d1(33, 4, 'CARD_PLAYED',  'player2', { cardName: 'Corrupted Stream', manaCost: 3 }),
  d1(34, 4, 'DAMAGE_DEALT', 'player2', { dealt: 5, absorbed: 5 }),
  d1(35, 4, 'CARD_PLAYED',  'player2', { cardName: 'Void Spike', manaCost: 1 }),
  d1(36, 4, 'DAMAGE_DEALT', 'player2', { dealt: 4, absorbed: 3 }),

  // Turn 5 — P1 double shield
  d1(37, 5, 'TURN_STARTED', 'player1', { mana: 5, maxMana: 5 }),
  d1(38, 5, 'CARD_DRAWN',   'player1', { cardName: 'Sybil Resistance', handSize: 4 }),
  d1(39, 5, 'CARD_PLAYED',  'player1', { cardName: 'Node Validator', manaCost: 2 }),
  d1(40, 5, 'SHIELD_GAINED','player1', { delta: 2 }),
  d1(41, 5, 'CARD_PLAYED',  'player1', { cardName: 'Sybil Resistance', manaCost: 2 }),
  d1(42, 5, 'SHIELD_GAINED','player1', { delta: 4 }),

  // Turn 5 — P2 big Entropy Bomb
  d1(43, 5, 'TURN_STARTED', 'player2', { mana: 5, maxMana: 5 }),
  d1(44, 5, 'CARD_DRAWN',   'player2', { cardName: 'Entropy Bomb', handSize: 4 }),
  d1(45, 5, 'CARD_PLAYED',  'player2', { cardName: 'Entropy Bomb', manaCost: 5 }),
  d1(46, 5, 'DAMAGE_DEALT', 'player2', { dealt: 8, absorbed: 6 }),

  // Turn 6 — P1 Proof of Work Shield
  d1(47, 6, 'TURN_STARTED', 'player1', { mana: 6, maxMana: 6 }),
  d1(48, 6, 'CARD_DRAWN',   'player1', { cardName: 'Proof of Work Shield', handSize: 4 }),
  d1(49, 6, 'CARD_PLAYED',  'player1', { cardName: 'Proof of Work Shield', manaCost: 3 }),
  d1(50, 6, 'SHIELD_GAINED','player1', { delta: 5 }),
  d1(51, 6, 'HP_HEALED',    'player1', { delta: 1 }),

  // Turn 6 — P2 Packet Storm (2-hit)
  d1(52, 6, 'TURN_STARTED', 'player2', { mana: 6, maxMana: 6 }),
  d1(53, 6, 'CARD_DRAWN',   'player2', { cardName: 'Packet Storm', handSize: 4 }),
  d1(54, 6, 'CARD_PLAYED',  'player2', { cardName: 'Packet Storm', manaCost: 4 }),
  d1(55, 6, 'DAMAGE_DEALT', 'player2', { dealt: 6, absorbed: 5 }),
  d1(56, 6, 'DAMAGE_DEALT', 'player2', { dealt: 2, absorbed: 0 }),

  // Turn 7 — P1 sets DDoS trap
  d1(57, 7, 'TURN_STARTED', 'player1', { mana: 7, maxMana: 7 }),
  d1(58, 7, 'CARD_DRAWN',   'player1', { cardName: 'Chain Reaction', handSize: 4 }),
  d1(59, 7, 'CARD_PLAYED',  'player1', { cardName: 'DDoS Countermeasure', manaCost: 4 }),
  d1(60, 7, 'SHIELD_GAINED','player1', { delta: 3 }),
  d1(61, 7, 'CARD_PLAYED',  'player1', { cardName: 'Chain Reaction', manaCost: 3 }),
  d1(62, 7, 'SHIELD_GAINED','player1', { delta: 4 }),

  // Turn 7 — P2 Reality Glitch — reflected!
  d1(63, 7, 'TURN_STARTED', 'player2', { mana: 7, maxMana: 7 }),
  d1(64, 7, 'CARD_DRAWN',   'player2', { cardName: 'Reality Glitch', handSize: 3 }),
  d1(65, 7, 'CARD_PLAYED',  'player2', { cardName: 'Reality Glitch', manaCost: 6 }),
  d1(66, 7, 'DAMAGE_DEALT', 'player1', { dealt: 4, absorbed: 4 }),
  d1(67, 7, 'DAMAGE_DEALT', 'player2', { dealt: 10, absorbed: 0 }),

  // Turn 8 — P1 big recovery
  d1(68, 8, 'TURN_STARTED', 'player1', { mana: 8, maxMana: 8 }),
  d1(69, 8, 'CARD_DRAWN',   'player1', { cardName: 'Consensus Shield', handSize: 4 }),
  d1(70, 8, 'CARD_PLAYED',  'player1', { cardName: 'Consensus Shield', manaCost: 5 }),
  d1(71, 8, 'SHIELD_GAINED','player1', { delta: 8 }),
  d1(72, 8, 'HP_HEALED',    'player1', { delta: 2 }),

  // Turn 8 — P2 burning through cards
  d1(73, 8, 'TURN_STARTED', 'player2', { mana: 8, maxMana: 8 }),
  d1(74, 8, 'CARD_DRAWN',   'player2', { cardName: 'Void Echo', handSize: 3 }),
  d1(75, 8, 'CARD_PLAYED',  'player2', { cardName: 'Void Echo', manaCost: 3 }),
  d1(76, 8, 'DAMAGE_DEALT', 'player2', { dealt: 5, absorbed: 5 }),
  d1(77, 8, 'CARD_PLAYED',  'player2', { cardName: 'Frame Drop', manaCost: 2 }),
  d1(78, 8, 'DAMAGE_DEALT', 'player2', { dealt: 3, absorbed: 3 }),

  // Turn 9 — P1 multi-shield
  d1(79, 9, 'TURN_STARTED', 'player1', { mana: 9, maxMana: 9 }),
  d1(80, 9, 'CARD_DRAWN',   'player1', { cardName: 'Smart Contract Lock', handSize: 4 }),
  d1(81, 9, 'CARD_PLAYED',  'player1', { cardName: 'Smart Contract Lock', manaCost: 4 }),
  d1(82, 9, 'SHIELD_GAINED','player1', { delta: 5 }),
  d1(83, 9, 'CARD_PLAYED',  'player1', { cardName: 'Firewall Protocol', manaCost: 2 }),
  d1(84, 9, 'SHIELD_GAINED','player1', { delta: 3 }),

  // Turn 9 — P2 Singularity Strike (desperate)
  d1(85, 9, 'TURN_STARTED', 'player2', { mana: 9, maxMana: 9 }),
  d1(86, 9, 'CARD_DRAWN',   'player2', { cardName: 'Singularity Strike', handSize: 2 }),
  d1(87, 9, 'CARD_PLAYED',  'player2', { cardName: 'Singularity Strike', manaCost: 8 }),
  d1(88, 9, 'DAMAGE_DEALT', 'player2', { dealt: 12, absorbed: 8 }),

  // Turn 10 — P1 Blockchain Fortress
  d1(89,  10, 'TURN_STARTED', 'player1', { mana: 10, maxMana: 10 }),
  d1(90,  10, 'CARD_DRAWN',   'player1', { cardName: 'Blockchain Fortress', handSize: 4 }),
  d1(91,  10, 'CARD_PLAYED',  'player1', { cardName: 'Blockchain Fortress', manaCost: 7 }),
  d1(92,  10, 'SHIELD_GAINED','player1', { delta: 12 }),

  // Turn 10 — P2 running out of options
  d1(93,  10, 'TURN_STARTED', 'player2', { mana: 10, maxMana: 10 }),
  d1(94,  10, 'CARD_DRAWN',   'player2', { cardName: 'Data Corruption', handSize: 2 }),
  d1(95,  10, 'CARD_PLAYED',  'player2', { cardName: 'Data Corruption', manaCost: 4 }),
  d1(96,  10, 'DAMAGE_DEALT', 'player2', { dealt: 5, absorbed: 5 }),
  d1(97,  10, 'CARD_PLAYED',  'player2', { cardName: 'Phantom Strike', manaCost: 2 }),
  d1(98,  10, 'DAMAGE_DEALT', 'player2', { dealt: 5, absorbed: 5 }),

  // Turn 11 — P1 counter-attack
  d1(99,  11, 'TURN_STARTED', 'player1', { mana: 10, maxMana: 10 }),
  d1(100, 11, 'CARD_DRAWN',   'player1', { cardName: 'Counter Strike', handSize: 4 }),
  d1(101, 11, 'CARD_PLAYED',  'player1', { cardName: 'Counter Strike', manaCost: 4 }),
  d1(102, 11, 'SHIELD_GAINED','player1', { delta: 4 }),
  d1(103, 11, 'DAMAGE_DEALT', 'player1', { dealt: 4, absorbed: 0 }),

  // Turn 11 — P2 last stand
  d1(104, 11, 'TURN_STARTED', 'player2', { mana: 10, maxMana: 10 }),
  d1(105, 11, 'CARD_DRAWN',   'player2', { cardName: 'Overload Spike', handSize: 2 }),
  d1(106, 11, 'CARD_PLAYED',  'player2', { cardName: 'Overload Spike', manaCost: 3 }),
  d1(107, 11, 'DAMAGE_DEALT', 'player2', { dealt: 7, absorbed: 4 }),
  d1(108, 11, 'DAMAGE_DEALT', 'player2', { dealt: 3, absorbed: 0 }),

  // Turn 12 — P1 finishes
  d1(109, 12, 'TURN_STARTED', 'player1', { mana: 10, maxMana: 10 }),
  d1(110, 12, 'CARD_DRAWN',   'player1', { cardName: 'Blockchain Fortress', handSize: 3 }),
  d1(111, 12, 'CARD_PLAYED',  'player1', { cardName: 'Blockchain Fortress', manaCost: 7 }),
  d1(112, 12, 'SHIELD_GAINED','player1', { delta: 12 }),
  d1(113, 12, 'DAMAGE_DEALT', 'player1', { dealt: 6, absorbed: 0 }),
  d1(114, 12, 'DAMAGE_DEALT', 'player1', { dealt: 6, absorbed: 0 }),
  d1(115, 12, 'GAME_OVER',    null,      { winner: 'player1', reason: 'HP depleted' }),
];

// ─── Demo 2: Void/Null.exe wins vs Genesis/Nova-Aria ────────────────────────
export const DEMO_VOID_BATTLE: DemoBattleRow = {
  game_id: 'demo-void',
  p1_address: '0xV01dN000000000000000000000000000000010',
  p2_address: '0xGen3s1s000000000000000000000000000020',
  winner_address: '0xV01dN000000000000000000000000000000010',
  p1_leader: 'Null.exe',
  p2_leader: 'Nova-Aria',
  p1_final_hp: 14,
  p2_final_hp: 0,
  total_turns: 9,
  ended_at: Date.now(),
};

const d2 = (id: number, turn: number, type: string, player: string | null, data: Record<string, unknown>) =>
  ev('demo-void', id, turn, type, player, data);

export const DEMO_VOID_EVENTS: DemoEventRow[] = [
  // Turn 1 — Null.exe opens with Void Spike
  d2(1,  1, 'TURN_STARTED', 'player1', { mana: 1, maxMana: 1 }),
  d2(2,  1, 'CARD_DRAWN',   'player1', { cardName: 'Void Spike', handSize: 4 }),
  d2(3,  1, 'CARD_PLAYED',  'player1', { cardName: 'Void Spike', manaCost: 1 }),
  d2(4,  1, 'DAMAGE_DEALT', 'player1', { dealt: 4, absorbed: 0 }),

  // Turn 1 — Nova-Aria draws 2 (leader ability), plays Healing Song
  d2(5,  1, 'TURN_STARTED', 'player2', { mana: 1, maxMana: 1 }),
  d2(6,  1, 'CARD_DRAWN',   'player2', { cardName: 'Healing Song', handSize: 4 }),
  d2(7,  1, 'CARD_DRAWN',   'player2', { cardName: 'Fan Support', handSize: 5 }),
  d2(8,  1, 'CARD_PLAYED',  'player2', { cardName: 'Healing Song', manaCost: 1 }),
  d2(9,  1, 'HP_HEALED',    'player2', { delta: 4 }),

  // Turn 2 — Null.exe Lag Burst (+draw)
  d2(10, 2, 'TURN_STARTED', 'player1', { mana: 2, maxMana: 2 }),
  d2(11, 2, 'CARD_DRAWN',   'player1', { cardName: 'Lag Burst', handSize: 4 }),
  d2(12, 2, 'CARD_PLAYED',  'player1', { cardName: 'Lag Burst', manaCost: 2 }),
  d2(13, 2, 'DAMAGE_DEALT', 'player1', { dealt: 3, absorbed: 0 }),

  // Turn 2 — Nova-Aria Fan Support + Idol Blessing
  d2(14, 2, 'TURN_STARTED', 'player2', { mana: 2, maxMana: 2 }),
  d2(15, 2, 'CARD_DRAWN',   'player2', { cardName: 'Idol Blessing', handSize: 5 }),
  d2(16, 2, 'CARD_DRAWN',   'player2', { cardName: 'Genesis Spark', handSize: 6 }),
  d2(17, 2, 'CARD_PLAYED',  'player2', { cardName: 'Fan Support', manaCost: 1 }),
  d2(18, 2, 'HP_HEALED',    'player2', { delta: 1 }),
  d2(19, 2, 'CARD_PLAYED',  'player2', { cardName: 'Idol Blessing', manaCost: 1 }),
  d2(20, 2, 'HP_HEALED',    'player2', { delta: 3 }),

  // Turn 3 — Null.exe Void Spike × 2 (Buffer Overflow combo)
  d2(21, 3, 'TURN_STARTED', 'player1', { mana: 3, maxMana: 3 }),
  d2(22, 3, 'CARD_DRAWN',   'player1', { cardName: 'Buffer Overflow', handSize: 4 }),
  d2(23, 3, 'CARD_PLAYED',  'player1', { cardName: 'Buffer Overflow', manaCost: 3 }),
  d2(24, 3, 'DAMAGE_DEALT', 'player1', { dealt: 7, absorbed: 0 }),

  // Turn 3 — Nova-Aria Viral Moment + Star Power (more draws)
  d2(25, 3, 'TURN_STARTED', 'player2', { mana: 3, maxMana: 3 }),
  d2(26, 3, 'CARD_DRAWN',   'player2', { cardName: 'Star Power', handSize: 6 }),
  d2(27, 3, 'CARD_DRAWN',   'player2', { cardName: 'Viral Moment', handSize: 7 }),
  d2(28, 3, 'CARD_PLAYED',  'player2', { cardName: 'Star Power', manaCost: 3 }),
  d2(29, 3, 'HP_HEALED',    'player2', { delta: 5 }),

  // Turn 4 — Null.exe Corrupted Stream + Null Pointer
  d2(30, 4, 'TURN_STARTED', 'player1', { mana: 4, maxMana: 4 }),
  d2(31, 4, 'CARD_DRAWN',   'player1', { cardName: 'Corrupted Stream', handSize: 4 }),
  d2(32, 4, 'CARD_PLAYED',  'player1', { cardName: 'Corrupted Stream', manaCost: 3 }),
  d2(33, 4, 'DAMAGE_DEALT', 'player1', { dealt: 5, absorbed: 0 }),
  d2(34, 4, 'CARD_PLAYED',  'player1', { cardName: 'Null Pointer', manaCost: 1 }),
  d2(35, 4, 'DAMAGE_DEALT', 'player1', { dealt: 2, absorbed: 0 }),

  // Turn 4 — Nova-Aria Encore Performance + Genesis Protocol
  d2(36, 4, 'TURN_STARTED', 'player2', { mana: 4, maxMana: 4 }),
  d2(37, 4, 'CARD_DRAWN',   'player2', { cardName: 'Genesis Protocol', handSize: 7 }),
  d2(38, 4, 'CARD_DRAWN',   'player2', { cardName: 'Encore Performance', handSize: 8 }),
  d2(39, 4, 'CARD_PLAYED',  'player2', { cardName: 'Encore Performance', manaCost: 2 }),
  d2(40, 4, 'CARD_PLAYED',  'player2', { cardName: 'Genesis Protocol', manaCost: 3 }),
  d2(41, 4, 'HP_HEALED',    'player2', { delta: 8 }),

  // Turn 5 — Null.exe Entropy Bomb
  d2(42, 5, 'TURN_STARTED', 'player1', { mana: 5, maxMana: 5 }),
  d2(43, 5, 'CARD_DRAWN',   'player1', { cardName: 'Entropy Bomb', handSize: 3 }),
  d2(44, 5, 'CARD_PLAYED',  'player1', { cardName: 'Entropy Bomb', manaCost: 5 }),
  d2(45, 5, 'DAMAGE_DEALT', 'player1', { dealt: 8, absorbed: 0 }),

  // Turn 5 — Nova-Aria Idol Convergence (big recovery)
  d2(46, 5, 'TURN_STARTED', 'player2', { mana: 5, maxMana: 5 }),
  d2(47, 5, 'CARD_DRAWN',   'player2', { cardName: 'Idol Convergence', handSize: 8 }),
  d2(48, 5, 'CARD_DRAWN',   'player2', { cardName: 'Holographic Shield', handSize: 9 }),
  d2(49, 5, 'CARD_PLAYED',  'player2', { cardName: 'Idol Convergence', manaCost: 5 }),
  d2(50, 5, 'HP_HEALED',    'player2', { delta: 6 }),
  d2(51, 5, 'SHIELD_GAINED','player2', { delta: 6 }),

  // Turn 6 — Null.exe Packet Storm
  d2(52, 6, 'TURN_STARTED', 'player1', { mana: 6, maxMana: 6 }),
  d2(53, 6, 'CARD_DRAWN',   'player1', { cardName: 'Packet Storm', handSize: 3 }),
  d2(54, 6, 'CARD_PLAYED',  'player1', { cardName: 'Packet Storm', manaCost: 4 }),
  d2(55, 6, 'DAMAGE_DEALT', 'player1', { dealt: 6, absorbed: 6 }),
  d2(56, 6, 'DAMAGE_DEALT', 'player1', { dealt: 2, absorbed: 0 }),

  // Turn 6 — Nova-Aria Glitter Bomb + Supercharged Cheer
  d2(57, 6, 'TURN_STARTED', 'player2', { mana: 6, maxMana: 6 }),
  d2(58, 6, 'CARD_DRAWN',   'player2', { cardName: 'Glitter Bomb', handSize: 9 }),
  d2(59, 6, 'CARD_DRAWN',   'player2', { cardName: 'Supercharged Cheer', handSize: 10 }),
  d2(60, 6, 'CARD_PLAYED',  'player2', { cardName: 'Glitter Bomb', manaCost: 3 }),
  d2(61, 6, 'DAMAGE_DEALT', 'player2', { dealt: 4, absorbed: 0 }),
  d2(62, 6, 'HP_HEALED',    'player2', { delta: 2 }),

  // Turn 7 — Null.exe Void Echo (HP now 13→trigger zone)
  d2(63, 7, 'TURN_STARTED', 'player1', { mana: 7, maxMana: 7 }),
  d2(64, 7, 'CARD_DRAWN',   'player1', { cardName: 'Void Echo', handSize: 3 }),
  d2(65, 7, 'CARD_PLAYED',  'player1', { cardName: 'Void Echo', manaCost: 3 }),
  d2(66, 7, 'DAMAGE_DEALT', 'player1', { dealt: 5, absorbed: 0 }),

  // Turn 7 — Nova-Aria Final Broadcast (big heal attempt)
  d2(67, 7, 'TURN_STARTED', 'player2', { mana: 7, maxMana: 7 }),
  d2(68, 7, 'CARD_DRAWN',   'player2', { cardName: 'Final Broadcast', handSize: 10 }),
  d2(69, 7, 'CARD_DRAWN',   'player2', { cardName: 'Genesis Protocol', handSize: 11 }),
  d2(70, 7, 'CARD_PLAYED',  'player2', { cardName: 'Final Broadcast', manaCost: 7 }),
  d2(71, 7, 'HP_HEALED',    'player2', { delta: 10 }),

  // Turn 8 — Null.exe Reality Glitch (HP ≤15 → double damage passive!)
  d2(72, 8, 'TURN_STARTED', 'player1', { mana: 8, maxMana: 8 }),
  d2(73, 8, 'CARD_DRAWN',   'player1', { cardName: 'Reality Glitch', handSize: 3 }),
  d2(74, 8, 'CARD_PLAYED',  'player1', { cardName: 'Reality Glitch', manaCost: 6 }),
  d2(75, 8, 'DAMAGE_DEALT', 'player1', { dealt: 10, absorbed: 0 }),

  // Turn 8 — Nova-Aria last stand
  d2(76, 8, 'TURN_STARTED', 'player2', { mana: 8, maxMana: 8 }),
  d2(77, 8, 'CARD_DRAWN',   'player2', { cardName: 'Healing Song', handSize: 10 }),
  d2(78, 8, 'CARD_DRAWN',   'player2', { cardName: 'Idol Blessing', handSize: 11 }),
  d2(79, 8, 'CARD_PLAYED',  'player2', { cardName: 'Healing Song', manaCost: 1 }),
  d2(80, 8, 'HP_HEALED',    'player2', { delta: 4 }),
  d2(81, 8, 'CARD_PLAYED',  'player2', { cardName: 'Genesis Protocol', manaCost: 3 }),
  d2(82, 8, 'HP_HEALED',    'player2', { delta: 8 }),

  // Turn 9 — Null.exe Singularity Strike DOUBLE (HP ≤15) — FINISH
  d2(83, 9, 'TURN_STARTED', 'player1', { mana: 9, maxMana: 9 }),
  d2(84, 9, 'CARD_DRAWN',   'player1', { cardName: 'Singularity Strike', handSize: 3 }),
  d2(85, 9, 'CARD_PLAYED',  'player1', { cardName: 'Singularity Strike', manaCost: 8 }),
  d2(86, 9, 'DAMAGE_DEALT', 'player1', { dealt: 24, absorbed: 0 }),
  d2(87, 9, 'GAME_OVER',    null,      { winner: 'player1', reason: 'HP depleted' }),
];

// ─── Demo 3: Genesis/Nova-Aria wins vs Cypher/Iron-Bastion ──────────────────
export const DEMO_GENESIS_BATTLE: DemoBattleRow = {
  game_id: 'demo-genesis',
  p1_address: '0xGen3s1s000000000000000000000000000030',
  p2_address: '0xCyph3r000000000000000000000000000040',
  winner_address: '0xGen3s1s000000000000000000000000000030',
  p1_leader: 'Nova-Aria',
  p2_leader: 'Iron-Bastion',
  p1_final_hp: 22,
  p2_final_hp: 0,
  total_turns: 14,
  ended_at: Date.now(),
};

const d3 = (id: number, turn: number, type: string, player: string | null, data: Record<string, unknown>) =>
  ev('demo-genesis', id, turn, type, player, data);

export const DEMO_GENESIS_EVENTS: DemoEventRow[] = [
  // Turn 1
  d3(1,  1, 'TURN_STARTED', 'player1', { mana: 1, maxMana: 1 }),
  d3(2,  1, 'CARD_DRAWN',   'player1', { cardName: 'Fan Support', handSize: 4 }),
  d3(3,  1, 'CARD_DRAWN',   'player1', { cardName: 'Healing Song', handSize: 5 }),
  d3(4,  1, 'CARD_PLAYED',  'player1', { cardName: 'Fan Support', manaCost: 1 }),
  d3(5,  1, 'HP_HEALED',    'player1', { delta: 1 }),

  d3(6,  1, 'TURN_STARTED', 'player2', { mana: 1, maxMana: 1 }),
  d3(7,  1, 'CARD_DRAWN',   'player2', { cardName: 'Merkle Proof', handSize: 4 }),
  d3(8,  1, 'CARD_PLAYED',  'player2', { cardName: 'Merkle Proof', manaCost: 1 }),
  d3(9,  1, 'SHIELD_GAINED','player2', { delta: 1 }),

  // Turn 2
  d3(10, 2, 'TURN_STARTED', 'player1', { mana: 2, maxMana: 2 }),
  d3(11, 2, 'CARD_DRAWN',   'player1', { cardName: 'Idol Blessing', handSize: 5 }),
  d3(12, 2, 'CARD_DRAWN',   'player1', { cardName: 'Encore Performance', handSize: 6 }),
  d3(13, 2, 'CARD_PLAYED',  'player1', { cardName: 'Healing Song', manaCost: 1 }),
  d3(14, 2, 'HP_HEALED',    'player1', { delta: 4 }),
  d3(15, 2, 'CARD_PLAYED',  'player1', { cardName: 'Idol Blessing', manaCost: 1 }),
  d3(16, 2, 'HP_HEALED',    'player1', { delta: 3 }),

  d3(17, 2, 'TURN_STARTED', 'player2', { mana: 2, maxMana: 2 }),
  d3(18, 2, 'CARD_DRAWN',   'player2', { cardName: 'Firewall Protocol', handSize: 4 }),
  d3(19, 2, 'CARD_PLAYED',  'player2', { cardName: 'Firewall Protocol', manaCost: 2 }),
  d3(20, 2, 'SHIELD_GAINED','player2', { delta: 3 }),

  // Turn 3
  d3(21, 3, 'TURN_STARTED', 'player1', { mana: 3, maxMana: 3 }),
  d3(22, 3, 'CARD_DRAWN',   'player1', { cardName: 'Viral Moment', handSize: 6 }),
  d3(23, 3, 'CARD_DRAWN',   'player1', { cardName: 'Glitter Bomb', handSize: 7 }),
  d3(24, 3, 'CARD_PLAYED',  'player1', { cardName: 'Encore Performance', manaCost: 2 }),
  d3(25, 3, 'CARD_PLAYED',  'player1', { cardName: 'Viral Moment', manaCost: 1 }),

  d3(26, 3, 'TURN_STARTED', 'player2', { mana: 3, maxMana: 3 }),
  d3(27, 3, 'CARD_DRAWN',   'player2', { cardName: 'Zero-Knowledge Block', handSize: 4 }),
  d3(28, 3, 'CARD_PLAYED',  'player2', { cardName: 'Zero-Knowledge Block', manaCost: 3 }),
  d3(29, 3, 'SHIELD_GAINED','player2', { delta: 6 }),

  // Turn 4 — Nova-Aria big hand advantage
  d3(30, 4, 'TURN_STARTED', 'player1', { mana: 4, maxMana: 4 }),
  d3(31, 4, 'CARD_DRAWN',   'player1', { cardName: 'Star Power', handSize: 8 }),
  d3(32, 4, 'CARD_DRAWN',   'player1', { cardName: 'Genesis Protocol', handSize: 9 }),
  d3(33, 4, 'CARD_PLAYED',  'player1', { cardName: 'Star Power', manaCost: 3 }),
  d3(34, 4, 'HP_HEALED',    'player1', { delta: 5 }),
  d3(35, 4, 'CARD_PLAYED',  'player1', { cardName: 'Glitter Bomb', manaCost: 1 }),
  d3(36, 4, 'DAMAGE_DEALT', 'player1', { dealt: 4, absorbed: 4 }),
  d3(37, 4, 'HP_HEALED',    'player1', { delta: 2 }),

  d3(38, 4, 'TURN_STARTED', 'player2', { mana: 4, maxMana: 4 }),
  d3(39, 4, 'CARD_DRAWN',   'player2', { cardName: 'Consensus Shield', handSize: 4 }),
  d3(40, 4, 'CARD_PLAYED',  'player2', { cardName: 'Consensus Shield', manaCost: 5 }),
  d3(41, 4, 'SHIELD_GAINED','player2', { delta: 8 }),

  // Turn 5
  d3(42, 5, 'TURN_STARTED', 'player1', { mana: 5, maxMana: 5 }),
  d3(43, 5, 'CARD_DRAWN',   'player1', { cardName: 'Crowd Surge', handSize: 9 }),
  d3(44, 5, 'CARD_DRAWN',   'player1', { cardName: 'Supercharged Cheer', handSize: 10 }),
  d3(45, 5, 'CARD_PLAYED',  'player1', { cardName: 'Crowd Surge', manaCost: 2 }),
  d3(46, 5, 'DAMAGE_DEALT', 'player1', { dealt: 3, absorbed: 3 }),
  d3(47, 5, 'CARD_PLAYED',  'player1', { cardName: 'Genesis Protocol', manaCost: 3 }),
  d3(48, 5, 'HP_HEALED',    'player1', { delta: 8 }),

  d3(49, 5, 'TURN_STARTED', 'player2', { mana: 5, maxMana: 5 }),
  d3(50, 5, 'CARD_DRAWN',   'player2', { cardName: 'DDoS Countermeasure', handSize: 3 }),
  d3(51, 5, 'CARD_PLAYED',  'player2', { cardName: 'DDoS Countermeasure', manaCost: 4 }),
  d3(52, 5, 'SHIELD_GAINED','player2', { delta: 3 }),

  // Turn 6 — Genesis draws 10+ cards now
  d3(53, 6, 'TURN_STARTED', 'player1', { mana: 6, maxMana: 6 }),
  d3(54, 6, 'CARD_DRAWN',   'player1', { cardName: 'Idol Convergence', handSize: 10 }),
  d3(55, 6, 'CARD_DRAWN',   'player1', { cardName: 'Holographic Shield', handSize: 11 }),
  d3(56, 6, 'CARD_PLAYED',  'player1', { cardName: 'Supercharged Cheer', manaCost: 2 }),
  d3(57, 6, 'HP_HEALED',    'player1', { delta: 2 }),
  d3(58, 6, 'CARD_PLAYED',  'player1', { cardName: 'Idol Convergence', manaCost: 4 }),
  d3(59, 6, 'HP_HEALED',    'player1', { delta: 6 }),
  d3(60, 6, 'SHIELD_GAINED','player1', { delta: 6 }),

  d3(61, 6, 'TURN_STARTED', 'player2', { mana: 6, maxMana: 6 }),
  d3(62, 6, 'CARD_DRAWN',   'player2', { cardName: 'Blockchain Fortress', handSize: 3 }),
  d3(63, 6, 'CARD_PLAYED',  'player2', { cardName: 'Blockchain Fortress', manaCost: 7 }),
  d3(64, 6, 'SHIELD_GAINED','player2', { delta: 12 }),

  // Turn 7 — Genesis pivots to offense
  d3(65, 7, 'TURN_STARTED', 'player1', { mana: 7, maxMana: 7 }),
  d3(66, 7, 'CARD_DRAWN',   'player1', { cardName: 'Final Broadcast', handSize: 11 }),
  d3(67, 7, 'CARD_DRAWN',   'player1', { cardName: 'Glitter Bomb', handSize: 12 }),
  d3(68, 7, 'CARD_PLAYED',  'player1', { cardName: 'Holographic Shield', manaCost: 3 }),
  d3(69, 7, 'SHIELD_GAINED','player1', { delta: 5 }),
  d3(70, 7, 'HP_HEALED',    'player1', { delta: 2 }),
  d3(71, 7, 'CARD_PLAYED',  'player1', { cardName: 'Glitter Bomb', manaCost: 3 }),
  d3(72, 7, 'DAMAGE_DEALT', 'player1', { dealt: 4, absorbed: 4 }),
  d3(73, 7, 'HP_HEALED',    'player1', { delta: 2 }),

  d3(74, 7, 'TURN_STARTED', 'player2', { mana: 7, maxMana: 7 }),
  d3(75, 7, 'CARD_DRAWN',   'player2', { cardName: 'Counter Strike', handSize: 3 }),
  d3(76, 7, 'CARD_PLAYED',  'player2', { cardName: 'Counter Strike', manaCost: 4 }),
  d3(77, 7, 'SHIELD_GAINED','player2', { delta: 4 }),
  d3(78, 7, 'DAMAGE_DEALT', 'player2', { dealt: 4, absorbed: 5 }),

  // Turn 8 — Nova-Aria begins the overpower
  d3(79, 8, 'TURN_STARTED', 'player1', { mana: 8, maxMana: 8 }),
  d3(80, 8, 'CARD_DRAWN',   'player1', { cardName: 'Idol Cascade', handSize: 12 }),
  d3(81, 8, 'CARD_DRAWN',   'player1', { cardName: 'Crowd Surge', handSize: 13 }),
  d3(82, 8, 'CARD_PLAYED',  'player1', { cardName: 'Idol Cascade', manaCost: 6 }),
  d3(83, 8, 'HP_HEALED',    'player1', { delta: 4 }),
  d3(84, 8, 'CARD_PLAYED',  'player1', { cardName: 'Crowd Surge', manaCost: 2 }),
  d3(85, 8, 'DAMAGE_DEALT', 'player1', { dealt: 3, absorbed: 3 }),

  d3(86, 8, 'TURN_STARTED', 'player2', { mana: 8, maxMana: 8 }),
  d3(87, 8, 'CARD_DRAWN',   'player2', { cardName: 'Proof of Work Shield', handSize: 3 }),
  d3(88, 8, 'CARD_PLAYED',  'player2', { cardName: 'Proof of Work Shield', manaCost: 3 }),
  d3(89, 8, 'SHIELD_GAINED','player2', { delta: 5 }),

  // Turn 9–10 — pressure builds
  d3(90, 9, 'TURN_STARTED', 'player1', { mana: 9, maxMana: 9 }),
  d3(91, 9, 'CARD_DRAWN',   'player1', { cardName: 'Glitter Bomb', handSize: 13 }),
  d3(92, 9, 'CARD_DRAWN',   'player1', { cardName: 'Genesis Spark', handSize: 14 }),
  d3(93, 9, 'CARD_PLAYED',  'player1', { cardName: 'Final Broadcast', manaCost: 7 }),
  d3(94, 9, 'HP_HEALED',    'player1', { delta: 10 }),
  d3(95, 9, 'CARD_PLAYED',  'player1', { cardName: 'Glitter Bomb', manaCost: 2 }),
  d3(96, 9, 'DAMAGE_DEALT', 'player1', { dealt: 4, absorbed: 4 }),
  d3(97, 9, 'HP_HEALED',    'player1', { delta: 2 }),

  d3(98,  9, 'TURN_STARTED', 'player2', { mana: 9, maxMana: 9 }),
  d3(99,  9, 'CARD_DRAWN',   'player2', { cardName: 'Smart Contract Lock', handSize: 3 }),
  d3(100, 9, 'CARD_PLAYED',  'player2', { cardName: 'Smart Contract Lock', manaCost: 4 }),
  d3(101, 9, 'SHIELD_GAINED','player2', { delta: 5 }),

  d3(102, 10, 'TURN_STARTED', 'player1', { mana: 10, maxMana: 10 }),
  d3(103, 10, 'CARD_DRAWN',   'player1', { cardName: 'Crowd Surge', handSize: 14 }),
  d3(104, 10, 'CARD_DRAWN',   'player1', { cardName: 'Harmony Cascade', handSize: 15 }),
  d3(105, 10, 'CARD_PLAYED',  'player1', { cardName: 'Genesis Spark', manaCost: 1 }),
  d3(106, 10, 'CARD_PLAYED',  'player1', { cardName: 'Crowd Surge', manaCost: 2 }),
  d3(107, 10, 'DAMAGE_DEALT', 'player1', { dealt: 3, absorbed: 3 }),
  d3(108, 10, 'CARD_PLAYED',  'player1', { cardName: 'Harmony Cascade', manaCost: 3 }),
  d3(109, 10, 'HP_HEALED',    'player1', { delta: 4 }),

  d3(110, 10, 'TURN_STARTED', 'player2', { mana: 10, maxMana: 10 }),
  d3(111, 10, 'CARD_DRAWN',   'player2', { cardName: 'Chain Reaction', handSize: 3 }),
  d3(112, 10, 'CARD_PLAYED',  'player2', { cardName: 'Chain Reaction', manaCost: 3 }),
  d3(113, 10, 'SHIELD_GAINED','player2', { delta: 4 }),

  // Turn 11 — Genesis punches through all shields
  d3(114, 11, 'TURN_STARTED', 'player1', { mana: 10, maxMana: 10 }),
  d3(115, 11, 'CARD_DRAWN',   'player1', { cardName: 'Glitter Bomb', handSize: 15 }),
  d3(116, 11, 'CARD_DRAWN',   'player1', { cardName: 'Crowd Surge', handSize: 16 }),
  d3(117, 11, 'CARD_PLAYED',  'player1', { cardName: 'Glitter Bomb', manaCost: 3 }),
  d3(118, 11, 'DAMAGE_DEALT', 'player1', { dealt: 4, absorbed: 4 }),
  d3(119, 11, 'HP_HEALED',    'player1', { delta: 2 }),
  d3(120, 11, 'CARD_PLAYED',  'player1', { cardName: 'Crowd Surge', manaCost: 2 }),
  d3(121, 11, 'DAMAGE_DEALT', 'player1', { dealt: 3, absorbed: 0 }),

  d3(122, 11, 'TURN_STARTED', 'player2', { mana: 10, maxMana: 10 }),
  d3(123, 11, 'CARD_DRAWN',   'player2', { cardName: 'Zero-Knowledge Block', handSize: 3 }),
  d3(124, 11, 'CARD_PLAYED',  'player2', { cardName: 'Zero-Knowledge Block', manaCost: 3 }),
  d3(125, 11, 'SHIELD_GAINED','player2', { delta: 6 }),

  // Turn 12
  d3(126, 12, 'TURN_STARTED', 'player1', { mana: 10, maxMana: 10 }),
  d3(127, 12, 'CARD_DRAWN',   'player1', { cardName: 'Idol Cascade', handSize: 16 }),
  d3(128, 12, 'CARD_DRAWN',   'player1', { cardName: 'Final Broadcast', handSize: 17 }),
  d3(129, 12, 'CARD_PLAYED',  'player1', { cardName: 'Idol Cascade', manaCost: 6 }),
  d3(130, 12, 'HP_HEALED',    'player1', { delta: 4 }),
  d3(131, 12, 'CARD_PLAYED',  'player1', { cardName: 'Glitter Bomb', manaCost: 3 }),
  d3(132, 12, 'DAMAGE_DEALT', 'player1', { dealt: 4, absorbed: 4 }),
  d3(133, 12, 'HP_HEALED',    'player1', { delta: 2 }),

  d3(134, 12, 'TURN_STARTED', 'player2', { mana: 10, maxMana: 10 }),
  d3(135, 12, 'CARD_DRAWN',   'player2', { cardName: 'Node Validator', handSize: 3 }),
  d3(136, 12, 'CARD_PLAYED',  'player2', { cardName: 'Node Validator', manaCost: 2 }),
  d3(137, 12, 'SHIELD_GAINED','player2', { delta: 2 }),

  // Turn 13
  d3(138, 13, 'TURN_STARTED', 'player1', { mana: 10, maxMana: 10 }),
  d3(139, 13, 'CARD_DRAWN',   'player1', { cardName: 'Crowd Surge', handSize: 17 }),
  d3(140, 13, 'CARD_DRAWN',   'player1', { cardName: 'Glitter Bomb', handSize: 18 }),
  d3(141, 13, 'CARD_PLAYED',  'player1', { cardName: 'Final Broadcast', manaCost: 7 }),
  d3(142, 13, 'HP_HEALED',    'player1', { delta: 10 }),
  d3(143, 13, 'CARD_PLAYED',  'player1', { cardName: 'Crowd Surge', manaCost: 2 }),
  d3(144, 13, 'DAMAGE_DEALT', 'player1', { dealt: 3, absorbed: 2 }),
  d3(145, 13, 'CARD_PLAYED',  'player1', { cardName: 'Glitter Bomb', manaCost: 1 }),
  d3(146, 13, 'DAMAGE_DEALT', 'player1', { dealt: 4, absorbed: 0 }),
  d3(147, 13, 'HP_HEALED',    'player1', { delta: 2 }),

  d3(148, 13, 'TURN_STARTED', 'player2', { mana: 10, maxMana: 10 }),
  d3(149, 13, 'CARD_DRAWN',   'player2', { cardName: 'Sybil Resistance', handSize: 3 }),
  d3(150, 13, 'CARD_PLAYED',  'player2', { cardName: 'Sybil Resistance', manaCost: 2 }),
  d3(151, 13, 'SHIELD_GAINED','player2', { delta: 2 }),

  // Turn 14 — Final combo — Genesis floods the board
  d3(152, 14, 'TURN_STARTED', 'player1', { mana: 10, maxMana: 10 }),
  d3(153, 14, 'CARD_DRAWN',   'player1', { cardName: 'Glitter Bomb', handSize: 18 }),
  d3(154, 14, 'CARD_DRAWN',   'player1', { cardName: 'Crowd Surge', handSize: 19 }),
  d3(155, 14, 'CARD_PLAYED',  'player1', { cardName: 'Glitter Bomb', manaCost: 3 }),
  d3(156, 14, 'DAMAGE_DEALT', 'player1', { dealt: 4, absorbed: 2 }),
  d3(157, 14, 'HP_HEALED',    'player1', { delta: 2 }),
  d3(158, 14, 'CARD_PLAYED',  'player1', { cardName: 'Crowd Surge', manaCost: 2 }),
  d3(159, 14, 'DAMAGE_DEALT', 'player1', { dealt: 3, absorbed: 0 }),
  d3(160, 14, 'CARD_PLAYED',  'player1', { cardName: 'Glitter Bomb', manaCost: 3 }),
  d3(161, 14, 'DAMAGE_DEALT', 'player1', { dealt: 4, absorbed: 0 }),
  d3(162, 14, 'HP_HEALED',    'player1', { delta: 2 }),
  d3(163, 14, 'GAME_OVER',    null,      { winner: 'player1', reason: 'HP depleted' }),
];

export const ALL_DEMOS: { battle: DemoBattleRow; events: DemoEventRow[] }[] = [
  { battle: DEMO_BATTLE,         events: DEMO_EVENTS },
  { battle: DEMO_VOID_BATTLE,    events: DEMO_VOID_EVENTS },
  { battle: DEMO_GENESIS_BATTLE, events: DEMO_GENESIS_EVENTS },
];

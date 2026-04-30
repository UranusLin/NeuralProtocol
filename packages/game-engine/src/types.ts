// ─── Core domain types for Neural Protocol game engine ────────────────────────

export type Faction = 'CYPHER_LIVE' | 'VOID_STREAMERS' | 'GENESIS_IDOLS' | 'NEUTRAL';
export type CardType = 'LEADER' | 'ACTION' | 'ITEM';
export type Rarity = 'COMMON' | 'UNCOMMON' | 'RARE' | 'EPIC' | 'LEGENDARY';
export type PlayerId = 'player1' | 'player2';
export type GamePhase = 'SETUP' | 'DRAW' | 'MAIN' | 'END' | 'GAME_OVER';
export type EffectTrigger =
  | 'ON_PLAY'
  | 'START_OF_TURN'
  | 'END_OF_TURN'
  | 'ALWAYS'
  | 'ON_ITEM_PLAYED';

// ─── Card definitions (loaded from CSV) ───────────────────────────────────────

export interface CardEffect {
  type: string;
  value: number;
  value2: number;
  trigger: EffectTrigger;
  condition: string; // empty string = unconditional
}

export interface CardDefinition {
  id: string;
  name: string;
  faction: Faction;
  cardType: CardType;
  cost: number;
  rarity: Rarity;
  dropWeight: number; // gacha pull weight — COMMON=60, UNCOMMON=25, RARE=10, EPIC=4, LEGENDARY=1
  effects: CardEffect[];
  description: string;
}

// ─── Runtime card instance (has a unique ID for hand/deck tracking) ───────────

export interface CardInstance {
  instanceId: string;
  definition: CardDefinition;
}

// ─── Status effects applied to players ────────────────────────────────────────

export interface StatusEffect {
  id: string;
  type: string;
  value: number;
  value2: number;
  remainingTurns: number; // -1 = permanent until manually removed
  sourceCardId: string;
}

// ─── Effects that resolve on a future trigger ─────────────────────────────────

export interface PendingEffect {
  id: string;
  type: string;
  value: number;
  triggerOn: 'NEXT_OPP_ACTION' | 'NEXT_TURN_START';
  sourcePlayerId: PlayerId;
}

// ─── Full player runtime state ─────────────────────────────────────────────────

export interface PlayerState {
  id: string;
  playerId: PlayerId;

  // Resources
  hp: number;
  maxHp: number;
  shield: number;

  // Mana system
  mana: number;         // current available mana
  maxMana: number;      // hard cap from turn progression (1 → 10)
  manaBonusFlat: number; // flat bonus from passive items (Validator Node)
  nextTurnManaCapDelta: number; // Flash Loan penalty / HODL bonus

  // Deck zones
  deck: CardInstance[];
  hand: CardInstance[];
  discard: CardInstance[];

  // Leader (stays in play, passive)
  leader: CardDefinition;

  // Equipped items (persistent)
  equippedItems: CardInstance[];

  // Status and pending
  statusEffects: StatusEffect[];
  pendingEffects: PendingEffect[];

  // Per-turn tracking (reset each turn)
  damageReceivedThisTurn: number;
  itemsPlayedThisTurn: number;
  attackCardsPlayedThisTurn: number;
  cardsPlayedThisTurn: number;
  extraCardPlays: number; // from Layer 2 Rollup
  handObfuscated: boolean; // from Zero-Knowledge Block

  // Fatigue counter (increments each turn deck is empty)
  fatigueCounter: number;
}

// ─── Full serialisable game state ─────────────────────────────────────────────

export interface GameState {
  id: string;
  turn: number;
  phase: GamePhase;
  activePlayer: PlayerId;
  players: { player1: PlayerState; player2: PlayerState };
  log: GameLogEntry[];
  winner: PlayerId | null;
  rngSeed: number; // deterministic RNG seed for random effects
}

// ─── Actions sent between agents over AXL ─────────────────────────────────────

export type GameAction =
  | { type: 'PLAY_CARD'; playerId: PlayerId; cardInstanceId: string }
  | { type: 'END_TURN'; playerId: PlayerId }
  | { type: 'CONCEDE'; playerId: PlayerId };

// ─── Events emitted by the engine (consumed by UI & agent) ────────────────────

export type GameEventType =
  | 'CARD_PLAYED'
  | 'DAMAGE_DEALT'
  | 'SHIELD_GAINED'
  | 'HP_HEALED'
  | 'MANA_CHANGED'
  | 'CARD_DRAWN'
  | 'CARD_DISCARDED'
  | 'ITEM_EQUIPPED'
  | 'ITEM_REMOVED'
  | 'STATUS_APPLIED'
  | 'STATUS_EXPIRED'
  | 'FATIGUE_DAMAGE'
  | 'TURN_STARTED'
  | 'TURN_ENDED'
  | 'GAME_OVER'
  | 'HAND_OBFUSCATED'
  | 'HAND_REVEALED';

export interface GameEvent {
  type: GameEventType;
  playerId?: PlayerId;
  data: Record<string, unknown>;
  timestamp: number;
}

export interface GameLogEntry {
  turn: number;
  action: GameAction;
  events: GameEvent[];
  timestamp: number;
}

// ─── Result of processing one action ──────────────────────────────────────────

export interface ActionResult {
  newState: GameState;
  events: GameEvent[];
  error?: string;
}

// ─── Deck configuration (persisted by frontend, passed to agent) ───────────────

export interface DeckConfig {
  leaderId: string;
  cardIds: string[]; // 15 definition IDs
  tacticalPrompt: string;
  ownerAddress: string;
}

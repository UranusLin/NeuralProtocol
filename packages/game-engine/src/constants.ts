// ─── Game balance constants ────────────────────────────────────────────────────

export const GAME_CONSTANTS = {
  STARTING_HP: 30,
  STARTING_MANA: 1,
  MAX_MANA_CAP: 10,
  DECK_SIZE: 15,
  STARTING_HAND_SIZE: 3,
  CARDS_DRAWN_PER_TURN: 1,
  MAX_HAND_SIZE: 7,
  MAX_EQUIPPED_ITEMS: 4,

  // Fatigue: damage when deck is empty, escalates by 1 each trigger
  FATIGUE_BASE_DAMAGE: 1,
} as const;

// ─── Effect type constants (mirrors the effect_1_type column in cards.csv) ─────

export const EFFECT = {
  // Damage
  DAMAGE: 'DAMAGE',
  SELF_DAMAGE: 'SELF_DAMAGE',
  DAMAGE_EQ_HAND: 'DAMAGE_EQ_HAND',

  // Healing & Shield
  SHIELD: 'SHIELD',
  HEAL: 'HEAL',
  FULL_HEAL: 'FULL_HEAL',

  // Mana
  MANA_NOW: 'MANA_NOW',
  MANA_NEXT_PENALTY: 'MANA_NEXT_PENALTY',
  MANA_CAP_BOOST: 'MANA_CAP_BOOST',
  OPP_MANA_REDUCE: 'OPP_MANA_REDUCE',

  // Cards
  DRAW: 'DRAW',
  FORCED_DISCARD_SELF: 'FORCED_DISCARD_SELF',
  OPP_DISCARD: 'OPP_DISCARD',
  RECYCLE_DISCARD: 'RECYCLE_DISCARD',

  // Combat utility
  EXTRA_PLAYS: 'EXTRA_PLAYS',
  REFLECT_NEXT_ACTION: 'REFLECT_NEXT_ACTION',
  SANDWICH_EFFECT: 'SANDWICH_EFFECT',
  SKIP_OPP_DRAW: 'SKIP_OPP_DRAW',

  // Information
  REVEAL_OPP_HAND: 'REVEAL_OPP_HAND',
  OBFUSCATE_HAND: 'OBFUSCATE_HAND',

  // Random
  RANDOM_DMG_HEAL: 'RANDOM_DMG_HEAL',

  // ── Aliases (human-readable CSV names mapped to engine behaviour) ─────────
  MANA_BONUS: 'MANA_BONUS',       // boost next-turn mana cap (= MANA_CAP_BOOST)
  MANA_REFUND: 'MANA_REFUND',     // gain mana right now (= MANA_NOW)
  DISCARD_RANDOM: 'DISCARD_RANDOM', // opponent discards random (= OPP_DISCARD)
  DOUBLE_DAMAGE: 'DOUBLE_DAMAGE', // mark next DAMAGE this turn as ×2
  EXECUTE: 'EXECUTE',             // deal bonus damage if opponent HP ≤ value

  // ── Passive item effects ──────────────────────────────────────────────────
  PASS_SHIELD_REGEN: 'PASS_SHIELD_REGEN',
  PASS_DAMAGE_REDUCE: 'PASS_DAMAGE_REDUCE',
  PASS_ARMOR: 'PASS_ARMOR',
  PASS_SPLIT_DAMAGE: 'PASS_SPLIT_DAMAGE',
  PASS_EXTRA_DRAW: 'PASS_EXTRA_DRAW',
  PASS_DRAIN: 'PASS_DRAIN',
  PASS_MANA_BONUS: 'PASS_MANA_BONUS',
  PASS_START_SHIELD: 'PASS_START_SHIELD',
  PASS_END_REGEN: 'PASS_END_REGEN',
  PASS_ITEM_HEAL: 'PASS_ITEM_HEAL',
  PASS_ITEM_REWARD: 'PASS_ITEM_REWARD',
  PASS_NEXT_ATTACK_BOOST: 'PASS_NEXT_ATTACK_BOOST',
  PASS_STATUS_IMMUNE: 'PASS_STATUS_IMMUNE',
  PASS_MANA_OVERFLOW: 'PASS_MANA_OVERFLOW',
  PASS_BERSERKER_MODE: 'PASS_BERSERKER_MODE',
  PASS_COPY_LAST_OPP_SPELL: 'PASS_COPY_LAST_OPP_SPELL',
} as const;

export type EffectType = (typeof EFFECT)[keyof typeof EFFECT];

// ─── Condition identifiers ─────────────────────────────────────────────────────

export const CONDITION = {
  HP_BELOW_15: 'HP_BELOW_15',
  HP_BELOW_10: 'HP_BELOW_10',
  HAS_SHIELD: 'HAS_SHIELD',
  HAS_SHIELD_GTE_5: 'HAS_SHIELD_GTE_5',
  HAS_SHIELD_GTE_8: 'HAS_SHIELD_GTE_8',
  NO_DAMAGE_TAKEN: 'NO_DAMAGE_TAKEN',
  ITEM_PLAYED_THIS_TURN: 'ITEM_PLAYED_THIS_TURN',
  OPPONENT_HP_LTE_15: 'OPPONENT_HP_LTE_15',
  OPPONENT_HP_LTE_10: 'OPPONENT_HP_LTE_10',
} as const;

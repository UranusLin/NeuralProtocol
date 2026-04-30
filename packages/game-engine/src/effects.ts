// ─── Data-driven effect handler registry ──────────────────────────────────────
// Each effect type maps to a pure function: (state, caster, effect) → events[]
// The engine calls these handlers; handlers never mutate state directly.

import type {
  GameState,
  GameEvent,
  PlayerId,
  CardEffect,
  PlayerState,
  CardInstance,
  PendingEffect,
} from './types.js';
import { EFFECT, CONDITION, GAME_CONSTANTS } from './constants.js';

// ─── Utility: produce a timestamped event ────────────────────────────────────

function evt(
  type: GameEvent['type'],
  playerId: PlayerId | undefined,
  data: Record<string, unknown>,
): GameEvent {
  return { type, playerId, data, timestamp: Date.now() };
}

// ─── Utility: deterministic RNG based on state seed ──────────────────────────

export function lcg(seed: number): { value: number; nextSeed: number } {
  // Linear congruential generator — good enough for game randomness
  const nextSeed = (seed * 1664525 + 1013904223) & 0xffffffff;
  return { value: (nextSeed >>> 0) / 0x100000000, nextSeed };
}

// ─── Utility: apply damage with all passive modifiers ────────────────────────

export function applyDamageToPlayer(
  player: PlayerState,
  rawDamage: number,
): { updatedPlayer: PlayerState; actualDamage: number; shieldAbsorbed: number; events: GameEvent[] } {
  const events: GameEvent[] = [];
  let damage = rawDamage;

  // 1a. Leader PASS_ARMOR (e.g. Iron-Bastion leader passive)
  const leaderArmor = player.leader.effects.find((e) => e.type === EFFECT.PASS_ARMOR);
  if (leaderArmor) damage = Math.max(0, damage - leaderArmor.value);

  // 1b. Flat armor from equipped items
  const armorItems = player.equippedItems.filter((i) =>
    i.definition.effects.some((e) => e.type === EFFECT.PASS_ARMOR),
  );
  for (const item of armorItems) {
    const armEff = item.definition.effects.find((e) => e.type === EFFECT.PASS_ARMOR);
    if (armEff) damage = Math.max(0, damage - armEff.value);
  }

  // 2. Damage reduction for hits above threshold (Cold Wallet Armor)
  const reduceItem = player.equippedItems.find((i) =>
    i.definition.effects.some((e) => e.type === EFFECT.PASS_DAMAGE_REDUCE),
  );
  if (reduceItem) {
    const redEff = reduceItem.definition.effects.find((e) => e.type === EFFECT.PASS_DAMAGE_REDUCE);
    if (redEff && damage > redEff.value) {
      damage = Math.floor(damage * redEff.value2);
    }
  }

  // 3. Split damage (Threshold Signature)
  const splitItem = player.equippedItems.find((i) =>
    i.definition.effects.some((e) => e.type === EFFECT.PASS_SPLIT_DAMAGE),
  );
  if (splitItem && damage > 1) {
    damage = Math.floor(damage / 2);
  }

  // 4. Status immune blocks debuff sources but not direct damage
  // (handled at the effect dispatch level)

  // 5. Absorb with shield first
  let shieldAbsorbed = 0;
  let updatedShield = player.shield;
  if (damage > 0 && updatedShield > 0) {
    shieldAbsorbed = Math.min(updatedShield, damage);
    updatedShield -= shieldAbsorbed;
    damage -= shieldAbsorbed;
    if (shieldAbsorbed > 0) {
      events.push(evt('SHIELD_GAINED', player.playerId, { delta: -shieldAbsorbed, current: updatedShield }));
    }
  }

  // 6. Apply remaining to HP
  const newHp = Math.max(0, player.hp - damage);
  const actualDamage = player.hp - newHp;

  const updatedPlayer: PlayerState = {
    ...player,
    hp: newHp,
    shield: updatedShield,
    damageReceivedThisTurn: player.damageReceivedThisTurn + rawDamage,
  };

  if (actualDamage > 0 || shieldAbsorbed > 0) {
    events.push(
      evt('DAMAGE_DEALT', player.playerId, {
        raw: rawDamage,
        absorbed: shieldAbsorbed,
        dealt: actualDamage,
        currentHp: newHp,
      }),
    );
  }

  return { updatedPlayer, actualDamage, shieldAbsorbed, events };
}

// ─── Utility: draw N cards for a player ───────────────────────────────────────

export function drawCards(
  state: GameState,
  playerId: PlayerId,
  count: number,
): { newState: GameState; events: GameEvent[] } {
  const events: GameEvent[] = [];
  let player = { ...state.players[playerId] };
  let rngSeed = state.rngSeed;

  for (let i = 0; i < count; i++) {
    if (player.deck.length === 0) {
      // Fatigue
      player.fatigueCounter += 1;
      const fatigueDmg = player.fatigueCounter;
      const res = applyDamageToPlayer(player, fatigueDmg);
      player = res.updatedPlayer;
      events.push(evt('FATIGUE_DAMAGE', playerId, { damage: fatigueDmg }));
      events.push(...res.events);
      continue;
    }

    if (player.hand.length >= GAME_CONSTANTS.MAX_HAND_SIZE) {
      // Burn top of deck (overdraw)
      const [burned, ...rest] = player.deck;
      player = { ...player, deck: rest, discard: [burned!, ...player.discard] };
      events.push(evt('CARD_DISCARDED', playerId, { cardId: burned!.definition.id, reason: 'OVERDRAW' }));
      continue;
    }

    const [drawn, ...rest] = player.deck;
    player = {
      ...player,
      deck: rest,
      hand: [...player.hand, drawn!],
    };
    events.push(evt('CARD_DRAWN', playerId, { cardId: drawn!.definition.id }));
  }

  return {
    newState: {
      ...state,
      rngSeed,
      players: { ...state.players, [playerId]: player },
    },
    events,
  };
}

// ─── Condition evaluator ───────────────────────────────────────────────────────

export function checkCondition(
  condition: string,
  caster: PlayerState,
  opponent?: PlayerState,
): boolean {
  if (!condition || condition === '') return true;
  switch (condition) {
    case CONDITION.HP_BELOW_15:
      return caster.hp < 15;
    case CONDITION.HP_BELOW_10:
      return caster.hp < 10;
    case CONDITION.HAS_SHIELD:
      return caster.shield > 0;
    case CONDITION.HAS_SHIELD_GTE_5:
      return caster.shield >= 5;
    case CONDITION.HAS_SHIELD_GTE_8:
      return caster.shield >= 8;
    case CONDITION.NO_DAMAGE_TAKEN:
      return caster.damageReceivedThisTurn === 0;
    case CONDITION.ITEM_PLAYED_THIS_TURN:
      return caster.itemsPlayedThisTurn > 0;
    case CONDITION.OPPONENT_HP_LTE_15:
      return (opponent?.hp ?? 999) <= 15;
    case CONDITION.OPPONENT_HP_LTE_10:
      return (opponent?.hp ?? 999) <= 10;
    default:
      return true;
  }
}

// ─── Core effect dispatcher ───────────────────────────────────────────────────
// Returns a new state and emitted events. Called for each effect on a card.

export function dispatchEffect(
  state: GameState,
  casterId: PlayerId,
  effect: CardEffect,
): { newState: GameState; events: GameEvent[] } {
  const opponentId: PlayerId = casterId === 'player1' ? 'player2' : 'player1';
  const caster = state.players[casterId];
  const opponent = state.players[opponentId];
  const events: GameEvent[] = [];
  let players = { ...state.players };
  let rngSeed = state.rngSeed;

  // Condition gate — pass opponent so OPPONENT_HP_LTE_* conditions work
  if (!checkCondition(effect.condition, caster, opponent)) {
    return { newState: state, events: [] };
  }

  switch (effect.type) {
    // ── Damage ─────────────────────────────────────────────────────────────
    case EFFECT.DAMAGE: {
      let dmg = effect.value;

      // Check if caster has active Null berserker passive and this is an attack
      const hasBerserker = caster.leader.effects.some((e) => e.type === EFFECT.PASS_BERSERKER_MODE);
      // (berserker choice is made by agent; state flag checked in engine.ts)

      // Attack boost: from equipped items OR leader passive (Glitch-Vox)
      const hasItemBoost = caster.equippedItems.some((i) =>
        i.definition.effects.some((e) => e.type === EFFECT.PASS_NEXT_ATTACK_BOOST),
      );
      const leaderBoost = caster.leader.effects.find((e) => e.type === EFFECT.PASS_NEXT_ATTACK_BOOST);
      if (caster.attackCardsPlayedThisTurn === 0) {
        if (hasItemBoost) {
          const kitItem = caster.equippedItems.find((i) =>
            i.definition.effects.some((e) => e.type === EFFECT.PASS_NEXT_ATTACK_BOOST),
          )!;
          const kitEff = kitItem.definition.effects.find((e) => e.type === EFFECT.PASS_NEXT_ATTACK_BOOST)!;
          dmg += kitEff.value;
        }
        if (leaderBoost) {
          dmg += leaderBoost.value;
        }
      }

      // DOUBLE_NEXT_DAMAGE status — consumed on use
      const doubleStatus = caster.statusEffects.find((s) => s.type === 'DOUBLE_NEXT_DAMAGE');
      if (doubleStatus) {
        dmg *= 2;
        players = {
          ...players,
          [casterId]: {
            ...players[casterId]!,
            statusEffects: players[casterId]!.statusEffects.filter((s) => s.type !== 'DOUBLE_NEXT_DAMAGE'),
          },
        };
      }

      // Reflect check — does opponent have a pending reflect?
      const reflectIdx = opponent.pendingEffects.findIndex((p) => p.type === 'REFLECT');
      if (reflectIdx !== -1) {
        // Damage bounces back to caster
        const res = applyDamageToPlayer(caster, dmg);
        players = { ...players, [casterId]: res.updatedPlayer };
        events.push(...res.events);
        // Consume the reflect
        const newPending = [...opponent.pendingEffects];
        newPending.splice(reflectIdx, 1);
        players = { ...players, [opponentId]: { ...players[opponentId], pendingEffects: newPending } };
        break;
      }

      const dmgRes = applyDamageToPlayer(opponent, dmg);
      players = { ...players, [opponentId]: dmgRes.updatedPlayer };
      events.push(...dmgRes.events);
      break;
    }

    case EFFECT.SELF_DAMAGE: {
      const res = applyDamageToPlayer(caster, effect.value);
      players = { ...players, [casterId]: res.updatedPlayer };
      events.push(...res.events);
      break;
    }

    case EFFECT.DAMAGE_EQ_HAND: {
      const dmg = caster.hand.length;
      const res = applyDamageToPlayer(opponent, dmg);
      players = { ...players, [opponentId]: res.updatedPlayer };
      events.push(...res.events);
      break;
    }

    // ── Shield & Heal ───────────────────────────────────────────────────────
    case EFFECT.SHIELD: {
      const newShield = caster.shield + effect.value;
      players = { ...players, [casterId]: { ...caster, shield: newShield } };
      events.push(evt('SHIELD_GAINED', casterId, { delta: effect.value, current: newShield }));
      break;
    }

    case EFFECT.HEAL: {
      const healed = Math.min(effect.value, caster.maxHp - caster.hp);
      const newHp = caster.hp + healed;
      players = { ...players, [casterId]: { ...caster, hp: newHp } };
      events.push(evt('HP_HEALED', casterId, { delta: healed, current: newHp }));
      break;
    }

    case EFFECT.FULL_HEAL: {
      const healed = caster.maxHp - caster.hp;
      players = { ...players, [casterId]: { ...caster, hp: caster.maxHp } };
      events.push(evt('HP_HEALED', casterId, { delta: healed, current: caster.maxHp }));
      break;
    }

    // ── Mana ───────────────────────────────────────────────────────────────
    case EFFECT.MANA_NOW: {
      const effectiveCap = Math.min(
        GAME_CONSTANTS.MAX_MANA_CAP,
        caster.maxMana + caster.manaBonusFlat,
      );
      const newMana = Math.min(caster.mana + effect.value, effectiveCap);
      players = { ...players, [casterId]: { ...caster, mana: newMana } };
      events.push(evt('MANA_CHANGED', casterId, { delta: effect.value, current: newMana }));
      break;
    }

    case EFFECT.MANA_NEXT_PENALTY: {
      const p = players[casterId];
      players = { ...players, [casterId]: { ...p, nextTurnManaCapDelta: p.nextTurnManaCapDelta - effect.value } };
      break;
    }

    case EFFECT.MANA_CAP_BOOST: {
      // Temporary boost — lasts value2 turns (stored as status)
      const p = players[casterId];
      players = { ...players, [casterId]: { ...p, nextTurnManaCapDelta: p.nextTurnManaCapDelta + effect.value } };
      events.push(evt('MANA_CHANGED', casterId, { type: 'CAP_BOOST', delta: effect.value }));
      break;
    }

    case EFFECT.OPP_MANA_REDUCE: {
      const opp = players[opponentId];
      // Stored as a negative delta on opponent's next turn
      players = {
        ...players,
        [opponentId]: { ...opp, nextTurnManaCapDelta: opp.nextTurnManaCapDelta - effect.value },
      };
      events.push(evt('MANA_CHANGED', opponentId, { type: 'REDUCED', delta: -effect.value }));
      break;
    }

    // ── Card manipulation ──────────────────────────────────────────────────
    case EFFECT.DRAW: {
      const res = drawCards(
        { ...state, players },
        casterId,
        effect.value,
      );
      players = res.newState.players;
      events.push(...res.events);
      break;
    }

    case EFFECT.FORCED_DISCARD_SELF: {
      // Agent decides which card to discard (or random if agent is offline)
      if (caster.hand.length > 0) {
        const { value, nextSeed } = lcg(rngSeed);
        rngSeed = nextSeed;
        const idx = Math.floor(value * caster.hand.length);
        const hand = [...caster.hand];
        const [discarded] = hand.splice(idx, 1);
        const p = players[casterId];
        players = {
          ...players,
          [casterId]: { ...p, hand, discard: [discarded!, ...p.discard] },
        };
        events.push(evt('CARD_DISCARDED', casterId, { cardId: discarded!.definition.id, reason: 'FORCED' }));
      }
      break;
    }

    case EFFECT.OPP_DISCARD: {
      const opp = players[opponentId];
      if (opp.hand.length === 0) break;
      const { value, nextSeed } = lcg(rngSeed);
      rngSeed = nextSeed;
      const idx = Math.floor(value * opp.hand.length);
      const hand = [...opp.hand];
      const [discarded] = hand.splice(idx, 1);
      players = {
        ...players,
        [opponentId]: { ...opp, hand, discard: [discarded!, ...opp.discard] },
      };
      events.push(evt('CARD_DISCARDED', opponentId, { cardId: discarded!.definition.id, reason: 'OPPONENT_EFFECT' }));
      break;
    }

    case EFFECT.RECYCLE_DISCARD: {
      const p = players[casterId];
      if (p.discard.length === 0) break;
      const count = Math.min(effect.value, p.discard.length);
      const { value, nextSeed } = lcg(rngSeed);
      rngSeed = nextSeed;
      const idx = Math.floor(value * p.discard.length);
      const discard = [...p.discard];
      const [recycled] = discard.splice(idx, 1);
      players = {
        ...players,
        [casterId]: {
          ...p,
          discard,
          hand: [...p.hand, recycled!],
        },
      };
      events.push(evt('CARD_DRAWN', casterId, { cardId: recycled!.definition.id, source: 'DISCARD' }));
      break;
    }

    // ── Combat utility ─────────────────────────────────────────────────────
    case EFFECT.EXTRA_PLAYS: {
      const p = players[casterId];
      players = { ...players, [casterId]: { ...p, extraCardPlays: p.extraCardPlays + effect.value } };
      break;
    }

    case EFFECT.REFLECT_NEXT_ACTION: {
      const p = players[casterId];
      const pending: PendingEffect = {
        id: `reflect_${Date.now()}`,
        type: 'REFLECT',
        value: 1,
        triggerOn: 'NEXT_OPP_ACTION',
        sourcePlayerId: casterId,
      };
      players = { ...players, [casterId]: { ...p, pendingEffects: [...p.pendingEffects, pending] } };
      break;
    }

    case EFFECT.SANDWICH_EFFECT: {
      const opp = players[opponentId];
      const pending: PendingEffect = {
        id: `sandwich_${Date.now()}`,
        type: 'SANDWICH',
        value: effect.value,
        triggerOn: 'NEXT_OPP_ACTION',
        sourcePlayerId: casterId,
      };
      players = { ...players, [opponentId]: { ...opp, pendingEffects: [...opp.pendingEffects, pending] } };
      break;
    }

    case EFFECT.SKIP_OPP_DRAW: {
      // Stored as a status on opponent
      const opp = players[opponentId];
      players = {
        ...players,
        [opponentId]: {
          ...opp,
          statusEffects: [
            ...opp.statusEffects,
            {
              id: `skip_draw_${Date.now()}`,
              type: 'SKIP_DRAW',
              value: effect.value,
              value2: 0,
              remainingTurns: effect.value,
              sourceCardId: '',
            },
          ],
        },
      };
      events.push(evt('STATUS_APPLIED', opponentId, { status: 'SKIP_DRAW', turns: effect.value }));
      break;
    }

    // ── Information ────────────────────────────────────────────────────────
    case EFFECT.REVEAL_OPP_HAND: {
      // Marks opponent hand as revealed this turn — agent sees true hand
      const opp = players[opponentId];
      players = { ...players, [opponentId]: { ...opp, handObfuscated: false } };
      events.push(evt('HAND_REVEALED', opponentId, {}));
      break;
    }

    case EFFECT.OBFUSCATE_HAND: {
      const p = players[casterId];
      players = { ...players, [casterId]: { ...p, handObfuscated: true } };
      events.push(evt('HAND_OBFUSCATED', casterId, {}));
      break;
    }

    // ── Random ─────────────────────────────────────────────────────────────
    case EFFECT.RANDOM_DMG_HEAL: {
      const { value: rand, nextSeed } = lcg(rngSeed);
      rngSeed = nextSeed;
      const range = effect.value2 - effect.value + 1;
      const amount = Math.floor(rand * range) + effect.value;
      const isDamage = Math.floor(rand * 2) === 0;

      if (isDamage) {
        const res = applyDamageToPlayer(opponent, amount);
        players = { ...players, [opponentId]: res.updatedPlayer };
        events.push(...res.events);
      } else {
        const healed = Math.min(amount, caster.maxHp - caster.hp);
        players = { ...players, [casterId]: { ...caster, hp: caster.hp + healed } };
        events.push(evt('HP_HEALED', casterId, { delta: healed, current: caster.hp + healed }));
      }
      break;
    }

    // ── Aliases ────────────────────────────────────────────────────────────
    // These CSV-friendly names map to existing engine behaviours.

    case EFFECT.MANA_BONUS: {
      // "Gain N extra mana next turn" — same as MANA_CAP_BOOST
      const p = players[casterId]!;
      players = { ...players, [casterId]: { ...p, nextTurnManaCapDelta: p.nextTurnManaCapDelta + effect.value } };
      events.push(evt('MANA_CHANGED', casterId, { type: 'CAP_BOOST', delta: effect.value }));
      break;
    }

    case EFFECT.MANA_REFUND: {
      // "Gain N mana right now" — same as MANA_NOW
      const p = players[casterId]!;
      const effectiveCap = Math.min(
        GAME_CONSTANTS.MAX_MANA_CAP,
        p.maxMana + p.manaBonusFlat,
      );
      const newMana = Math.min(p.mana + effect.value, effectiveCap);
      players = { ...players, [casterId]: { ...p, mana: newMana } };
      events.push(evt('MANA_CHANGED', casterId, { delta: effect.value, current: newMana }));
      break;
    }

    case EFFECT.DISCARD_RANDOM: {
      // "Opponent discards 1 random card" — same as OPP_DISCARD
      const opp = players[opponentId]!;
      if (opp.hand.length === 0) break;
      const { value, nextSeed } = lcg(rngSeed);
      rngSeed = nextSeed;
      const idx = Math.floor(value * opp.hand.length);
      const hand = [...opp.hand];
      const [discarded] = hand.splice(idx, 1);
      players = {
        ...players,
        [opponentId]: { ...opp, hand, discard: [discarded!, ...opp.discard] },
      };
      events.push(evt('CARD_DISCARDED', opponentId, { cardId: discarded!.definition.id, reason: 'OPPONENT_EFFECT' }));
      break;
    }

    case EFFECT.DOUBLE_DAMAGE: {
      // Set a one-turn "next DAMAGE is ×2" status on the caster
      const p = players[casterId]!;
      players = {
        ...players,
        [casterId]: {
          ...p,
          statusEffects: [
            ...p.statusEffects,
            {
              id: `double_${Date.now()}`,
              type: 'DOUBLE_NEXT_DAMAGE',
              value: 1,
              value2: 0,
              remainingTurns: 1,
              sourceCardId: '',
            },
          ],
        },
      };
      events.push(evt('STATUS_APPLIED', casterId, { status: 'DOUBLE_NEXT_DAMAGE' }));
      break;
    }

    case EFFECT.EXECUTE: {
      // Deal bonus damage equal to value2 (default 3) if opponent HP ≤ value
      if (opponent.hp <= effect.value) {
        const bonus = effect.value2 > 0 ? effect.value2 : 3;
        const res = applyDamageToPlayer(opponent, bonus);
        players = { ...players, [opponentId]: res.updatedPlayer };
        events.push(...res.events);
      }
      break;
    }

    default:
      // Unknown or passive-only effect — no immediate action
      break;
  }

  return {
    newState: { ...state, rngSeed, players },
    events,
  };
}

// ─── Passive effect processor (called at turn start / end) ────────────────────

export function processPassiveEffects(
  state: GameState,
  playerId: PlayerId,
  trigger: 'START_OF_TURN' | 'END_OF_TURN',
): { newState: GameState; events: GameEvent[] } {
  const player = state.players[playerId];
  const allEvents: GameEvent[] = [];
  let current = state;

  const opponentId: PlayerId = playerId === 'player1' ? 'player2' : 'player1';

  for (const item of player.equippedItems) {
    for (const effect of item.definition.effects) {
      if (effect.trigger !== trigger) continue;
      if (!checkCondition(effect.condition, current.players[playerId], current.players[opponentId])) continue;

      switch (effect.type) {
        case EFFECT.PASS_SHIELD_REGEN: {
          // Aegis leader: end of turn, if no damage taken, gain shield
          if (current.players[playerId].damageReceivedThisTurn === 0) {
            const p = current.players[playerId];
            const newShield = p.shield + effect.value;
            current = {
              ...current,
              players: { ...current.players, [playerId]: { ...p, shield: newShield } },
            };
            allEvents.push(evt('SHIELD_GAINED', playerId, { delta: effect.value, current: newShield, source: 'PASSIVE' }));
          }
          break;
        }

        case EFFECT.PASS_EXTRA_DRAW: {
          const res = drawCards(current, playerId, effect.value);
          current = res.newState;
          allEvents.push(...res.events);
          break;
        }

        case EFFECT.PASS_DRAIN: {
          const res = applyDamageToPlayer(current.players[playerId], effect.value);
          current = {
            ...current,
            players: { ...current.players, [playerId]: res.updatedPlayer },
          };
          allEvents.push(...res.events);
          break;
        }

        case EFFECT.PASS_START_SHIELD: {
          const p = current.players[playerId];
          const newShield = p.shield + effect.value;
          current = {
            ...current,
            players: { ...current.players, [playerId]: { ...p, shield: newShield } },
          };
          allEvents.push(evt('SHIELD_GAINED', playerId, { delta: effect.value, current: newShield, source: 'PASSIVE' }));
          break;
        }

        case EFFECT.PASS_END_REGEN: {
          // NFT Summon: gain HP and Shield end of turn
          const p = current.players[playerId];
          const healed = Math.min(effect.value, p.maxHp - p.hp);
          const newShield = p.shield + effect.value2;
          current = {
            ...current,
            players: {
              ...current.players,
              [playerId]: { ...p, hp: p.hp + healed, shield: newShield },
            },
          };
          if (healed > 0) allEvents.push(evt('HP_HEALED', playerId, { delta: healed, source: 'PASSIVE' }));
          if (effect.value2 > 0) allEvents.push(evt('SHIELD_GAINED', playerId, { delta: effect.value2, current: newShield, source: 'PASSIVE' }));
          break;
        }

        // ── Generic item passives (handle DAMAGE/DRAW/HEAL/MANA from items) ──
        case EFFECT.DAMAGE: {
          // DOT: deal N damage to opponent at trigger (e.g. Memory Leak)
          const res = applyDamageToPlayer(current.players[opponentId], effect.value);
          current = { ...current, players: { ...current.players, [opponentId]: res.updatedPlayer } };
          allEvents.push(...res.events);
          break;
        }

        case EFFECT.DRAW: {
          // Draw N cards at trigger (e.g. Parasocial Bond end-of-turn draw)
          const res = drawCards(current, playerId, effect.value);
          current = res.newState;
          allEvents.push(...res.events);
          break;
        }

        case EFFECT.HEAL: {
          // Heal N HP at trigger (e.g. Stage Presence end-of-turn heal)
          const p = current.players[playerId];
          const healed = Math.min(effect.value, p.maxHp - p.hp);
          if (healed > 0) {
            current = { ...current, players: { ...current.players, [playerId]: { ...p, hp: p.hp + healed } } };
            allEvents.push(evt('HP_HEALED', playerId, { delta: healed, current: p.hp + healed, source: 'ITEM' }));
          }
          break;
        }

        case EFFECT.MANA_BONUS: {
          // Gain bonus mana for next turn at trigger (e.g. Energy Drink)
          const p = current.players[playerId];
          current = { ...current, players: { ...current.players, [playerId]: { ...p, nextTurnManaCapDelta: p.nextTurnManaCapDelta + effect.value } } };
          allEvents.push(evt('MANA_CHANGED', playerId, { type: 'CAP_BOOST', delta: effect.value, source: 'ITEM' }));
          break;
        }

        default:
          break;
      }
    }
  }

  // ── Leader passives for both triggers ─────────────────────────────────────

  for (const effect of player.leader.effects) {
    if (effect.trigger !== trigger) continue;

    const caster = current.players[playerId];
    const opp = current.players[opponentId];
    if (!checkCondition(effect.condition, caster, opp)) continue;

    switch (effect.type) {
      case EFFECT.PASS_SHIELD_REGEN: {
        // Aegis: end-of-turn shield regen if no damage taken (condition already checked above)
        const p = current.players[playerId];
        const newShield = p.shield + effect.value;
        current = {
          ...current,
          players: { ...current.players, [playerId]: { ...p, shield: newShield } },
        };
        allEvents.push(evt('SHIELD_GAINED', playerId, { delta: effect.value, current: newShield, source: 'LEADER' }));
        break;
      }

      case EFFECT.HEAL: {
        // Prism-Echo / Lumina: heal N HP
        const p = current.players[playerId];
        const healed = Math.min(effect.value, p.maxHp - p.hp);
        if (healed > 0) {
          current = {
            ...current,
            players: { ...current.players, [playerId]: { ...p, hp: p.hp + healed } },
          };
          allEvents.push(evt('HP_HEALED', playerId, { delta: healed, current: p.hp + healed, source: 'LEADER' }));
        }
        break;
      }

      case EFFECT.DAMAGE: {
        // Entropy-Wraith: deal N damage to opponent at end-of-turn
        const res = applyDamageToPlayer(current.players[opponentId], effect.value);
        current = {
          ...current,
          players: { ...current.players, [opponentId]: res.updatedPlayer },
        };
        allEvents.push(...res.events);
        break;
      }

      case EFFECT.DRAW: {
        // Nova-Aria: draw N extra cards at start-of-turn
        const res = drawCards(current, playerId, effect.value);
        current = res.newState;
        allEvents.push(...res.events);
        break;
      }

      case EFFECT.MANA_REFUND:
      case EFFECT.MANA_NOW: {
        // Cipher-Ghost: gain N mana now
        const p = current.players[playerId];
        const cap = Math.min(GAME_CONSTANTS.MAX_MANA_CAP, p.maxMana + p.manaBonusFlat);
        const newMana = Math.min(p.mana + effect.value, cap);
        current = {
          ...current,
          players: { ...current.players, [playerId]: { ...p, mana: newMana } },
        };
        allEvents.push(evt('MANA_CHANGED', playerId, { delta: effect.value, current: newMana, source: 'LEADER' }));
        break;
      }

      default:
        break;
    }
  }

  return { newState: current, events: allEvents };
}

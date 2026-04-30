// ─── Turn-based state machine ──────────────────────────────────────────────────
// The engine is a pure function: (state, action) → ActionResult
// No side effects, no I/O — safe to run in browser and Node.js alike.

import type {
  GameState,
  GameAction,
  ActionResult,
  PlayerId,
  PlayerState,
  CardInstance,
  DeckConfig,
  GameEvent,
} from './types.js';
import { GAME_CONSTANTS, EFFECT } from './constants.js';
import {
  dispatchEffect,
  processPassiveEffects,
  drawCards,
  applyDamageToPlayer,
  lcg,
} from './effects.js';
import { getCard } from './card-loader.js';

// ─── Factory: build a fresh PlayerState from a deck config ───────────────────

export function buildPlayerState(
  playerId: PlayerId,
  config: DeckConfig,
  ownerId: string,
): PlayerState {
  const leader = getCard(config.leaderId);

  const deckCards: CardInstance[] = config.cardIds.map((id, i) => ({
    instanceId: `${playerId}_${id}_${i}`,
    definition: getCard(id),
  }));

  return {
    id: ownerId,
    playerId,
    hp: GAME_CONSTANTS.STARTING_HP,
    maxHp: GAME_CONSTANTS.STARTING_HP,
    shield: 0,
    mana: 0,
    maxMana: GAME_CONSTANTS.STARTING_MANA,
    manaBonusFlat: 0,
    nextTurnManaCapDelta: 0,
    deck: deckCards,
    hand: [],
    discard: [],
    leader,
    equippedItems: [],
    statusEffects: [],
    pendingEffects: [],
    damageReceivedThisTurn: 0,
    itemsPlayedThisTurn: 0,
    attackCardsPlayedThisTurn: 0,
    cardsPlayedThisTurn: 0,
    extraCardPlays: 0,
    handObfuscated: false,
    fatigueCounter: 0,
  };
}

// ─── Factory: initialise a new game ───────────────────────────────────────────

export function createGame(
  gameId: string,
  p1Config: DeckConfig,
  p2Config: DeckConfig,
  rngSeed?: number,
): GameState {
  const seed = rngSeed ?? Date.now();

  let state: GameState = {
    id: gameId,
    turn: 1,
    phase: 'SETUP',
    activePlayer: 'player1',
    players: {
      player1: buildPlayerState('player1', p1Config, p1Config.ownerAddress),
      player2: buildPlayerState('player2', p2Config, p2Config.ownerAddress),
    },
    log: [],
    winner: null,
    rngSeed: seed,
  };

  // Shuffle both decks
  state = shuffleDeck(state, 'player1');
  state = shuffleDeck(state, 'player2');

  // Deal opening hands
  state = dealOpeningHands(state);

  // Both players mana starts at 1 on turn 1 (already handled in startTurn)
  state = startTurn(state, 'player1');

  return state;
}

// ─── Shuffle a player's deck using the seeded RNG ────────────────────────────

function shuffleDeck(state: GameState, playerId: PlayerId): GameState {
  let seed = state.rngSeed;
  const deck = [...state.players[playerId].deck];

  for (let i = deck.length - 1; i > 0; i--) {
    const { value, nextSeed } = lcg(seed);
    seed = nextSeed;
    const j = Math.floor(value * (i + 1));
    [deck[i], deck[j]] = [deck[j]!, deck[i]!];
  }

  return {
    ...state,
    rngSeed: seed,
    players: {
      ...state.players,
      [playerId]: { ...state.players[playerId], deck },
    },
  };
}

// ─── Deal opening hands ───────────────────────────────────────────────────────

function dealOpeningHands(state: GameState): GameState {
  let current = state;
  const res1 = drawCards(current, 'player1', GAME_CONSTANTS.STARTING_HAND_SIZE);
  current = res1.newState;
  const res2 = drawCards(current, 'player2', GAME_CONSTANTS.STARTING_HAND_SIZE);
  return res2.newState;
}

// ─── Start of turn logic ──────────────────────────────────────────────────────

export function startTurn(state: GameState, playerId: PlayerId): GameState {
  const events: GameEvent[] = [];
  let player = state.players[playerId];

  // 1. Apply pending next-turn mana cap delta (Flash Loan penalty / HODL bonus)
  let newMaxMana = Math.min(
    GAME_CONSTANTS.MAX_MANA_CAP,
    player.maxMana + 1, // natural ramp: +1 per turn
  );
  // Apply accumulated deltas
  newMaxMana = Math.max(1, newMaxMana + player.nextTurnManaCapDelta);

  // 2. Check Mana Overflow item (Liquidity Pool)
  let carryoverMana = 0;
  const hasOverflow = player.equippedItems.some((i) =>
    i.definition.effects.some((e) => e.type === EFFECT.PASS_MANA_OVERFLOW),
  );
  if (hasOverflow && player.mana >= player.maxMana + player.manaBonusFlat) {
    carryoverMana = 1;
  }

  // 3. Validator Node: +1 flat mana bonus (already counted in manaBonusFlat)

  // 4. Refill mana to cap + bonus
  const effectiveCap = Math.min(GAME_CONSTANTS.MAX_MANA_CAP, newMaxMana + player.manaBonusFlat);
  const newMana = Math.min(effectiveCap, effectiveCap + carryoverMana);

  player = {
    ...player,
    maxMana: newMaxMana,
    mana: newMana,
    nextTurnManaCapDelta: 0, // consumed
    damageReceivedThisTurn: 0,
    itemsPlayedThisTurn: 0,
    attackCardsPlayedThisTurn: 0,
    cardsPlayedThisTurn: 0,
    extraCardPlays: 0,
    handObfuscated: false,
  };

  // 5. Decrement status effect durations
  const updatedStatus = player.statusEffects
    .map((s) => ({ ...s, remainingTurns: s.remainingTurns > 0 ? s.remainingTurns - 1 : -1 }))
    .filter((s) => s.remainingTurns !== 0);
  player = { ...player, statusEffects: updatedStatus };

  // 6. Consume pending effects that trigger at turn start
  const activePending = player.pendingEffects.filter((p) => p.triggerOn === 'NEXT_TURN_START');
  const remaining = player.pendingEffects.filter((p) => p.triggerOn !== 'NEXT_TURN_START');
  player = { ...player, pendingEffects: remaining };

  let current: GameState = {
    ...state,
    phase: 'DRAW',
    activePlayer: playerId,
    players: { ...state.players, [playerId]: player },
  };

  // 7. Apply start-of-turn passive item effects
  const passiveRes = processPassiveEffects(current, playerId, 'START_OF_TURN');
  current = passiveRes.newState;

  // 8. Check SKIP_DRAW status
  const skipDrawEffect = current.players[playerId].statusEffects.find((s) => s.type === 'SKIP_DRAW');
  if (!skipDrawEffect) {
    const drawRes = drawCards(current, playerId, GAME_CONSTANTS.CARDS_DRAWN_PER_TURN);
    current = drawRes.newState;
  }

  // Apply pending start-of-turn effects (sandwich, etc.)
  for (const pe of activePending) {
    if (pe.type === 'SANDWICH') {
      const res = applyDamageToPlayer(current.players[playerId], pe.value);
      current = {
        ...current,
        players: { ...current.players, [playerId]: res.updatedPlayer },
      };
    }
  }

  current = { ...current, phase: 'MAIN' };

  events.push({
    type: 'TURN_STARTED',
    playerId,
    data: { turn: current.turn, mana: current.players[playerId].mana, maxMana: newMaxMana },
    timestamp: Date.now(),
  });

  return current;
}

// ─── Play a card ──────────────────────────────────────────────────────────────

function playCard(
  state: GameState,
  playerId: PlayerId,
  cardInstanceId: string,
): ActionResult {
  const player = state.players[playerId];

  // 1. Find card in hand
  const cardIdx = player.hand.findIndex((c) => c.instanceId === cardInstanceId);
  if (cardIdx === -1) {
    return { newState: state, events: [], error: `Card ${cardInstanceId} not in hand` };
  }
  const card = player.hand[cardIdx]!;

  // 2. Mana check
  let actualCost = card.definition.cost;

  // Zero-Day Exploit cost reduction
  if (card.definition.id === 'void_013' && player.hp < 10) {
    actualCost = Math.max(0, actualCost - 2);
  }

  // Layer 2 Rollup: free extra plays
  const isFreePlay = player.extraCardPlays > 0 && player.cardsPlayedThisTurn > 0;
  if (!isFreePlay && player.mana < actualCost) {
    return { newState: state, events: [], error: `Not enough mana (have ${player.mana}, need ${actualCost})` };
  }

  // 3. Remove card from hand, deduct mana
  const newHand = [...player.hand];
  newHand.splice(cardIdx, 1);

  let updatedPlayer: PlayerState = {
    ...player,
    hand: newHand,
    mana: isFreePlay ? player.mana : player.mana - actualCost,
    cardsPlayedThisTurn: player.cardsPlayedThisTurn + 1,
    extraCardPlays: isFreePlay ? player.extraCardPlays - 1 : player.extraCardPlays,
  };

  if (card.definition.cardType === 'ITEM') {
    updatedPlayer = { ...updatedPlayer, itemsPlayedThisTurn: updatedPlayer.itemsPlayedThisTurn + 1 };
  }
  if (card.definition.cardType === 'ACTION') {
    updatedPlayer = { ...updatedPlayer, attackCardsPlayedThisTurn: updatedPlayer.attackCardsPlayedThisTurn + 1 };
  }

  let current: GameState = {
    ...state,
    players: { ...state.players, [playerId]: updatedPlayer },
  };

  const allEvents: GameEvent[] = [
    {
      type: 'CARD_PLAYED',
      playerId,
      data: { cardId: card.definition.id, cardName: card.definition.name, manaCost: actualCost },
      timestamp: Date.now(),
    },
  ];

  // 4. Consume any pending NEXT_OPP_ACTION effects from caster's perspective
  const opponentId: PlayerId = playerId === 'player1' ? 'player2' : 'player1';
  const opponentPending = current.players[opponentId].pendingEffects;
  const sandwichPending = opponentPending.filter((p) => p.type === 'SANDWICH');
  if (sandwichPending.length > 0 && card.definition.cardType === 'ACTION') {
    // Apply sandwich damage to the opponent (card player = opponent of sandwich caster)
    for (const sw of sandwichPending) {
      const res = applyDamageToPlayer(current.players[opponentId], sw.value);
      current = {
        ...current,
        players: { ...current.players, [opponentId]: res.updatedPlayer },
      };
      allEvents.push(...res.events);
    }
    const remainPending = opponentPending.filter((p) => p.type !== 'SANDWICH');
    current = {
      ...current,
      players: {
        ...current.players,
        [opponentId]: { ...current.players[opponentId], pendingEffects: remainPending },
      },
    };
  }

  // 5. Null leader berserker: if caster chose to activate (tracked via status)
  const nullBerserkerStatus = current.players[playerId].statusEffects.find((s) => s.type === 'BERSERKER_ACTIVE');
  // The agent sets this status before calling play if they want to burn 2HP for +3 dmg.
  // The engine respects it here.

  // 6. Dispatch all card effects
  for (const effect of card.definition.effects) {
    if (effect.trigger !== 'ON_PLAY') continue;

    let effectToDispatch = effect;

    // Null berserker: boost damage effects
    if (nullBerserkerStatus && effect.type === EFFECT.DAMAGE) {
      const dmgBonus = current.players[playerId].leader.effects.find(
        (e) => e.type === EFFECT.PASS_BERSERKER_MODE,
      )?.value2 ?? 3;
      effectToDispatch = { ...effect, value: effect.value + dmgBonus };
      // Pay HP cost
      const hpCost = current.players[playerId].leader.effects.find(
        (e) => e.type === EFFECT.PASS_BERSERKER_MODE,
      )?.value ?? 2;
      const costRes = applyDamageToPlayer(current.players[playerId], hpCost);
      current = {
        ...current,
        players: { ...current.players, [playerId]: costRes.updatedPlayer },
      };
      allEvents.push(...costRes.events);
      // Remove the status
      current = {
        ...current,
        players: {
          ...current.players,
          [playerId]: {
            ...current.players[playerId],
            statusEffects: current.players[playerId].statusEffects.filter((s) => s.type !== 'BERSERKER_ACTIVE'),
          },
        },
      };
    }

    const res = dispatchEffect(current, playerId, effectToDispatch);
    current = res.newState;
    allEvents.push(...res.events);
  }

  // 7. Equip item if it's an ITEM card
  if (card.definition.cardType === 'ITEM') {
    const p = current.players[playerId];

    // Apply passive mana bonus (Validator Node)
    let manaBonusFlat = p.manaBonusFlat;
    if (card.definition.effects.some((e) => e.type === EFFECT.PASS_MANA_BONUS)) {
      manaBonusFlat = Math.min(manaBonusFlat + 1, 3); // cap passive mana stacking at +3
    }

    // Genesis-Idols Aura leader reward
    const hasAura = p.leader.id === 'genesis_leader';
    if (hasAura) {
      const healAmt = Math.min(2, p.maxHp - current.players[playerId].hp);
      const tempMana = Math.min(current.players[playerId].mana + 1, Math.min(GAME_CONSTANTS.MAX_MANA_CAP, p.maxMana + p.manaBonusFlat));
      current = {
        ...current,
        players: {
          ...current.players,
          [playerId]: {
            ...current.players[playerId],
            hp: current.players[playerId].hp + healAmt,
            mana: tempMana,
            manaBonusFlat,
            equippedItems: [...p.equippedItems, card],
          },
        },
      };
      if (healAmt > 0) allEvents.push(evt_('HP_HEALED', playerId, { delta: healAmt, source: 'LEADER_AURA' }));
      allEvents.push(evt_('MANA_CHANGED', playerId, { delta: 1, source: 'LEADER_AURA' }));
    } else {
      current = {
        ...current,
        players: {
          ...current.players,
          [playerId]: {
            ...current.players[playerId],
            manaBonusFlat,
            equippedItems: [...p.equippedItems, card],
          },
        },
      };
    }

    allEvents.push({ type: 'ITEM_EQUIPPED', playerId, data: { cardId: card.definition.id }, timestamp: Date.now() });

    // Yield Farm passive on self
    const yieldFarm = current.players[playerId].equippedItems.find(
      (i) => i.definition.id === 'genesis_004',
    );
    if (yieldFarm) {
      const p2 = current.players[playerId];
      const healed = Math.min(1, p2.maxHp - p2.hp);
      current = {
        ...current,
        players: {
          ...current.players,
          [playerId]: { ...p2, hp: p2.hp + healed },
        },
      };
      if (healed > 0) allEvents.push(evt_('HP_HEALED', playerId, { delta: healed, source: 'YIELD_FARM' }));
    }
  } else {
    // Action card goes to discard
    const p = current.players[playerId];
    current = {
      ...current,
      players: {
        ...current.players,
        [playerId]: { ...p, discard: [card, ...p.discard] },
      },
    };
  }

  // 8. DeFi Combo check — if still has mana effects
  // (handled by the effect dispatcher above via ITEM_PLAYED_THIS_TURN condition)

  // 9. Check win condition
  const opponent = current.players[opponentId];
  let winner: PlayerId | null = null;
  if (opponent.hp <= 0) winner = playerId;
  if (current.players[playerId].hp <= 0) winner = opponentId;

  if (winner) {
    current = { ...current, phase: 'GAME_OVER', winner };
    allEvents.push({
      type: 'GAME_OVER',
      data: { winner },
      timestamp: Date.now(),
    });
  }

  return {
    newState: current,
    events: allEvents,
  };
}

function evt_(
  type: GameEvent['type'],
  playerId: PlayerId | undefined,
  data: Record<string, unknown>,
): GameEvent {
  return { type, playerId, data, timestamp: Date.now() };
}

// ─── End of turn logic ────────────────────────────────────────────────────────

function endTurn(state: GameState, playerId: PlayerId): ActionResult {
  const events: GameEvent[] = [];
  let current = state;

  // 1. End-of-turn passive effects
  const passiveRes = processPassiveEffects(current, playerId, 'END_OF_TURN');
  current = passiveRes.newState;
  events.push(...passiveRes.events);

  events.push({ type: 'TURN_ENDED', playerId, data: { turn: current.turn }, timestamp: Date.now() });

  // 2. Flip active player and start next turn
  const nextPlayer: PlayerId = playerId === 'player1' ? 'player2' : 'player1';
  const nextTurn = playerId === 'player2' ? current.turn + 1 : current.turn;

  current = { ...current, turn: nextTurn, activePlayer: nextPlayer };
  current = startTurn(current, nextPlayer);

  return { newState: current, events };
}

// ─── Main entry point: process any game action ────────────────────────────────

export function processAction(state: GameState, action: GameAction): ActionResult {
  if (state.phase === 'GAME_OVER') {
    return { newState: state, events: [], error: 'Game is already over' };
  }

  switch (action.type) {
    case 'PLAY_CARD': {
      if (state.activePlayer !== action.playerId) {
        return { newState: state, events: [], error: 'Not your turn' };
      }
      if (state.phase !== 'MAIN') {
        return { newState: state, events: [], error: 'Can only play cards in MAIN phase' };
      }
      const result = playCard(state, action.playerId, action.cardInstanceId);
      return {
        ...result,
        newState: {
          ...result.newState,
          log: [
            ...result.newState.log,
            { turn: state.turn, action, events: result.events, timestamp: Date.now() },
          ],
        },
      };
    }

    case 'END_TURN': {
      if (state.activePlayer !== action.playerId) {
        return { newState: state, events: [], error: 'Not your turn' };
      }
      const result = endTurn(state, action.playerId);
      return {
        ...result,
        newState: {
          ...result.newState,
          log: [
            ...result.newState.log,
            { turn: state.turn, action, events: result.events, timestamp: Date.now() },
          ],
        },
      };
    }

    case 'CONCEDE': {
      const winner: PlayerId = action.playerId === 'player1' ? 'player2' : 'player1';
      const newState: GameState = {
        ...state,
        phase: 'GAME_OVER',
        winner,
        log: [
          ...state.log,
          {
            turn: state.turn,
            action,
            events: [{ type: 'GAME_OVER', data: { winner, reason: 'CONCEDE' }, timestamp: Date.now() }],
            timestamp: Date.now(),
          },
        ],
      };
      return {
        newState,
        events: [{ type: 'GAME_OVER', data: { winner, reason: 'CONCEDE' }, timestamp: Date.now() }],
      };
    }

    default:
      return { newState: state, events: [], error: 'Unknown action type' };
  }
}

// ─── Serialise state for AI inference (strips deck order for opponent) ────────

export function serializeStateForAgent(
  state: GameState,
  perspective: PlayerId,
): Record<string, unknown> {
  const opponentId: PlayerId = perspective === 'player1' ? 'player2' : 'player1';
  const self = state.players[perspective];
  const opp = state.players[opponentId];

  return {
    turn: state.turn,
    phase: state.phase,
    self: {
      hp: self.hp,
      maxHp: self.maxHp,
      shield: self.shield,
      mana: self.mana,
      maxMana: self.maxMana,
      hand: self.hand.map((c) => ({
        instanceId: c.instanceId,
        id: c.definition.id,
        name: c.definition.name,
        cost: c.definition.cost,
        type: c.definition.cardType,
        description: c.definition.description,
      })),
      deckSize: self.deck.length,
      discardSize: self.discard.length,
      equippedItems: self.equippedItems.map((i) => i.definition.id),
      leader: self.leader.id,
      statusEffects: self.statusEffects.map((s) => s.type),
      fatigueCounter: self.fatigueCounter,
    },
    opponent: {
      hp: opp.hp,
      maxHp: opp.maxHp,
      shield: opp.shield,
      mana: opp.mana,
      maxMana: opp.maxMana,
      // Hide actual hand if obfuscated (Zero-Knowledge Block)
      handSize: opp.handObfuscated ? '???' : opp.hand.length,
      hand: opp.handObfuscated
        ? []
        : opp.hand.map((c) => ({
            instanceId: c.instanceId,
            id: c.definition.id,
            name: c.definition.name,
            cost: c.definition.cost,
          })),
      deckSize: opp.deck.length,
      equippedItems: opp.equippedItems.map((i) => i.definition.id),
      leader: opp.leader.id,
      statusEffects: opp.statusEffects.map((s) => s.type),
      fatigueCounter: opp.fatigueCounter,
    },
  };
}

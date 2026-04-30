'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { use } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ALL_DEMOS } from '@/data/demo-battle';
import { useI18n, LocaleToggle } from '@/lib/i18n';
import type { CardDefinition } from '@neural-protocol/game-engine';

const API = process.env['NEXT_PUBLIC_SERVER_URL'] ?? 'http://localhost:3001';

const C = {
  bg:     '#f0ebe0',
  panel:  '#faf7f0',
  border: '#ddd5c8',
  text:   '#1e1a14',
  body:   '#6b5f50',
  muted:  '#9a8f80',
  dim:    '#b5a898',
  table:  '#e8e0d4',
};

interface BattleRow {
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

interface EventRow {
  id: number;
  game_id: string;
  turn: number;
  event_type: string;
  player_id: string | null;
  event_data: string;
  ts: number;
}

interface PlayerSnap {
  hp: number;
  shield: number;
  mana: number;
  maxMana: number;
  handSize: number;
  cardsPlayed: string[];
  lastCardId?: string;
  lastDrawnCard?: string;
}

interface GameSnap {
  turn: number;
  p1: PlayerSnap;
  p2: PlayerSnap;
  activePlayer: 'player1' | 'player2' | null;
  lastEvent: string;
  lastCardPlayed?: { side: 'p1' | 'p2'; cardName: string; cardId?: string };
  lastCardDrawn?: { side: 'p1' | 'p2'; cardName: string; cardId?: string };
}

const INITIAL_SNAP: GameSnap = {
  turn: 0,
  p1: { hp: 30, shield: 0, mana: 0, maxMana: 0, handSize: 3, cardsPlayed: [] },
  p2: { hp: 30, shield: 0, mana: 0, maxMana: 0, handSize: 3, cardsPlayed: [] },
  activePlayer: null,
  lastEvent: '',
};

function applyEvent(snap: GameSnap, ev: EventRow, cardNameToId: Map<string, string>): GameSnap {
  const next = JSON.parse(JSON.stringify(snap)) as GameSnap;
  next.lastCardPlayed = undefined;
  const data = JSON.parse(ev.event_data) as Record<string, unknown>;
  const side = ev.player_id === 'player1' ? 'p1' : 'p2';
  const other = side === 'p1' ? 'p2' : 'p1';

  next.lastCardDrawn = undefined;

  switch (ev.event_type) {
    case 'TURN_STARTED':
      next.turn = ev.turn;
      next.activePlayer = ev.player_id as 'player1' | 'player2';
      next[side].mana = Number(data['mana'] ?? snap[side].mana);
      next[side].maxMana = Number(data['maxMana'] ?? snap[side].maxMana);
      next.lastEvent = `Turn ${ev.turn} · ${ev.player_id} starts`;
      break;
    case 'CARD_DRAWN': {
      const drawnName = String(data['cardName'] ?? '');
      const drawnId = cardNameToId.get(drawnName.toLowerCase());
      next[side].handSize = Number(data['handSize'] ?? snap[side].handSize + 1);
      next[side].lastDrawnCard = drawnName;
      next.lastCardDrawn = { side, cardName: drawnName, cardId: drawnId };
      next.lastEvent = `${ev.player_id} drew ${drawnName} (hand: ${next[side].handSize})`;
      break;
    }
    case 'CARD_PLAYED': {
      const cardName = String(data['cardName'] ?? '');
      next[side].cardsPlayed = [...snap[side].cardsPlayed, cardName];
      next[side].handSize = Math.max(0, snap[side].handSize - 1);
      const cardId = cardNameToId.get(cardName.toLowerCase());
      next.lastCardPlayed = { side, cardName, cardId };
      next[side].lastCardId = cardId;
      next.lastEvent = `${ev.player_id} played ${cardName} (${String(data['manaCost'])} mana)`;
      break;
    }
    case 'DAMAGE_DEALT':
      next[other].hp = Math.max(0, snap[other].hp - Number(data['dealt'] ?? 0));
      next[other].shield = Math.max(0, snap[other].shield - Number(data['absorbed'] ?? 0));
      next.lastEvent = `${ev.player_id} dealt ${String(data['dealt'])} damage`;
      break;
    case 'SHIELD_GAINED':
      next[side].shield = Math.max(0, snap[side].shield + Number(data['delta'] ?? 0));
      next.lastEvent = `${ev.player_id} ${Number(data['delta']) >= 0 ? 'gained' : 'lost'} ${Math.abs(Number(data['delta']))} shield`;
      break;
    case 'HP_HEALED':
      next[side].hp = Math.min(30, snap[side].hp + Number(data['delta'] ?? 0));
      next.lastEvent = `${ev.player_id} healed ${String(data['delta'])} HP`;
      break;
    case 'GAME_OVER':
      next.lastEvent = `Game Over · Winner: ${String(data['winner'])}`;
      break;
    default:
      next.lastEvent = ev.event_type.replace(/_/g, ' ').toLowerCase();
  }
  return next;
}

// ── Localised event label ─────────────────────────────────────────────────────

const P_LABEL: Record<string, Record<string, string>> = {
  en:    { player1: 'P1', player2: 'P2' },
  'zh-TW': { player1: 'P1', player2: 'P2' },
};

function formatEventLabel(ev: EventRow, locale: string, t: (k: string, p?: Record<string, string | number>) => string): string {
  const data = JSON.parse(ev.event_data) as Record<string, unknown>;
  const p = (ev.player_id && P_LABEL[locale]?.[ev.player_id]) ?? ev.player_id ?? '';
  switch (ev.event_type) {
    case 'TURN_STARTED':
      return t('replay.ev.turnStart', { turn: ev.turn, player: p });
    case 'CARD_PLAYED':
      return t('replay.ev.cardPlayed', { player: p, card: String(data['cardName'] ?? ''), cost: String(data['manaCost'] ?? '?') });
    case 'CARD_DRAWN':
      return t('replay.ev.cardDrawn', { player: p, card: String(data['cardName'] ?? ''), size: String(data['handSize'] ?? '?') });
    case 'DAMAGE_DEALT':
      return t('replay.ev.damage', { player: p, dmg: String(data['dealt'] ?? 0) });
    case 'SHIELD_GAINED':
      return t('replay.ev.shield', { player: p, val: String(Math.abs(Number(data['delta'] ?? 0))) });
    case 'HP_HEALED':
      return t('replay.ev.heal', { player: p, val: String(data['delta'] ?? 0) });
    case 'GAME_OVER':
      return t('replay.ev.gameOver', { winner: String(data['winner'] ?? '') });
    default:
      return ev.event_type.replace(/_/g, ' ').toLowerCase();
  }
}

// ── Sub-components ────────────────────────────────────────────────────────────

function HPBar({ value, max = 30, color }: { value: number; max?: number; color: string }) {
  return (
    <div className="h-2 rounded-full overflow-hidden w-full" style={{ backgroundColor: C.border }}>
      <motion.div
        className="h-full rounded-full"
        style={{ backgroundColor: color }}
        animate={{ width: `${Math.max(0, (value / max) * 100)}%` }}
        transition={{ duration: 0.5, ease: 'easeInOut' }}
      />
    </div>
  );
}

function CardPreview({ cardId, cardName }: { cardId?: string; cardName: string }) {
  const [hasArt, setHasArt] = useState(!!cardId);

  if (!cardId || !hasArt) {
    return (
      <div
        className="flex-shrink-0 rounded flex items-center justify-center text-xs font-display"
        style={{ width: 40, height: 56, backgroundColor: C.table, border: `1px solid ${C.border}`, color: C.dim }}
      >
        ?
      </div>
    );
  }

  return (
    <div className="flex-shrink-0 rounded overflow-hidden" style={{ width: 40, height: 56 }}>
      <Image
        src={`/cards/${cardId}.png`}
        alt={cardName}
        width={40}
        height={56}
        className="object-cover object-top w-full h-full"
        onError={() => setHasArt(false)}
        unoptimized
      />
    </div>
  );
}

function PlayerPanel({
  label,
  leader,
  snap,
  isActive,
  color,
  thinking,
}: {
  label: string;
  leader: string;
  snap: PlayerSnap;
  isActive: boolean;
  color: string;
  thinking: string;
}) {
  const hpColor = snap.hp > 15 ? '#22c55e' : snap.hp > 8 ? '#f59e0b' : '#ef4444';

  return (
    <div
      className="rounded-lg p-4 flex-1"
      style={{
        backgroundColor: C.panel,
        border: `1px solid ${C.border}`,
        borderLeft: isActive ? `3px solid ${color}` : `3px solid ${C.border}`,
      }}
    >
      <div className="flex items-center gap-2 mb-3">
        <div
          className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-display font-bold"
          style={{ backgroundColor: C.table, color }}
        >
          {label}
        </div>
        <div>
          <div className="text-xs font-display font-bold" style={{ color }}>
            {leader || label}
          </div>
          {isActive && (
            <div className="text-xs font-display" style={{ color: C.muted }}>{thinking}</div>
          )}
        </div>
      </div>

      <div className="space-y-2">
        <div>
          <div className="flex justify-between text-xs font-display mb-1" style={{ color: C.muted }}>
            <span>HP</span>
            <span style={{ color: hpColor }}>{snap.hp} / 30</span>
          </div>
          <HPBar value={snap.hp} color={hpColor} />
        </div>

        {snap.shield > 0 && (
          <div>
            <div className="flex justify-between text-xs font-display mb-1" style={{ color: C.muted }}>
              <span>Shield</span>
              <span style={{ color: '#0099cc' }}>{snap.shield}</span>
            </div>
            <HPBar value={snap.shield} max={30} color="#0099cc" />
          </div>
        )}

        <div className="flex items-center gap-1 flex-wrap mt-2">
          {Array.from({ length: snap.maxMana }).map((_, i) => (
            <div
              key={i}
              className="w-3 h-3 rounded-full border"
              style={{
                backgroundColor: i < snap.mana ? '#3b82f6' : 'transparent',
                borderColor: '#3b82f6',
              }}
            />
          ))}
        </div>

        {/* Hand size */}
        {snap.handSize > 0 && (
          <div className="flex items-center gap-1.5 mt-2">
            <span className="text-xs font-display" style={{ color: C.dim }}>Hand</span>
            <div className="flex gap-0.5">
              {Array.from({ length: Math.min(snap.handSize, 10) }).map((_, i) => (
                <div key={i} className="w-2.5 h-3.5 rounded-sm" style={{ backgroundColor: C.table, border: `1px solid ${C.border}` }} />
              ))}
              {snap.handSize > 10 && (
                <span className="text-[10px] font-display ml-1" style={{ color: C.dim }}>+{snap.handSize - 10}</span>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────

export default function ReplayPage({ params }: { params: Promise<{ gameId: string }> }) {
  const { gameId } = use(params);
  const { t, locale } = useI18n();

  const [battle, setBattle] = useState<BattleRow | null>(null);
  const [events, setEvents] = useState<EventRow[]>([]);
  const [snapshots, setSnapshots] = useState<GameSnap[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(800);
  const [loading, setLoading] = useState(true);
  const [cardNameToId, setCardNameToId] = useState<Map<string, string>>(new Map());

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const logRef = useRef<HTMLDivElement>(null);

  // Build name→id map from card catalog
  useEffect(() => {
    fetch('/api/cards')
      .then((r) => r.json())
      .then((cards: CardDefinition[]) => {
        const m = new Map<string, string>();
        for (const c of cards) m.set(c.name.toLowerCase(), c.id);
        setCardNameToId(m);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const demoData = ALL_DEMOS.find((d) => d.battle.game_id === gameId);
    if (demoData) {
      const evs = demoData.events as EventRow[];
      const snaps: GameSnap[] = [INITIAL_SNAP];
      for (const ev of evs) snaps.push(applyEvent(snaps[snaps.length - 1]!, ev, cardNameToId));
      setBattle(demoData.battle as BattleRow);
      setEvents(evs);
      setSnapshots(snaps);
      setLoading(false);
      return;
    }

    Promise.all([
      fetch(`${API}/battles/${gameId}`).then((r) => r.json()),
      fetch(`${API}/battles/${gameId}/events`).then((r) => r.json()),
    ])
      .then(([battleData, eventsData]: [BattleRow, EventRow[]]) => {
        setBattle(battleData);
        setEvents(eventsData);
        const snaps: GameSnap[] = [INITIAL_SNAP];
        for (const ev of eventsData) snaps.push(applyEvent(snaps[snaps.length - 1]!, ev, cardNameToId));
        setSnapshots(snaps);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [gameId, cardNameToId]); // eslint-disable-line react-hooks/exhaustive-deps

  const tick = useCallback(() => {
    setCurrentIdx((prev) => {
      if (prev >= snapshots.length - 1) { setPlaying(false); return prev; }
      return prev + 1;
    });
  }, [snapshots.length]);

  useEffect(() => {
    if (playing) intervalRef.current = setInterval(tick, speed);
    else if (intervalRef.current) clearInterval(intervalRef.current);
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [playing, speed, tick]);

  // Auto-scroll event log
  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [currentIdx]);

  const snap = snapshots[currentIdx] ?? INITIAL_SNAP;
  const currentEvent = events[currentIdx - 1] ?? null;
  const progress = snapshots.length > 1 ? currentIdx / (snapshots.length - 1) : 0;

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: C.bg }}>
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 1.5, ease: 'linear' }}
          className="w-10 h-10 rounded-full border-2"
          style={{ borderColor: C.text, borderTopColor: 'transparent' }}
        />
      </div>
    );
  }

  if (!battle) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: C.bg }}>
        <div className="text-center">
          <p className="font-display text-sm mb-4" style={{ color: C.muted }}>{t('replay.notFound')}</p>
          <Link href="/history" className="font-display text-xs underline" style={{ color: C.text }}>
            {t('replay.backHistory')}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: C.bg }}>
      {/* Header */}
      <header
        className="px-6 py-3 flex items-center justify-between"
        style={{ backgroundColor: C.panel, borderBottom: `1px solid ${C.border}` }}
      >
        <div className="flex items-center gap-4">
          <Link href="/history" className="font-display text-xs hover:opacity-70 transition-opacity" style={{ color: C.muted }}>
            {t('replay.history')}
          </Link>
          <span className="font-display font-bold text-sm tracking-widest" style={{ color: C.text }}>
            {t('replay.title')}
          </span>
          <span className="font-display text-xs" style={{ color: C.dim }}>
            {gameId.startsWith('demo')
              ? `${battle.p1_leader || 'P1'} vs ${battle.p2_leader || 'P2'}`
              : `${battle.p1_leader || 'P1'} vs ${battle.p2_leader || 'P2'}`}
          </span>
        </div>
        <div className="flex items-center gap-3">
          {battle.winner_address && (
            <div className="text-xs font-display" style={{ color: '#22c55e' }}>
              🏆 {`${battle.winner_address.slice(0, 6)}…${battle.winner_address.slice(-4)}`} {t('replay.won')}
            </div>
          )}
          <LocaleToggle />
        </div>
      </header>

      <div className="flex-1 max-w-4xl mx-auto w-full px-4 py-6 flex flex-col gap-4">

        {/* Player panels */}
        <div className="flex gap-4">
          <PlayerPanel
            label="P1"
            leader={battle.p1_leader}
            snap={snap.p1}
            isActive={snap.activePlayer === 'player1'}
            color="#0099cc"
            thinking={t('replay.thinking')}
          />
          <div className="flex flex-col items-center justify-center px-3 gap-2 flex-shrink-0">
            <div className="font-display font-bold text-lg" style={{ color: C.dim }}>vs</div>
            {snap.turn > 0 && (
              <div className="text-xs font-display" style={{ color: C.muted }}>Turn {snap.turn}</div>
            )}
          </div>
          <PlayerPanel
            label="P2"
            leader={battle.p2_leader}
            snap={snap.p2}
            isActive={snap.activePlayer === 'player2'}
            color="#cc0044"
            thinking={t('replay.thinking')}
          />
        </div>

        {/* Last card played — big visual */}
        <AnimatePresence mode="wait">
          {snap.lastCardPlayed ? (
            <motion.div
              key={`card-${currentIdx}`}
              initial={{ opacity: 0, y: 6, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="rounded-lg px-4 py-3 flex items-center gap-4"
              style={{
                backgroundColor: snap.lastCardPlayed.side === 'p1' ? '#e8f4fb' : '#fbe8ed',
                border: `1px solid ${snap.lastCardPlayed.side === 'p1' ? '#0099cc44' : '#cc004444'}`,
              }}
            >
              <CardPreview
                cardId={snap.lastCardPlayed.cardId}
                cardName={snap.lastCardPlayed.cardName}
              />
              <div>
                <div
                  className="text-xs font-display uppercase tracking-wide mb-0.5"
                  style={{ color: snap.lastCardPlayed.side === 'p1' ? '#0099cc' : '#cc0044' }}
                >
                  {snap.lastCardPlayed.side === 'p1' ? battle.p1_leader : battle.p2_leader}
                </div>
                <div className="text-sm font-display font-bold" style={{ color: C.text }}>
                  {snap.lastCardPlayed.cardName}
                </div>
                <div className="text-xs font-body" style={{ color: C.body }}>
                  {currentEvent ? formatEventLabel(currentEvent, locale, t) : snap.lastEvent}
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key={`event-${currentIdx}`}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="rounded-lg px-4 py-3 text-center text-sm font-display"
              style={{ backgroundColor: C.panel, border: `1px solid ${C.border}`, color: C.body }}
            >
              {currentEvent ? snap.lastEvent : t('replay.pressPlay')}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Timeline scrubber */}
        <div>
          <input
            type="range"
            min={0}
            max={Math.max(0, snapshots.length - 1)}
            value={currentIdx}
            onChange={(e) => { setPlaying(false); setCurrentIdx(Number(e.target.value)); }}
            className="w-full"
            style={{ accentColor: C.text }}
          />
          <div className="flex justify-between text-xs font-display mt-1" style={{ color: C.dim }}>
            <span>{t('replay.start')}</span>
            <span>{Math.round(progress * 100)}%</span>
            <span>{events.length} {t('replay.events')}</span>
          </div>
        </div>

        {/* Controls */}
        <div className="flex items-center gap-3 justify-center">
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => { setPlaying(false); setCurrentIdx(0); }}
            className="px-4 py-2 rounded font-display text-xs tracking-widest uppercase"
            style={{ border: `1px solid ${C.border}`, color: C.muted }}
          >
            {t('replay.reset')}
          </motion.button>

          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setPlaying((p) => !p)}
            className="px-8 py-2.5 rounded font-display font-bold text-sm tracking-widest uppercase"
            style={{ backgroundColor: C.text, color: C.bg }}
          >
            {playing ? t('replay.pause') : t('replay.play')}
          </motion.button>

          <div className="flex items-center gap-2">
            <span className="text-xs font-display" style={{ color: C.dim }}>{t('replay.speed')}</span>
            {[1200, 800, 400, 150].map((ms) => (
              <button
                key={ms}
                onClick={() => setSpeed(ms)}
                className="px-2 py-1 rounded text-xs font-display transition-all"
                style={{
                  backgroundColor: speed === ms ? C.text : 'transparent',
                  color: speed === ms ? C.bg : C.muted,
                  border: `1px solid ${speed === ms ? C.text : C.border}`,
                }}
              >
                {ms === 1200 ? '0.5×' : ms === 800 ? '1×' : ms === 400 ? '2×' : '4×'}
              </button>
            ))}
          </div>
        </div>

        {/* Event log with card thumbnails */}
        <div
          ref={logRef}
          className="rounded-lg p-4 flex-1 min-h-48 max-h-72 overflow-y-auto"
          style={{ backgroundColor: C.panel, border: `1px solid ${C.border}` }}
        >
          <p className="text-xs font-display uppercase tracking-widest mb-3" style={{ color: C.dim }}>
            {t('replay.eventLog')}
          </p>
          <div className="space-y-1.5">
            {events.slice(0, currentIdx).map((ev, i) => {
              const evSnap = snapshots[i + 1];
              const isCard = ev.event_type === 'CARD_PLAYED';
              const isDraw = ev.event_type === 'CARD_DRAWN';
              const cardData = (isCard || isDraw) ? JSON.parse(ev.event_data) as { cardName?: string } : null;
              const cardName = cardData?.cardName ?? '';
              const cardId = cardName ? cardNameToId.get(cardName.toLowerCase()) : undefined;

              const color =
                ev.event_type === 'DAMAGE_DEALT'  ? '#cc0044' :
                ev.event_type === 'HP_HEALED'     ? '#22c55e' :
                ev.event_type === 'CARD_PLAYED'   ? (ev.player_id === 'player1' ? '#0099cc' : '#cc0044') :
                ev.event_type === 'CARD_DRAWN'    ? (ev.player_id === 'player1' ? '#0066aa' : '#aa0033') :
                ev.event_type === 'SHIELD_GAINED' ? '#0077aa' :
                ev.event_type === 'TURN_STARTED'  ? C.dim :
                ev.event_type === 'GAME_OVER'     ? '#f59e0b' :
                C.muted;

              return (
                <div
                  key={ev.id}
                  className="flex items-center gap-2 py-0.5"
                  style={{ borderLeft: `2px solid ${color}44` }}
                >
                  {(isCard || isDraw) && cardId ? (
                    <div
                      className="flex-shrink-0 rounded overflow-hidden ml-1"
                      style={{ width: 24, height: 34, opacity: isDraw ? 0.65 : 1 }}
                    >
                      <Image
                        src={`/cards/${cardId}.png`}
                        alt={cardName}
                        width={24}
                        height={34}
                        className="object-cover object-top w-full h-full"
                        onError={() => {}}
                        unoptimized
                      />
                    </div>
                  ) : (
                    <div className="w-1 ml-1" />
                  )}
                  <span className="text-xs font-display pl-1" style={{ color }}>
                    {isDraw ? '↓ ' : ''}T{ev.turn} {formatEventLabel(ev, locale, t)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

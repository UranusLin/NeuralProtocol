'use client';

import { motion, AnimatePresence } from 'framer-motion';
import type { PlayerState } from '@neural-protocol/game-engine';

interface Props {
  player: PlayerState;
  isActive: boolean;
  side: 'left' | 'right';
}

const FACTION_COLORS: Record<string, string> = {
  CYPHER_LIVE: '#00f5ff',
  VOID_STREAMERS: '#ff0066',
  GENESIS_IDOLS: '#cc00ff',
};

function ResourceBar({
  value,
  max,
  color,
  label,
}: {
  value: number;
  max: number;
  color: string;
  label: string;
}) {
  const pct = max > 0 ? Math.max(0, Math.min(1, value / max)) : 0;
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs font-display">
        <span className="text-muted uppercase tracking-widest">{label}</span>
        <span style={{ color }}>
          {value} / {max}
        </span>
      </div>
      <div className="h-2 bg-border rounded-full overflow-hidden">
        <motion.div
          className="h-full rounded-full"
          style={{ backgroundColor: color }}
          animate={{ width: `${pct * 100}%` }}
          transition={{ duration: 0.4, ease: 'easeInOut' }}
        />
      </div>
    </div>
  );
}

function ManaOrb({ filled, color }: { filled: boolean; color: string }) {
  return (
    <motion.div
      animate={{ scale: filled ? 1 : 0.7, opacity: filled ? 1 : 0.25 }}
      transition={{ duration: 0.2 }}
      className="w-4 h-4 rounded-full border"
      style={{
        backgroundColor: filled ? color : 'transparent',
        borderColor: color,
        boxShadow: filled ? `0 0 6px ${color}` : 'none',
      }}
    />
  );
}

export default function PlayerStatus({ player, isActive, side }: Props) {
  const faction = player.leader.faction;
  const color = FACTION_COLORS[faction] ?? '#888';
  const hpPct = player.hp / player.maxHp;

  const hpColor =
    hpPct > 0.5 ? '#22c55e' : hpPct > 0.25 ? '#f59e0b' : '#ef4444';

  return (
    <motion.div
      animate={{
        boxShadow: isActive
          ? `0 0 24px ${color}44, 0 0 60px ${color}11`
          : 'none',
      }}
      transition={{ duration: 0.3 }}
      className={`p-5 w-full rounded-lg ${side === 'right' ? 'text-right' : ''}`}
      style={{ backgroundColor: '#181510', border: '1px solid #28221a' }}
    >
      {/* Header */}
      <div className={`flex items-center gap-3 mb-4 ${side === 'right' ? 'flex-row-reverse' : ''}`}>
        {/* Avatar placeholder */}
        <div
          className="w-10 h-10 rounded-full flex items-center justify-center text-lg font-bold border-2 flex-shrink-0"
          style={{ borderColor: color, backgroundColor: `${color}22` }}
        >
          {faction === 'CYPHER_LIVE' ? '🛡' : faction === 'VOID_STREAMERS' ? '⚔' : '🔮'}
        </div>
        <div className={side === 'right' ? 'text-right' : ''}>
          <div className="font-display font-bold text-sm" style={{ color }}>
            {player.leader.name}
          </div>
          <div className="text-xs text-muted">
            {player.id.slice(0, 8)}…
          </div>
        </div>
        {isActive && (
          <motion.div
            animate={{ opacity: [1, 0.4, 1] }}
            transition={{ repeat: Infinity, duration: 1 }}
            className="ml-auto text-xs font-display px-2 py-0.5 rounded"
            style={{ backgroundColor: `${color}22`, color, border: `1px solid ${color}44` }}
          >
            ACTIVE
          </motion.div>
        )}
      </div>

      {/* HP */}
      <ResourceBar value={player.hp} max={player.maxHp} color={hpColor} label="HP" />

      {/* Shield */}
      {player.shield > 0 && (
        <div className="mt-2">
          <ResourceBar value={player.shield} max={30} color="#00b8f0" label="Shield" />
        </div>
      )}

      {/* Mana orbs */}
      <div className="mt-3 space-y-1">
        <div className="text-xs text-muted font-display uppercase tracking-widest">
          Mana
        </div>
        <div className={`flex gap-1 flex-wrap ${side === 'right' ? 'justify-end' : ''}`}>
          {Array.from({ length: player.maxMana }).map((_, i) => (
            <ManaOrb key={i} filled={i < player.mana} color="#3b82f6" />
          ))}
        </div>
      </div>

      {/* Stats row */}
      <div className={`flex gap-4 mt-3 text-xs font-display text-muted ${side === 'right' ? 'justify-end' : ''}`}>
        <span>
          <span className="text-white">{player.hand.length}</span> cards
        </span>
        <span>
          <span className="text-white">{player.deck.length}</span> deck
        </span>
        <span>
          <span className="text-white">{player.equippedItems.length}</span> items
        </span>
        {player.fatigueCounter > 0 && (
          <span className="text-red-400">
            fatigue <span className="font-bold">{player.fatigueCounter}</span>
          </span>
        )}
      </div>

      {/* Status effects */}
      <AnimatePresence>
        {player.statusEffects.length > 0 && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className={`flex flex-wrap gap-1 mt-2 ${side === 'right' ? 'justify-end' : ''}`}
          >
            {player.statusEffects.map((s) => (
              <span
                key={s.id}
                className="text-xs px-2 py-0.5 rounded border border-border text-muted"
              >
                {s.type}
                {s.remainingTurns > 0 ? ` (${s.remainingTurns})` : ''}
              </span>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Equipped items */}
      <AnimatePresence>
        {player.equippedItems.length > 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className={`flex flex-wrap gap-1 mt-2 ${side === 'right' ? 'justify-end' : ''}`}
          >
            {player.equippedItems.map((item) => (
              <span
                key={item.instanceId}
                className="text-xs px-2 py-0.5 rounded"
                style={{
                  backgroundColor: `${color}22`,
                  border: `1px solid ${color}44`,
                  color,
                }}
              >
                {item.definition.name}
              </span>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

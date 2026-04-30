'use client';

import { motion, AnimatePresence } from 'framer-motion';
import type { GameEvent } from '@neural-protocol/game-engine';

interface DecisionEntry {
  turn: number;
  reasoning: string;
  action: string;
}

interface Props {
  events: GameEvent[];
  decisions: DecisionEntry[];
}

const EVENT_COLORS: Record<string, string> = {
  CARD_PLAYED: '#00f5ff',
  DAMAGE_DEALT: '#ff4466',
  SHIELD_GAINED: '#00b8f0',
  HP_HEALED: '#22c55e',
  MANA_CHANGED: '#3b82f6',
  CARD_DRAWN: '#888',
  CARD_DISCARDED: '#666',
  ITEM_EQUIPPED: '#cc00ff',
  FATIGUE_DAMAGE: '#ff9900',
  TURN_STARTED: '#888',
  TURN_ENDED: '#666',
  GAME_OVER: '#f59e0b',
};

function formatEvent(event: GameEvent): string {
  const d = event.data;
  const p = event.playerId ? `[${event.playerId === 'player1' ? 'P1' : 'P2'}]` : '';

  switch (event.type) {
    case 'CARD_PLAYED':
      return `${p} played ${String(d['cardName'])} (${String(d['manaCost'])} mana)`;
    case 'DAMAGE_DEALT':
      return `${p} took ${String(d['dealt'])} dmg (${String(d['absorbed'])} blocked)`;
    case 'SHIELD_GAINED':
      return `${p} ${Number(d['delta']) < 0 ? 'lost' : 'gained'} ${Math.abs(Number(d['delta']))} shield`;
    case 'HP_HEALED':
      return `${p} healed ${String(d['delta'])} HP`;
    case 'CARD_DRAWN':
      return `${p} drew ${String(d['source'] ?? 'a card')}`;
    case 'ITEM_EQUIPPED':
      return `${p} equipped ${String(d['cardId'])}`;
    case 'FATIGUE_DAMAGE':
      return `${p} fatigue: ${String(d['damage'])} dmg`;
    case 'TURN_STARTED':
      return `── Turn ${String(d['turn'])} · ${String(event.playerId)} · ${String(d['mana'])}/${String(d['maxMana'])} mana ──`;
    case 'GAME_OVER':
      return `🏆 GAME OVER · Winner: ${String(d['winner'])}`;
    default:
      return event.type;
  }
}

export default function BattleLog({ events, decisions }: Props) {
  return (
    <div className="p-4 h-full flex flex-col rounded-lg" style={{ backgroundColor: '#181510', border: '1px solid #28221a' }}>
      <div className="text-xs font-display tracking-widest text-muted uppercase mb-3">
        Battle Log
      </div>

      {/* Events */}
      <div className="flex-1 overflow-y-auto space-y-1 min-h-0 pr-1">
        <AnimatePresence initial={false}>
          {events.map((event, i) => {
            const color = EVENT_COLORS[event.type] ?? '#666';
            return (
              <motion.div
                key={`${event.type}-${event.timestamp}-${i}`}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.2 }}
                className="text-xs font-display py-0.5 px-2 rounded"
                style={{ color, borderLeft: `2px solid ${color}44` }}
              >
                {formatEvent(event)}
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {/* AI Reasoning */}
      {decisions.length > 0 && (
        <div className="mt-3 border-t border-border pt-3">
          <div className="text-xs font-display tracking-widest text-muted uppercase mb-2">
            0G Reasoning
          </div>
          <div className="space-y-1 max-h-28 overflow-y-auto">
            {decisions.map((d, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-xs text-gray-400 font-display leading-snug"
              >
                <span className="text-cypher-400">T{d.turn}:</span>{' '}
                <span className="text-void-400 mr-1">[{d.action}]</span>
                {d.reasoning}
              </motion.div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

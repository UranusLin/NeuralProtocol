'use client';

import { motion, AnimatePresence } from 'framer-motion';
import type { GameState } from '@neural-protocol/game-engine';
import PlayerStatus from './PlayerStatus';
import CardComponent from './CardComponent';

interface Props {
  gameState: GameState;
}

export default function BattleArena({ gameState }: Props) {
  const p1 = gameState.players.player1;
  const p2 = gameState.players.player2;
  const isP1Active = gameState.activePlayer === 'player1';

  return (
    <div className="w-full space-y-4">
      {/* Turn indicator */}
      <div className="text-center">
        <span className="text-xs font-display tracking-widest text-muted uppercase">
          Turn {gameState.turn} ·{' '}
          <span
            className={isP1Active ? 'text-cypher-400' : 'text-void-400'}
          >
            {gameState.activePlayer} thinking…
          </span>
        </span>
      </div>

      {/* Player 2 (opponent — top) */}
      <PlayerStatus player={p2} isActive={!isP1Active} side="right" />

      {/* P2 hand (face down — opponent) */}
      <div className="flex justify-end gap-1.5 px-2">
        {p2.hand.map((c) => (
          <CardComponent key={c.instanceId} card={c} size="sm" faceDown />
        ))}
      </div>

      {/* Battlefield divider */}
      <div className="relative flex items-center gap-4 my-2">
        <div className="flex-1 h-px bg-border" />
        <motion.div
          className="text-xs font-display text-muted px-3 py-1 rounded border border-border"
          animate={{ opacity: [0.5, 1, 0.5] }}
          transition={{ repeat: Infinity, duration: 2 }}
        >
          ⚡ ARENA ⚡
        </motion.div>
        <div className="flex-1 h-px bg-border" />
      </div>

      {/* P1 hand (face up — our agent) */}
      <div className="flex gap-1.5 px-2 flex-wrap">
        <AnimatePresence>
          {p1.hand.map((c, i) => (
            <motion.div
              key={c.instanceId}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20, scale: 0.8 }}
              transition={{ delay: i * 0.05 }}
            >
              <CardComponent card={c} size="md" />
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Player 1 (our agent — bottom) */}
      <PlayerStatus player={p1} isActive={isP1Active} side="left" />

      {/* Game Over overlay */}
      <AnimatePresence>
        {gameState.phase === 'GAME_OVER' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 flex items-center justify-center z-50 bg-black/80"
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              className="p-10 text-center max-w-md rounded-lg"
              style={{ backgroundColor: '#181510', border: '1px solid #28221a' }}
            >
              <div className="text-5xl mb-4">
                {gameState.winner === 'player1' ? '🏆' : '💀'}
              </div>
              <h2 className="text-2xl font-display font-bold mb-2">
                {gameState.winner === 'player1' ? (
                  <span className="text-neon-cyan">Victory</span>
                ) : (
                  <span className="text-neon-red">Defeat</span>
                )}
              </h2>
              <p className="text-muted text-sm font-display">
                {gameState.winner} wins after {gameState.turn} turns
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

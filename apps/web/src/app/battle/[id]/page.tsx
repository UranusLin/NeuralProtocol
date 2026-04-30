'use client';

import Link from 'next/link';
import { useBattle } from '@/hooks/useBattle';
import BattleArena from '@/components/BattleArena';
import BattleLog from '@/components/BattleLog';
import { motion } from 'framer-motion';

const WS_URL = process.env['NEXT_PUBLIC_AGENT_WS_URL'] ?? 'ws://localhost:9765';

const PANEL_BORDER = '#28221a';
const MUTED = '#7a7060';

const STATUS_COLORS: Record<string, string> = {
  DISCONNECTED: '#ef4444',
  CONNECTING:   '#f59e0b',
  CONNECTED:    '#22c55e',
  ERROR:        '#ef4444',
};

export default function BattlePage() {
  const battle = useBattle(WS_URL);

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: '#0f0d09' }}>
      {/* Header */}
      <header
        className="px-6 py-3 flex items-center justify-between"
        style={{ borderBottom: `1px solid ${PANEL_BORDER}` }}
      >
        <div className="flex items-center gap-4">
          <Link
            href="/"
            className="font-display text-xs hover:text-white transition-colors"
            style={{ color: MUTED }}
          >
            ← Home
          </Link>
          <div className="font-display font-bold text-sm tracking-widest" style={{ color: '#00b8f0' }}>
            NEURAL PROTOCOL
          </div>
        </div>

        <div className="flex items-center gap-5">
          {/* Connection status */}
          <div className="flex items-center gap-2 text-xs font-display">
            <div
              className="w-1.5 h-1.5 rounded-full"
              style={{ backgroundColor: STATUS_COLORS[battle.connectionState] ?? '#888' }}
            />
            <span style={{ color: MUTED }}>{battle.connectionState}</span>
          </div>

          {/* Agent info */}
          {battle.agentStatus && (
            <div className="text-xs font-display" style={{ color: MUTED }}>
              <span style={{ color: '#00b8f0' }}>{battle.agentStatus.nodeId.slice(0, 12)}</span>
              {' · '}
              <span>{battle.agentStatus.phase}</span>
              {battle.agentStatus.currentTurn && (
                <span style={{ color: '#ff0066' }}> · T{battle.agentStatus.currentTurn}</span>
              )}
            </div>
          )}

          {/* Tech indicators — no animation */}
          <div className="hidden md:flex gap-3">
            {[
              { label: '0G', color: '#00b8f0' },
              { label: 'AXL', color: '#00cc88' },
              { label: 'KeeperHub', color: '#f59e0b' },
            ].map((t) => (
              <span key={t.label} className="text-xs font-display" style={{ color: `${t.color}88` }}>
                {t.label}
              </span>
            ))}
          </div>
        </div>
      </header>

      {/* Main content */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-4 p-4 min-h-0">
        <div className="min-h-0 overflow-y-auto pr-1">
          {battle.gameState ? (
            <BattleArena gameState={battle.gameState} />
          ) : (
            <WaitingState
              connectionState={battle.connectionState}
              error={battle.error}
              agentStatus={battle.agentStatus}
            />
          )}
        </div>
        <div className="h-full min-h-64 lg:min-h-0">
          <BattleLog events={battle.recentEvents} decisions={battle.decisionLog} />
        </div>
      </div>

      {/* Settlement banner */}
      {battle.settlementTxHash && (
        <motion.div
          initial={{ y: 32, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="px-6 py-3 flex items-center gap-3"
          style={{ borderTop: `1px solid ${PANEL_BORDER}` }}
        >
          <span style={{ color: '#f59e0b' }}>⛓</span>
          <span className="text-xs font-display" style={{ color: '#f59e0b' }}>KeeperHub settlement confirmed</span>
          <span className="text-xs font-display" style={{ color: MUTED }}>
            tx: {battle.settlementTxHash.slice(0, 20)}…
          </span>
        </motion.div>
      )}
    </div>
  );
}

function WaitingState({
  connectionState,
  error,
  agentStatus,
}: {
  connectionState: string;
  error: string | null;
  agentStatus: { phase: string; nodeId: string } | null;
}) {
  return (
    <div className="h-full flex flex-col items-center justify-center gap-6 py-20">
      {error ? (
        <>
          <div className="text-red-400 text-sm font-display">{error}</div>
          <p className="font-display text-xs" style={{ color: MUTED }}>
            Start the agent node: <code style={{ color: '#00b8f0' }}>npx tsx src/index.ts</code>
          </p>
        </>
      ) : (
        <>
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ repeat: Infinity, duration: 2, ease: 'linear' }}
            className="w-10 h-10 rounded-full border-2"
            style={{ borderColor: '#00b8f0', borderTopColor: 'transparent' }}
          />
          <div className="text-center space-y-1">
            <div className="text-sm font-display" style={{ color: '#00b8f0' }}>
              {connectionState === 'CONNECTING' ? 'Connecting to agent...' : 'Waiting for battle...'}
            </div>
            {agentStatus && (
              <div className="text-xs font-display" style={{ color: MUTED }}>
                Phase: {agentStatus.phase} · Node: {agentStatus.nodeId.slice(0, 16)}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

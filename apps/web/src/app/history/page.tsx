'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { useWallet } from '@/hooks/useWallet';
import WalletButton from '@/components/WalletButton';
import { useI18n, LocaleToggle } from '@/lib/i18n';
import { ALL_DEMOS } from '@/data/demo-battle';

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

const DEMO_COLORS = ['#0099cc', '#cc0044', '#8800cc'];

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
  settle_tx_hash: string | null;
  started_at: number;
  ended_at: number | null;
}

function timeAgo(ts: number): string {
  const diff = Math.floor((Date.now() / 1000) - ts);
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

function shortAddr(addr: string) {
  return `${addr.slice(0, 6)}…${addr.slice(-4)}`;
}

function BattleCard({
  battle,
  myAddress,
  index,
}: {
  battle: BattleRow;
  myAddress: string | null;
  index: number;
}) {
  const isMyBattle = myAddress &&
    (battle.p1_address === myAddress || battle.p2_address === myAddress);
  const iWon = myAddress && battle.winner_address === myAddress;
  const pending = !battle.ended_at;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.04 }}
      className="rounded-lg overflow-hidden"
      style={{
        backgroundColor: C.panel,
        border: `1px solid ${C.border}`,
        borderLeft: isMyBattle
          ? `3px solid ${iWon ? '#22c55e' : '#ef4444'}`
          : `3px solid ${C.border}`,
      }}
    >
      <div className="p-4 flex items-center gap-4">
        <div
          className="w-14 h-14 rounded-lg flex items-center justify-center text-xl flex-shrink-0"
          style={{ backgroundColor: C.table }}
        >
          {pending ? '⏳' : battle.winner_address ? '🏆' : '—'}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-display font-bold" style={{ color: C.text }}>
              {battle.p1_leader || shortAddr(battle.p1_address)}
            </span>
            <span className="text-xs font-display" style={{ color: C.dim }}>vs</span>
            <span className="text-xs font-display font-bold" style={{ color: C.text }}>
              {battle.p2_leader || shortAddr(battle.p2_address)}
            </span>
          </div>
          <div className="flex items-center gap-3 text-xs font-display" style={{ color: C.muted }}>
            {!pending && (
              <>
                <span>{battle.total_turns} turns</span>
                <span>·</span>
                <span>HP {battle.p1_final_hp} / {battle.p2_final_hp}</span>
              </>
            )}
            {pending && <span>In progress…</span>}
          </div>
          <div className="mt-1 text-xs font-display" style={{ color: C.dim }}>
            {timeAgo(battle.started_at)}
            {battle.settle_tx_hash && (
              <span className="ml-2" style={{ color: '#cc7700' }}>⛓ settled</span>
            )}
          </div>
        </div>

        <div className="flex flex-col items-end gap-2 flex-shrink-0">
          {!pending && battle.winner_address && (
            <div className="text-xs font-display" style={{ color: '#22c55e' }}>
              {shortAddr(battle.winner_address)} won
            </div>
          )}
          {!pending && (
            <Link href={`/replay/${battle.game_id}`}>
              <motion.button
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.96 }}
                className="px-3 py-1 rounded text-xs font-display font-bold tracking-widest uppercase"
                style={{ backgroundColor: C.text, color: C.bg }}
              >
                Replay ▶
              </motion.button>
            </Link>
          )}
        </div>
      </div>
    </motion.div>
  );
}

export default function HistoryPage() {
  const { address } = useWallet();
  const { t } = useI18n();
  const [tab, setTab] = useState<'recent' | 'mine'>('recent');
  const [battles, setBattles] = useState<BattleRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const url =
      tab === 'mine' && address
        ? `${API}/battles/player/${address}`
        : `${API}/battles/recent`;

    fetch(url)
      .then((r) => r.json())
      .then((data: BattleRow[]) => setBattles(data))
      .catch(() => setBattles([]))
      .finally(() => setLoading(false));
  }, [tab, address]);

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: C.bg }}>
      {/* Header */}
      <header
        className="px-6 py-3 flex items-center justify-between"
        style={{ backgroundColor: C.panel, borderBottom: `1px solid ${C.border}` }}
      >
        <div className="flex items-center gap-4">
          <Link href="/" className="font-display text-xs hover:opacity-70 transition-opacity" style={{ color: C.muted }}>
            ← Home
          </Link>
          <span className="font-display font-bold text-sm tracking-widest" style={{ color: C.text }}>
            {t('nav.history').toUpperCase()}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <LocaleToggle />
          <WalletButton />
        </div>
      </header>

      <div className="flex-1 max-w-3xl mx-auto w-full px-4 py-8">

        {/* Demo battles — always visible */}
        <div className="mb-8">
          <p className="text-xs font-display uppercase tracking-[0.3em] mb-4" style={{ color: C.dim }}>
            {t('nav.watchDemo')}
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {ALL_DEMOS.map((d, i) => (
              <motion.div
                key={d.battle.game_id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.06 }}
                whileHover={{ y: -2 }}
                className="rounded-lg p-4 relative overflow-hidden"
                style={{
                  backgroundColor: C.panel,
                  border: `1px solid ${C.border}`,
                  borderLeft: `3px solid ${DEMO_COLORS[i]}`,
                }}
              >
                <div className="text-[10px] font-display uppercase tracking-widest mb-1" style={{ color: DEMO_COLORS[i] }}>
                  Demo {i + 1}
                </div>
                <div className="text-xs font-display font-bold mb-0.5" style={{ color: C.text }}>
                  {d.battle.p1_leader} vs {d.battle.p2_leader}
                </div>
                <div className="text-[11px] font-display mb-3" style={{ color: C.muted }}>
                  {d.battle.total_turns} turns · {
                    d.battle.winner_address === d.battle.p1_address
                      ? `${d.battle.p1_leader} wins`
                      : `${d.battle.p2_leader} wins`
                  }
                </div>
                <Link href={`/replay/${d.battle.game_id}`}>
                  <motion.button
                    whileHover={{ scale: 1.04 }}
                    whileTap={{ scale: 0.96 }}
                    className="px-3 py-1 rounded text-xs font-display font-bold tracking-widest uppercase w-full text-center"
                    style={{ backgroundColor: C.text, color: C.bg }}
                  >
                    ▶ {t('replay.play')}
                  </motion.button>
                </Link>
              </motion.div>
            ))}
          </div>
        </div>

        <div className="mb-6" style={{ height: 1, backgroundColor: C.border }} />

        {/* Live battle tabs */}
        <div className="flex gap-2 mb-6">
          {(['recent', 'mine'] as const).map((tabKey) => (
            <button
              key={tabKey}
              onClick={() => setTab(tabKey)}
              disabled={tabKey === 'mine' && !address}
              className="px-4 py-1.5 rounded text-xs font-display font-bold tracking-widest uppercase transition-all"
              style={{
                backgroundColor: tab === tabKey ? C.text : 'transparent',
                color: tab === tabKey ? C.bg : tabKey === 'mine' && !address ? C.dim : C.muted,
                border: `1px solid ${tab === tabKey ? C.text : C.border}`,
                cursor: tabKey === 'mine' && !address ? 'not-allowed' : 'pointer',
              }}
            >
              {tabKey === 'recent' ? 'Global' : 'My Battles'}
            </button>
          ))}
          {tab === 'mine' && !address && (
            <span className="text-xs font-display self-center" style={{ color: C.dim }}>
              Connect wallet to see your battles
            </span>
          )}
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ repeat: Infinity, duration: 1.5, ease: 'linear' }}
              className="w-8 h-8 rounded-full border-2"
              style={{ borderColor: C.text, borderTopColor: 'transparent' }}
            />
          </div>
        ) : battles.length === 0 ? (
          <div className="text-center py-16">
            <div className="text-3xl mb-4">⚔</div>
            <p className="font-display text-sm" style={{ color: C.muted }}>
              {tab === 'mine' ? 'No battles found for this wallet.' : 'No battles recorded yet.'}
            </p>
            <p className="font-body text-xs mt-2" style={{ color: C.dim }}>
              Start the agent nodes to play a game.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {battles.map((b, i) => (
              <BattleCard key={b.game_id} battle={b} myAddress={address} index={i} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

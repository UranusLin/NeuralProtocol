'use client';

import Link from 'next/link';
import Image from 'next/image';
import { motion } from 'framer-motion';
import WalletButton from '@/components/WalletButton';
import { FACTION_LORE } from '@/data/lore';
import { useI18n, LocaleToggle } from '@/lib/i18n';

// ── Warm cream palette ────────────────────────────────────────────────────────
const C = {
  bg:        '#f0ebe0',
  panel:     '#faf7f0',
  border:    '#ddd5c8',
  text:      '#1e1a14',
  body:      '#6b5f50',
  muted:     '#9a8f80',
  dim:       '#b5a898',
};

const FACTION_BG_IMAGE: Record<string, string> = {
  CYPHER_LIVE:    '/cards/cypher_leader_b.png',
  VOID_STREAMERS: '/cards/void_leader.png',
  GENESIS_IDOLS:  '/cards/genesis_leader.png',
};

const FACTION_ICON_IMAGE: Record<string, string> = {
  CYPHER_LIVE:    '/icons/faction-cypher.png',
  VOID_STREAMERS: '/icons/faction-void.png',
  GENESIS_IDOLS:  '/icons/faction-genesis.png',
};

const FACTIONS = [
  {
    id: 'CYPHER_LIVE',
    name: 'Cypher-Live',
    kanji: '密碼女團',
    color: '#0099cc',
    colorBright: '#00f5ff',
    tagline: 'Masters of defense. Shield your way to victory.',
    icon: '🛡',
    stats: { offense: 3, defense: 9, speed: 5, control: 8 },
    leaders: [
      { name: 'Aegis', kanji: '絕對護盾', ability: 'No damage taken → gain 2 Shield each turn end' },
      { name: 'Cipher-Ghost', kanji: '密碼幽靈', ability: 'Have Shield → gain +1 mana each turn start' },
      { name: 'Iron-Bastion', kanji: '鐵壁要塞', ability: 'Permanent +3 flat armor on all damage' },
    ],
  },
  {
    id: 'VOID_STREAMERS',
    name: 'Void-Streamers',
    kanji: '虛空實況主',
    color: '#cc0044',
    colorBright: '#ff0066',
    tagline: 'Chaos incarnate. Pay in blood for raw power.',
    icon: '⚔',
    stats: { offense: 9, defense: 3, speed: 9, control: 4 },
    leaders: [
      { name: 'Null.exe', kanji: '虛空破滅', ability: 'Opponent HP ≤15 → next damage card deals ×2' },
      { name: 'Glitch-Vox', kanji: '故障之聲', ability: 'First attack each turn deals +3 bonus damage' },
      { name: 'Entropy-Wraith', kanji: '熵靈', ability: 'No damage taken → deal 2 to opponent at turn end' },
    ],
  },
  {
    id: 'GENESIS_IDOLS',
    name: 'Genesis-Idols',
    kanji: '創世偶像',
    color: '#8800cc',
    colorBright: '#cc00ff',
    tagline: 'Architects of possibility. Build mana, end worlds.',
    icon: '🔮',
    stats: { offense: 7, defense: 5, speed: 4, control: 9 },
    leaders: [
      { name: 'Lumina', kanji: '光之使者', ability: 'Heal 1 HP each turn end. Item bonus: +mana & +heal' },
      { name: 'Nova-Aria', kanji: '新星詠者', ability: 'Draw 1 extra card at the start of every turn' },
      { name: 'Prism-Echo', kanji: '稜光迴響', ability: 'Heal 2 HP at the end of every turn' },
    ],
  },
];

const HOW_IT_WORKS = [
  { bg: '/cards/cypher_leader_b.png', stepKey: 'howItWorks.step1.title', descKey: 'howItWorks.step1.desc', num: '01', color: '#0099cc' },
  { bg: '/cards/void_leader.png',     stepKey: 'howItWorks.step2.title', descKey: 'howItWorks.step2.desc', num: '02', color: '#cc0044' },
  { bg: '/cards/genesis_leader.png',  stepKey: 'howItWorks.step3.title', descKey: 'howItWorks.step3.desc', num: '03', color: '#8800cc' },
];

function StatBar({ value, color }: { value: number; color: string }) {
  return (
    <div className="h-1 rounded-full overflow-hidden w-full" style={{ backgroundColor: C.border }}>
      <motion.div
        className="h-full rounded-full"
        style={{ backgroundColor: color }}
        initial={{ width: 0 }}
        animate={{ width: `${value * 10}%` }}
        transition={{ duration: 0.7, ease: 'easeOut' }}
      />
    </div>
  );
}

export default function HomePage() {
  const { t } = useI18n();

  return (
    <main className="min-h-screen flex flex-col" style={{ backgroundColor: C.bg }}>

      {/* ── Top nav ───────────────────────────────────────────────────────── */}
      <nav
        className="px-8 py-4 flex items-center justify-between"
        style={{ borderBottom: `1px solid ${C.border}` }}
      >
        <div className="flex items-center gap-2">
          <Image src="/icons/game-logo.png" alt="Neural Protocol" width={32} height={32} className="rounded" unoptimized />
          <span className="font-display font-bold text-sm tracking-widest" style={{ color: C.text }}>
            NEURAL PROTOCOL
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/how-to-play">
            <button
              className="px-4 py-2 rounded font-display text-xs tracking-widest uppercase hover:opacity-70 transition-opacity"
              style={{ color: C.muted }}
            >
              {t('nav.howToPlay')}
            </button>
          </Link>
          <Link href="/lore">
            <button
              className="px-4 py-2 rounded font-display text-xs tracking-widest uppercase hover:opacity-70 transition-opacity"
              style={{ color: C.muted }}
            >
              {t('nav.lore')}
            </button>
          </Link>
          <Link href="/history">
            <button
              className="px-4 py-2 rounded font-display text-xs tracking-widest uppercase hover:opacity-70 transition-opacity"
              style={{ color: C.muted }}
            >
              {t('nav.history')}
            </button>
          </Link>
          <LocaleToggle />
          <Link href="/build">
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              className="px-5 py-2 rounded font-display font-bold text-xs tracking-widest uppercase"
              style={{ backgroundColor: C.text, color: C.bg }}
            >
              {t('nav.buildDeck')}
            </motion.button>
          </Link>
          <WalletButton />
        </div>
      </nav>

      {/* ── Hero ──────────────────────────────────────────────────────────── */}
      <section className="flex flex-col items-center justify-center px-4 py-24 text-center">
        <motion.div
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <p
            className="text-xs tracking-[0.5em] font-display uppercase mb-6"
            style={{ color: C.muted }}
          >
            {t('hero.subtitle')}
          </p>

          <h1 className="text-6xl md:text-8xl font-bold font-display mb-3 leading-none tracking-tight">
            <span style={{ color: '#0099cc' }}>Neural</span>
            <span style={{ color: C.text }}> Protocol</span>
          </h1>

          <p
            className="text-sm font-display tracking-[0.3em] mb-8"
            style={{ color: C.muted }}
          >
            神経プロトコル
          </p>

          <p
            className="max-w-lg mx-auto text-base leading-relaxed mb-10 font-body"
            style={{ color: C.body }}
          >
            {t('hero.desc')}{' '}
            <span style={{ color: C.text, fontWeight: 600 }}>{t('hero.desc.bold')}</span>{' '}
            {t('hero.desc.rest')}
          </p>

          {/* Tech labels */}
          <div className="flex flex-wrap gap-3 justify-center mb-12">
            {[
              { label: '0G Labs', sub: 'Decentralized inference', color: '#0099cc' },
              { label: 'Gensyn AXL', sub: 'P2P agent comms', color: '#00994d' },
              { label: 'KeeperHub', sub: 'On-chain settlement', color: '#cc7700' },
            ].map((t) => (
              <div
                key={t.label}
                className="flex items-center gap-2 px-4 py-1.5 text-xs font-display rounded"
                style={{
                  backgroundColor: C.panel,
                  border: `1px solid ${C.border}`,
                  color: t.color,
                }}
              >
                <span className="font-bold">{t.label}</span>
                <span style={{ color: C.muted }}>{t.sub}</span>
              </div>
            ))}
          </div>

          {/* CTA */}
          <div className="flex gap-3 justify-center">
            <Link href="/build">
              <motion.button
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                className="px-8 py-3 rounded font-display font-bold text-xs tracking-widest uppercase"
                style={{ backgroundColor: C.text, color: C.bg }}
              >
                {t('hero.cta.build')}
              </motion.button>
            </Link>
            <Link href="/replay/demo">
              <motion.button
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                className="px-8 py-3 rounded font-display font-bold text-xs tracking-widest uppercase"
                style={{ border: `1px solid ${C.border}`, color: C.body }}
              >
                {t('hero.cta.demo')}
              </motion.button>
            </Link>
          </div>
        </motion.div>
      </section>

      {/* ── Divider ───────────────────────────────────────────────────────── */}
      <div className="mx-8" style={{ height: 1, backgroundColor: C.border }} />

      {/* ── How It Works ──────────────────────────────────────────────────── */}
      <section className="px-4 py-16 max-w-6xl mx-auto w-full">
        <motion.p
          className="text-center text-xs tracking-[0.4em] font-display uppercase mb-12"
          style={{ color: C.muted }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.1 }}
        >
          {t('howItWorks.title')}
        </motion.p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
          {HOW_IT_WORKS.map((step, i) => (
            <motion.div
              key={step.num}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 + i * 0.07 }}
              className="rounded-lg overflow-hidden relative"
              style={{ backgroundColor: C.panel, border: `1px solid ${C.border}`, borderTop: `3px solid ${step.color}` }}
            >
              {/* Card art blurred background */}
              <div className="absolute inset-0 pointer-events-none">
                <Image
                  src={step.bg}
                  alt=""
                  fill
                  className="object-cover object-top"
                  style={{ opacity: 0.1, filter: 'saturate(0.4) blur(2px)' }}
                  onError={() => {}}
                  unoptimized
                />
                <div
                  className="absolute inset-0"
                  style={{ background: `linear-gradient(to bottom, ${C.panel}bb 0%, ${C.panel} 50%)` }}
                />
              </div>

              <div className="relative z-10 p-6">
                <div
                  className="font-display font-bold text-4xl leading-none mb-4"
                  style={{ color: step.color, opacity: 0.3 }}
                >
                  {step.num}
                </div>
                <h3 className="font-display font-bold text-sm mb-2" style={{ color: C.text }}>
                  {t(step.stepKey)}
                </h3>
                <p className="font-body text-sm leading-relaxed" style={{ color: C.body }}>
                  {t(step.descKey)}
                </p>
              </div>
            </motion.div>
          ))}
        </div>

        <motion.div
          className="text-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
        >
          <Link href="/how-to-play">
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              className="px-6 py-2.5 rounded font-display font-bold text-xs tracking-widest uppercase"
              style={{ border: `1px solid ${C.text}`, color: C.text }}
            >
              {t('howItWorks.cta')}
            </motion.button>
          </Link>
        </motion.div>
      </section>

      <div className="mx-8" style={{ height: 1, backgroundColor: C.border }} />

      {/* ── Factions ──────────────────────────────────────────────────────── */}
      <section className="px-4 py-16 max-w-6xl mx-auto w-full">
        <motion.p
          className="text-center text-xs tracking-[0.4em] font-display uppercase mb-12"
          style={{ color: C.muted }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
        >
          {t('factions.title')}
        </motion.p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
          {FACTIONS.map((faction, i) => (
            <motion.div
              key={faction.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 + i * 0.08 }}
              whileHover={{ y: -3 }}
              className="rounded-lg overflow-hidden relative"
              style={{
                backgroundColor: C.panel,
                border: `1px solid ${C.border}`,
                borderLeft: `3px solid ${faction.color}`,
              }}
            >
              {/* Faded faction character background */}
              <div className="absolute inset-0 pointer-events-none">
                <Image
                  src={FACTION_BG_IMAGE[faction.id] ?? ''}
                  alt=""
                  fill
                  className="object-cover object-top"
                  style={{ opacity: 0.38, filter: 'saturate(0.7)' }}
                  onError={() => {}}
                  unoptimized
                />
                <div
                  className="absolute inset-0"
                  style={{ background: `linear-gradient(to bottom, ${C.panel}11 0%, ${C.panel}55 50%, ${C.panel}cc 70%, ${C.panel} 85%)` }}
                />
              </div>

              {/* Content — flex column so Leaders aligns at bottom across all cards */}
              <div className="p-6 flex flex-col h-full relative z-10">
                {/* Header */}
                <div className="flex items-center gap-3 mb-4">
                  <Image
                    src={FACTION_ICON_IMAGE[faction.id] ?? ''}
                    alt={faction.name}
                    width={40}
                    height={40}
                    className="rounded-lg flex-shrink-0"
                    unoptimized
                  />
                  <div>
                    <h3 className="font-display font-bold text-base" style={{ color: faction.color }}>
                      {faction.name}
                    </h3>
                    <p className="text-xs font-display" style={{ color: C.muted }}>
                      {faction.kanji}
                    </p>
                  </div>
                </div>

                <p className="text-sm font-body leading-relaxed mb-5" style={{ color: C.body, minHeight: '2.5rem' }}>
                  {faction.tagline}
                </p>

                {/* Stats */}
                <div className="space-y-2.5 mb-6">
                  {Object.entries(faction.stats).map(([key, val]) => (
                    <div key={key} className="flex items-center gap-3">
                      <span className="text-xs font-display capitalize w-16" style={{ color: C.dim }}>
                        {key}
                      </span>
                      <StatBar value={val} color={faction.color} />
                      <span className="text-xs font-display w-4 text-right" style={{ color: faction.color }}>
                        {val}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Lore teaser — flex-1 so Leaders section aligns at same height */}
                <div
                  className="rounded px-3 py-3 mb-4 flex-1"
                  style={{ backgroundColor: C.bg, border: `1px solid ${C.border}` }}
                >
                  <p className="text-xs font-body leading-relaxed line-clamp-3" style={{ color: C.body }}>
                    {FACTION_LORE[faction.id]?.lore.split('\n\n')[0]}
                  </p>
                  <Link href={`/lore`}>
                    <span
                      className="text-xs font-display mt-2 inline-block hover:opacity-70 transition-opacity"
                      style={{ color: faction.color }}
                    >
                      {t('factions.readLore')}
                    </span>
                  </Link>
                </div>

                {/* Leaders */}
                <div style={{ borderTop: `1px solid ${C.border}` }} className="pt-5 space-y-2">
                  <p className="text-xs font-display uppercase tracking-widest mb-3" style={{ color: C.dim }}>
                    {t('factions.leaders')}
                  </p>
                  {faction.leaders.map((leader) => (
                    <div
                      key={leader.name}
                      className="rounded px-3 py-2"
                      style={{
                        backgroundColor: C.bg,
                        border: `1px solid ${C.border}`,
                      }}
                    >
                      <div className="flex items-baseline gap-2 mb-0.5">
                        <span className="font-display font-bold text-xs" style={{ color: faction.color }}>
                          {leader.name}
                        </span>
                        <span className="text-xs font-display" style={{ color: C.muted }}>
                          {leader.kanji}
                        </span>
                      </div>
                      <p className="text-xs font-body leading-snug" style={{ color: C.body }}>
                        {leader.ability}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ── Footer ───────────────────────────────────────────────────────── */}
      <footer
        className="px-8 py-6 flex items-center justify-between font-display text-xs"
        style={{ borderTop: `1px solid ${C.border}`, color: C.dim }}
      >
        <span>Neural Protocol · EthGlobal Open Agents 2025</span>
        <div className="flex gap-4">
          <Link href="/how-to-play" className="hover:opacity-70 transition-opacity" style={{ color: C.muted }}>
            {t('nav.howToPlay')}
          </Link>
          <Link href="/lore" className="hover:opacity-70 transition-opacity" style={{ color: C.muted }}>
            {t('nav.lore')}
          </Link>
          <Link href="/replay/demo" className="hover:opacity-70 transition-opacity" style={{ color: C.muted }}>
            Demo
          </Link>
        </div>
      </footer>
    </main>
  );
}

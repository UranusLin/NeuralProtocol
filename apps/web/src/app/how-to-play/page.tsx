'use client';

import Link from 'next/link';
import Image from 'next/image';
import { motion } from 'framer-motion';
import { useI18n, LocaleToggle } from '@/lib/i18n';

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

const FACTIONS_HTP = [
  { name: 'Cypher-Live', kanji: '密碼女團', color: '#0099cc', iconImg: '/icons/faction-cypher.png', bgImg: '/cards/cypher_leader_b.png', strategyKey: 'htp.factions.cypher.strategy' },
  { name: 'Void-Streamers', kanji: '虛空實況主', color: '#cc0044', iconImg: '/icons/faction-void.png', bgImg: '/cards/void_leader.png', strategyKey: 'htp.factions.void.strategy' },
  { name: 'Genesis-Idols', kanji: '創世偶像', color: '#8800cc', iconImg: '/icons/faction-genesis.png', bgImg: '/cards/genesis_leader.png', strategyKey: 'htp.factions.genesis.strategy' },
];

function Section({ title, children, delay = 0 }: { title: string; children: React.ReactNode; delay?: number }) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.4 }}
      className="mb-12"
    >
      <h2
        className="font-display font-bold text-xl mb-5 pb-3"
        style={{ color: C.text, borderBottom: `2px solid ${C.border}` }}
      >
        {title}
      </h2>
      {children}
    </motion.section>
  );
}

export default function HowToPlayPage() {
  const { t } = useI18n();

  return (
    <div className="min-h-screen" style={{ backgroundColor: C.bg }}>
      {/* Header */}
      <header
        className="px-6 py-3 flex items-center justify-between sticky top-0 z-50"
        style={{ backgroundColor: C.panel, borderBottom: `1px solid ${C.border}` }}
      >
        <Link href="/" className="font-display text-xs hover:opacity-70 transition-opacity" style={{ color: C.muted }}>
          ← Neural Protocol
        </Link>
        <span className="font-display font-bold text-sm tracking-widest" style={{ color: C.text }}>
          {t('htp.title').toUpperCase()}
        </span>
        <LocaleToggle />
      </header>

      <div className="max-w-2xl mx-auto px-6 py-12">
        {/* Page title */}
        <motion.div
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-14"
        >
          <p className="text-xs font-display tracking-[0.4em] uppercase mb-3" style={{ color: C.muted }}>
            {t('htp.title')}
          </p>
          <h1 className="text-4xl font-display font-bold mb-2" style={{ color: C.text }}>
            {t('htp.subtitle')}
          </h1>
        </motion.div>

        {/* Overview */}
        <Section title={t('htp.overview.title')} delay={0.1}>
          <p className="font-body text-base leading-relaxed" style={{ color: C.body }}>
            {t('htp.overview.desc')}
          </p>
        </Section>

        {/* Building Your Deck */}
        <Section title={t('htp.deck.title')} delay={0.15}>
          <div className="space-y-3">
            {(['htp.deck.step1', 'htp.deck.step2', 'htp.deck.step3', 'htp.deck.step4'] as const).map((key, i) => (
              <div
                key={key}
                className="flex gap-4 p-4 rounded-lg"
                style={{ backgroundColor: C.panel, border: `1px solid ${C.border}` }}
              >
                <div
                  className="w-7 h-7 rounded-full flex items-center justify-center font-display font-bold text-sm flex-shrink-0"
                  style={{ backgroundColor: C.text, color: C.bg }}
                >
                  {i + 1}
                </div>
                <p className="font-body text-sm leading-relaxed" style={{ color: C.body }}>
                  {t(key)}
                </p>
              </div>
            ))}
          </div>
        </Section>

        {/* Card Types */}
        <Section title={t('htp.cardTypes.title')} delay={0.2}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              { nameKey: 'htp.cardTypes.action.name', descKey: 'htp.cardTypes.action.desc', color: '#0099cc', icon: '⚡' },
              { nameKey: 'htp.cardTypes.item.name', descKey: 'htp.cardTypes.item.desc', color: '#8800cc', icon: '🔧' },
            ].map((ct) => (
              <div
                key={ct.nameKey}
                className="p-4 rounded-lg"
                style={{ backgroundColor: C.panel, border: `1px solid ${C.border}`, borderLeft: `3px solid ${ct.color}` }}
              >
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-xl">{ct.icon}</span>
                  <span className="font-display font-bold text-sm" style={{ color: ct.color }}>
                    {t(ct.nameKey)}
                  </span>
                </div>
                <p className="font-body text-sm leading-relaxed" style={{ color: C.body }}>
                  {t(ct.descKey)}
                </p>
              </div>
            ))}
          </div>
        </Section>

        {/* Factions */}
        <Section title={t('htp.factions.title')} delay={0.25}>
          <div className="space-y-3">
            {FACTIONS_HTP.map((f) => (
              <div
                key={f.name}
                className="rounded-lg overflow-hidden relative"
                style={{ backgroundColor: C.panel, border: `1px solid ${C.border}`, borderLeft: `3px solid ${f.color}` }}
              >
                <div className="absolute inset-0 pointer-events-none">
                  <Image src={f.bgImg} alt="" fill className="object-cover object-top" style={{ opacity: 0.28, filter: 'saturate(0.6)' }} onError={() => {}} unoptimized />
                  <div className="absolute inset-0" style={{ background: `linear-gradient(to right, ${C.panel}22 0%, ${C.panel}99 40%, ${C.panel} 70%)` }} />
                </div>
                <div className="relative z-10 p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Image src={f.iconImg} alt={f.name} width={24} height={24} className="rounded" unoptimized />
                    <span className="font-display font-bold text-sm" style={{ color: f.color }}>{f.name}</span>
                    <span className="text-xs font-display" style={{ color: C.muted }}>{f.kanji}</span>
                  </div>
                  <p className="font-body text-sm leading-relaxed" style={{ color: C.body }}>
                    {t(f.strategyKey)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </Section>

        {/* Battle Flow */}
        <Section title={t('htp.battle.title')} delay={0.3}>
          <ol className="space-y-2">
            {(['htp.battle.1', 'htp.battle.2', 'htp.battle.3', 'htp.battle.4', 'htp.battle.5', 'htp.battle.6'] as const).map((key, i) => (
              <li key={key} className="flex gap-3 items-start">
                <span
                  className="font-display text-xs font-bold w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5"
                  style={{ backgroundColor: C.table, color: C.body }}
                >
                  {i + 1}
                </span>
                <p className="font-body text-sm leading-relaxed" style={{ color: C.body }}>
                  {t(key)}
                </p>
              </li>
            ))}
          </ol>
        </Section>

        {/* AI Agent */}
        <Section title={t('htp.ai.title')} delay={0.35}>
          <p className="font-body text-sm leading-relaxed mb-4" style={{ color: C.body }}>
            {t('htp.ai.desc')}
          </p>
          <div
            className="rounded-lg p-4 space-y-2"
            style={{ backgroundColor: C.table, border: `1px solid ${C.border}` }}
          >
            <p className="font-display text-xs uppercase tracking-widest mb-3" style={{ color: C.dim }}>
              Tips
            </p>
            {(['htp.ai.tip1', 'htp.ai.tip2', 'htp.ai.tip3'] as const).map((key) => (
              <div key={key} className="flex gap-2">
                <span style={{ color: '#0099cc' }}>→</span>
                <p className="font-body text-sm leading-relaxed" style={{ color: C.body }}>
                  {t(key)}
                </p>
              </div>
            ))}
          </div>
        </Section>

        {/* CTA */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="text-center py-12 rounded-xl"
          style={{ backgroundColor: C.panel, border: `1px solid ${C.border}` }}
        >
          <h2 className="font-display font-bold text-2xl mb-6" style={{ color: C.text }}>
            {t('htp.start.title')}
          </h2>
          <div className="flex gap-3 justify-center">
            <Link href="/build">
              <motion.button
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                className="px-8 py-3 rounded font-display font-bold text-xs tracking-widest uppercase"
                style={{ backgroundColor: C.text, color: C.bg }}
              >
                {t('htp.start.cta')}
              </motion.button>
            </Link>
            <Link href="/replay/demo">
              <motion.button
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                className="px-8 py-3 rounded font-display font-bold text-xs tracking-widest uppercase"
                style={{ border: `1px solid ${C.border}`, color: C.body }}
              >
                {t('htp.start.demo')}
              </motion.button>
            </Link>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

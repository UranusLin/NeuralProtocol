'use client';

import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion, AnimatePresence } from 'framer-motion';
import { FACTION_LORE, LEADER_LORE, FACTION_LEADERS } from '@/data/lore';
import { FACTION_LORE_ZH, LEADER_LORE_ZH } from '@/data/lore-zh';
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

const FACTION_ORDER = ['CYPHER_LIVE', 'VOID_STREAMERS', 'GENESIS_IDOLS'] as const;
const FACTION_ICONS: Record<string, string> = {
  CYPHER_LIVE:    '🛡',
  VOID_STREAMERS: '⚔',
  GENESIS_IDOLS:  '🔮',
};

const FACTION_ICON_IMAGE: Record<string, string> = {
  CYPHER_LIVE:    '/icons/faction-cypher.png',
  VOID_STREAMERS: '/icons/faction-void.png',
  GENESIS_IDOLS:  '/icons/faction-genesis.png',
};

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 mb-3">
      <div className="w-1 h-4 rounded-full" style={{ backgroundColor: C.dim }} />
      <p className="text-xs font-display uppercase tracking-[0.25em]" style={{ color: C.dim }}>
        {children}
      </p>
    </div>
  );
}

function LeaderIndexItem({
  leaderId,
  selected,
  onClick,
}: {
  leaderId: string;
  selected: boolean;
  onClick: () => void;
}) {
  const lore = LEADER_LORE[leaderId]!;
  const faction = FACTION_LORE[lore.faction]!;

  return (
    <motion.button
      whileHover={{ x: 2 }}
      onClick={onClick}
      className="w-full text-left px-3 py-2.5 rounded transition-all flex items-center gap-2"
      style={{
        backgroundColor: selected ? C.table : 'transparent',
        borderLeft: selected ? `2px solid ${faction.color}` : '2px solid transparent',
      }}
    >
      {/* Tiny card art */}
      <div
        className="w-8 h-10 rounded flex-shrink-0 overflow-hidden"
        style={{ backgroundColor: C.table, border: `1px solid ${C.border}` }}
      >
        <Image
          src={`/cards/${leaderId}.png`}
          alt={lore.name}
          width={32}
          height={40}
          className="object-cover object-top w-full h-full"
          onError={() => {}}
          unoptimized
        />
      </div>
      <div className="min-w-0">
        <div className="font-display font-bold text-xs truncate" style={{ color: selected ? faction.color : C.text }}>
          {lore.name}
        </div>
        <div className="text-xs font-display mt-0.5 truncate" style={{ color: C.muted }}>
          {lore.kanji}
        </div>
      </div>
    </motion.button>
  );
}

function LeaderProfile({ leaderId }: { leaderId: string }) {
  const { t, locale } = useI18n();
  const lore = LEADER_LORE[leaderId]!;
  const faction = FACTION_LORE[lore.faction]!;
  const zh = locale === 'zh-TW' ? LEADER_LORE_ZH[leaderId] : undefined;

  return (
    <motion.div
      key={leaderId}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="h-full overflow-y-auto"
    >
      {/* Hero header with character art */}
      <div
        className="relative overflow-hidden"
        style={{ borderBottom: `1px solid ${C.border}`, borderLeft: `3px solid ${faction.color}` }}
      >
        {/* Character art — large, right-aligned */}
        <div className="absolute right-0 top-0 h-full w-48 pointer-events-none">
          <Image
            src={`/cards/${leaderId}.png`}
            alt={lore.name}
            fill
            className="object-cover object-top"
            style={{ opacity: 0.22, filter: 'saturate(0.7)' }}
            onError={() => {}}
            unoptimized
          />
          <div
            className="absolute inset-0"
            style={{ background: `linear-gradient(to right, ${C.panel} 20%, transparent 100%)` }}
          />
        </div>

        {/* Foreground: actual art card prominent */}
        <div className="px-8 py-6 flex items-start gap-6 relative z-10">
          {/* Portrait card */}
          <div
            className="flex-shrink-0 rounded-xl overflow-hidden shadow-lg"
            style={{
              width: 200,
              height: 280,
              border: `2px solid ${faction.color}66`,
              boxShadow: `0 0 40px ${faction.color}44`,
            }}
          >
            <Image
              src={`/cards/${leaderId}.png`}
              alt={lore.name}
              width={200}
              height={280}
              className="object-cover object-top w-full h-full"
              onError={() => {}}
              unoptimized
            />
          </div>

          {/* Text info */}
          <div className="flex-1 min-w-0">
            <p className="text-xs font-display uppercase tracking-[0.3em] mb-1 flex items-center gap-1.5" style={{ color: faction.color }}>
              <Image src={FACTION_ICON_IMAGE[faction.id] ?? ''} alt="" width={16} height={16} className="rounded" unoptimized />
              {faction.name} · {faction.kanji}
            </p>
            <h1 className="text-3xl font-display font-bold leading-tight mb-1" style={{ color: C.text }}>
              {lore.name}
            </h1>
            <p className="text-sm font-display mb-1" style={{ color: C.muted }}>{lore.kanji}</p>
            <p className="text-xs font-body italic mb-4" style={{ color: C.body }}>{zh?.title ?? lore.title}</p>

            <div
              className="inline-flex gap-4 px-4 py-2 rounded-lg"
              style={{ backgroundColor: C.table, border: `1px solid ${C.border}` }}
            >
              <div>
                <div className="text-[10px] font-display uppercase tracking-widest mb-0.5" style={{ color: C.dim }}>
                  {t('lore.designation')}
                </div>
                <div className="text-xs font-display" style={{ color: C.text }}>{lore.real_name}</div>
              </div>
              <div style={{ width: 1, backgroundColor: C.border }} />
              <div>
                <div className="text-[10px] font-display uppercase tracking-widest mb-0.5" style={{ color: C.dim }}>
                  {t('lore.age')}
                </div>
                <div className="text-xs font-display" style={{ color: C.text }}>{lore.age}</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="px-8 py-6 space-y-8">
        <div>
          <SectionLabel>{t('lore.background')}</SectionLabel>
          <div className="space-y-3">
            {(zh?.background ?? lore.background).split('\n\n').map((para, i) => (
              <p key={i} className="text-sm font-body leading-relaxed" style={{ color: C.body }}>{para}</p>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="rounded-lg p-4" style={{ backgroundColor: C.table, border: `1px solid ${C.border}` }}>
            <SectionLabel>{t('lore.personality')}</SectionLabel>
            <p className="text-sm font-body leading-relaxed" style={{ color: C.body }}>{zh?.personality ?? lore.personality}</p>
          </div>
          <div className="rounded-lg p-4" style={{ backgroundColor: C.table, border: `1px solid ${C.border}` }}>
            <SectionLabel>{t('lore.abilityNotes')}</SectionLabel>
            <p className="text-sm font-body leading-relaxed" style={{ color: C.body }}>{zh?.ability_lore ?? lore.ability_lore}</p>
          </div>
        </div>

        <div className="rounded-lg p-5" style={{ backgroundColor: C.panel, border: `1px solid ${C.border}`, borderLeft: `3px solid ${faction.color}` }}>
          <SectionLabel>{t('lore.signature')}</SectionLabel>
          <p className="text-sm font-body leading-relaxed italic" style={{ color: C.text }}>
            {zh?.signature_line ?? lore.signature_line}
          </p>
        </div>

        <div>
          <SectionLabel>{t('lore.streamProfile')}</SectionLabel>
          <p className="text-sm font-body leading-relaxed" style={{ color: C.muted }}>{zh?.streams_as ?? lore.streams_as}</p>
        </div>

        <div className="pt-2 pb-8">
          <Link href={`/build?faction=${lore.faction}&leader=${lore.id}`}>
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              className="px-6 py-2.5 rounded font-display font-bold text-xs tracking-widest uppercase"
              style={{ backgroundColor: faction.color, color: '#fff' }}
            >
              {t('lore.buildDeck', { name: lore.name })}
            </motion.button>
          </Link>
        </div>
      </div>
    </motion.div>
  );
}

function FactionOverview({ factionId }: { factionId: string }) {
  const { t, locale } = useI18n();
  const faction = FACTION_LORE[factionId]!;
  const leaderIds = FACTION_LEADERS[factionId] ?? [];
  const zhFaction = locale === 'zh-TW' ? FACTION_LORE_ZH[factionId] : undefined;

  return (
    <motion.div
      key={`faction-${factionId}`}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="h-full overflow-y-auto"
    >
      {/* Header with faction art collage */}
      <div
        className="relative overflow-hidden"
        style={{ borderBottom: `1px solid ${C.border}`, borderLeft: `3px solid ${faction.color}` }}
      >
        {/* Background collage of all 3 leaders */}
        <div className="absolute inset-0 flex pointer-events-none">
          {leaderIds.map((lid, i) => (
            <div key={lid} className="relative flex-1 overflow-hidden">
              <Image
                src={`/cards/${lid}.png`}
                alt=""
                fill
                className="object-cover object-top"
                style={{
                  opacity: 0.13,
                  filter: 'saturate(0.6)',
                  objectPosition: 'center 10%',
                }}
                onError={() => {}}
                unoptimized
              />
              {/* Blend edges */}
              {i < 2 && (
                <div
                  className="absolute inset-y-0 right-0 w-12"
                  style={{ background: `linear-gradient(to right, transparent, ${C.panel})` }}
                />
              )}
            </div>
          ))}
          <div
            className="absolute inset-0"
            style={{ background: `linear-gradient(to bottom, ${C.panel}33 0%, ${C.panel}bb 60%, ${C.panel} 100%)` }}
          />
        </div>

        {/* Foreground */}
        <div className="px-8 py-6 relative z-10 flex items-start gap-6">
          {/* Leader card row */}
          <div className="flex gap-2 flex-shrink-0">
            {leaderIds.map((lid) => {
              const l = LEADER_LORE[lid]!;
              return (
                <div
                  key={lid}
                  className="rounded-lg overflow-hidden"
                  style={{
                    width: 130,
                    height: 182,
                    border: `1.5px solid ${faction.color}55`,
                    boxShadow: `0 0 20px ${faction.color}33`,
                  }}
                >
                  <Image
                    src={`/cards/${lid}.png`}
                    alt={l.name}
                    width={130}
                    height={182}
                    className="object-cover object-top w-full h-full"
                    onError={() => {}}
                    unoptimized
                  />
                </div>
              );
            })}
          </div>

          {/* Text */}
          <div>
            <div className="flex items-center gap-3 mb-3">
              <Image src={FACTION_ICON_IMAGE[factionId] ?? ''} alt="" width={48} height={48} className="rounded-lg" unoptimized />
              <p className="text-xs font-display uppercase tracking-[0.4em]" style={{ color: faction.color }}>
                {t('lore.factionProfile')}
              </p>
            </div>
            <h1 className="text-3xl font-display font-bold mb-1" style={{ color: C.text }}>
              {faction.name}
            </h1>
            <p className="text-sm font-display mb-2" style={{ color: C.muted }}>{faction.kanji}</p>
            <p className="text-sm font-body italic" style={{ color: C.body }}>{zhFaction?.tagline ?? faction.tagline}</p>
          </div>
        </div>
      </div>

      <div className="px-8 py-6 space-y-8">
        <div>
          <SectionLabel>{t('lore.factionHistory')}</SectionLabel>
          <div className="space-y-3">
            {(zhFaction?.lore ?? faction.lore).split('\n\n').map((para, i) => (
              <p key={i} className="text-sm font-body leading-relaxed" style={{ color: C.body }}>{para}</p>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="rounded-lg p-4" style={{ backgroundColor: C.table, border: `1px solid ${C.border}` }}>
            <SectionLabel>{t('lore.worldPosition')}</SectionLabel>
            <p className="text-sm font-body leading-relaxed" style={{ color: C.body }}>{zhFaction?.world_position ?? faction.world_position}</p>
          </div>
          <div className="rounded-lg p-4" style={{ backgroundColor: C.table, border: `1px solid ${C.border}` }}>
            <SectionLabel>{t('lore.visualIdentity')}</SectionLabel>
            <p className="text-sm font-body leading-relaxed" style={{ color: C.body }}>{zhFaction?.aesthetic ?? faction.aesthetic}</p>
          </div>
        </div>

        {/* Leaders quick list with card art */}
        <div>
          <SectionLabel>{t('lore.leaders')}</SectionLabel>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {leaderIds.map((lid) => {
              const l = LEADER_LORE[lid]!;
              return (
                <div
                  key={lid}
                  className="rounded-lg overflow-hidden relative"
                  style={{ backgroundColor: C.panel, border: `1px solid ${C.border}`, borderLeft: `2px solid ${faction.color}` }}
                >
                  {/* Card art background */}
                  <div className="absolute inset-0 pointer-events-none">
                    <Image
                      src={`/cards/${lid}.png`}
                      alt=""
                      fill
                      className="object-cover object-top"
                      style={{ opacity: 0.12, filter: 'saturate(0.5)' }}
                      onError={() => {}}
                      unoptimized
                    />
                    <div
                      className="absolute inset-0"
                      style={{ background: `linear-gradient(to bottom, ${C.panel}44 0%, ${C.panel}cc 50%, ${C.panel} 75%)` }}
                    />
                  </div>
                  <div className="relative z-10 p-4 flex gap-3">
                    {/* Mini portrait */}
                    <div
                      className="flex-shrink-0 rounded overflow-hidden"
                      style={{ width: 56, height: 76, border: `1px solid ${faction.color}44` }}
                    >
                      <Image
                        src={`/cards/${lid}.png`}
                        alt={l.name}
                        width={56}
                        height={76}
                        className="object-cover object-top w-full h-full"
                        onError={() => {}}
                        unoptimized
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="font-display font-bold text-sm mb-0.5 truncate" style={{ color: faction.color }}>{l.name}</div>
                      <div className="text-xs font-display mb-1 truncate" style={{ color: C.muted }}>
                        {l.kanji} · {locale === 'zh-TW' ? (LEADER_LORE_ZH[lid]?.title ?? l.title) : l.title}
                      </div>
                      <p className="text-xs font-body leading-snug" style={{ color: C.body }}>
                        {(locale === 'zh-TW' ? (LEADER_LORE_ZH[lid]?.ability_lore ?? l.ability_lore) : l.ability_lore).slice(0, 80)}…
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="pb-8">
          <Link href="/build">
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              className="px-6 py-2.5 rounded font-display font-bold text-xs tracking-widest uppercase"
              style={{ backgroundColor: faction.color, color: '#fff' }}
            >
              {t('lore.buildFactionDeck', { name: faction.name })}
            </motion.button>
          </Link>
        </div>
      </div>
    </motion.div>
  );
}

export default function LorePage() {
  const { t } = useI18n();
  const [activeFaction, setActiveFaction] = useState<string>('CYPHER_LIVE');
  const [activeLeader, setActiveLeader] = useState<string | null>(null);

  function selectFaction(factionId: string) {
    setActiveFaction(factionId);
    setActiveLeader(null);
  }

  return (
    <div className="h-screen flex flex-col overflow-hidden" style={{ backgroundColor: C.bg }}>
      <header
        className="px-6 py-3 flex items-center justify-between flex-shrink-0"
        style={{ backgroundColor: C.panel, borderBottom: `1px solid ${C.border}` }}
      >
        <div className="flex items-center gap-4">
          <Link href="/" className="font-display text-xs hover:opacity-70 transition-opacity" style={{ color: C.muted }}>
            ← Home
          </Link>
          <span className="font-display font-bold text-sm tracking-widest" style={{ color: C.text }}>
            {t('lore.title')}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <LocaleToggle />
          <Link href="/build">
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              className="px-4 py-1.5 rounded font-display font-bold text-xs tracking-widest uppercase"
              style={{ backgroundColor: C.text, color: C.bg }}
            >
              {t('nav.buildDeck')}
            </motion.button>
          </Link>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden">
        {/* Left sidebar */}
        <div
          className="w-64 flex-shrink-0 flex flex-col overflow-hidden"
          style={{ backgroundColor: C.panel, borderRight: `1px solid ${C.border}` }}
        >
          <div className="p-3 space-y-1 flex-shrink-0" style={{ borderBottom: `1px solid ${C.border}` }}>
            {FACTION_ORDER.map((fid) => {
              const f = FACTION_LORE[fid]!;
              const active = activeFaction === fid && !activeLeader;
              return (
                <motion.button
                  key={fid}
                  whileHover={{ x: 2 }}
                  onClick={() => selectFaction(fid)}
                  className="w-full text-left px-3 py-2 rounded transition-all"
                  style={{
                    backgroundColor: active ? C.table : 'transparent',
                    borderLeft: active ? `2px solid ${f.color}` : '2px solid transparent',
                  }}
                >
                  <Image src={FACTION_ICON_IMAGE[fid] ?? ''} alt="" width={20} height={20} className="rounded flex-shrink-0" unoptimized />
                  <span className="font-display font-bold text-xs" style={{ color: active ? f.color : C.text }}>
                    {f.name}
                  </span>
                </motion.button>
              );
            })}
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-0.5">
            <p className="text-xs font-display uppercase tracking-widest px-3 py-2" style={{ color: C.dim }}>
              {t('lore.leaders')}
            </p>
            <AnimatePresence mode="wait">
              <motion.div key={activeFaction} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-0.5">
                {FACTION_LEADERS[activeFaction]!.map((lid) => (
                  <LeaderIndexItem
                    key={lid}
                    leaderId={lid}
                    selected={activeLeader === lid}
                    onClick={() => setActiveLeader(lid)}
                  />
                ))}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        {/* Main content */}
        <div className="flex-1 overflow-hidden" style={{ backgroundColor: C.bg }}>
          <AnimatePresence mode="wait">
            {activeLeader ? (
              <LeaderProfile key={activeLeader} leaderId={activeLeader} />
            ) : (
              <FactionOverview key={activeFaction} factionId={activeFaction} />
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

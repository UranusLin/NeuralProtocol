'use client';

import { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';
import Image from 'next/image';
import CardComponent from '@/components/CardComponent';
import WalletButton from '@/components/WalletButton';
import { useWallet } from '@/hooks/useWallet';
import { useDeckStorage } from '@/hooks/useDeckStorage';
import { useDeckChain } from '@/hooks/useDeckChain';
import { LEADER_LORE, FACTION_LORE } from '@/data/lore';
import { PRESET_DECKS } from '@/data/preset-decks';
import { useI18n, LocaleToggle } from '@/lib/i18n';
import type { CardDefinition } from '@neural-protocol/game-engine';

// ── Warm cream palette ────────────────────────────────────────────────────────
const C = {
  bg:        '#f0ebe0',
  panel:     '#faf7f0',
  border:    '#ddd5c8',
  text:      '#1e1a14',
  body:      '#6b5f50',
  muted:     '#9a8f80',
  dim:       '#b5a898',
  // Card pool "table" area — slightly darker warm
  table:     '#e8e0d4',
  tableBorder: '#d0c8bc',
};

const FACTION_COLORS: Record<string, string> = {
  CYPHER_LIVE:    '#0099cc',
  VOID_STREAMERS: '#cc0044',
  GENESIS_IDOLS:  '#8800cc',
  NEUTRAL:        '#6b5f50',
};

const FACTION_LABELS: Record<string, string> = {
  CYPHER_LIVE:    '密碼女團',
  VOID_STREAMERS: '虛空實況主',
  GENESIS_IDOLS:  '創世偶像',
  NEUTRAL:        'Neutral',
};

const FACTIONS = [
  {
    id: 'CYPHER_LIVE',
    name: 'Cypher-Live',
    kanji: '密碼女團',
    color: '#0099cc',
    tagline: 'Masters of defense. Shield your way to victory.',
    icon: '🛡',
    stats: { offense: 3, defense: 9, speed: 5, control: 8 },
  },
  {
    id: 'VOID_STREAMERS',
    name: 'Void-Streamers',
    kanji: '虛空實況主',
    color: '#cc0044',
    tagline: 'Chaos incarnate. Pay in blood for raw power.',
    icon: '⚔',
    stats: { offense: 9, defense: 3, speed: 9, control: 4 },
  },
  {
    id: 'GENESIS_IDOLS',
    name: 'Genesis-Idols',
    kanji: '創世偶像',
    color: '#8800cc',
    tagline: 'Architects of possibility. Build mana, end worlds.',
    icon: '🔮',
    stats: { offense: 7, defense: 5, speed: 4, control: 9 },
  },
];

const LEADER_KANJI: Record<string, string> = {
  cypher_leader:    '絕對護盾',
  cypher_leader_b:  '密碼幽靈',
  cypher_leader_c:  '鐵壁要塞',
  void_leader:      '虛空破滅',
  void_leader_b:    '故障之聲',
  void_leader_c:    '熵靈',
  genesis_leader:   '光之使者',
  genesis_leader_b: '新星詠者',
  genesis_leader_c: '稜光迴響',
};

const DECK_SIZE = 15;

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

// Faction card with background image + hover popover
function FactionCard({
  faction,
  onSelect,
}: {
  faction: typeof FACTIONS[0];
  onSelect: () => void;
}) {
  const [hovered, setHovered] = useState(false);
  const [popoverPos, setPopoverPos] = useState<{ x: number; y: number } | null>(null);
  const cardRef = useRef<HTMLButtonElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  function handleMouseEnter() {
    timerRef.current = setTimeout(() => {
      if (!cardRef.current) return;
      const rect = cardRef.current.getBoundingClientRect();
      const POPOVER_W = 320;
      let x = rect.right + 12;
      if (x + POPOVER_W > window.innerWidth - 16) x = rect.left - POPOVER_W - 12;
      setPopoverPos({ x, y: rect.top });
      setHovered(true);
    }, 300);
  }

  function handleMouseLeave() {
    if (timerRef.current) clearTimeout(timerRef.current);
    setHovered(false);
    setPopoverPos(null);
  }

  return (
    <>
      <motion.button
        ref={cardRef}
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        whileHover={{ y: -4 }}
        whileTap={{ scale: 0.98 }}
        onClick={onSelect}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        className="text-left rounded-lg overflow-hidden relative"
        style={{
          backgroundColor: C.panel,
          border: `1px solid ${C.border}`,
          borderLeft: `3px solid ${faction.color}`,
        }}
      >
        {/* Faded background image */}
        <div className="absolute inset-0 pointer-events-none">
          <Image
            src={FACTION_BG_IMAGE[faction.id] ?? ''}
            alt=""
            fill
            className="object-cover object-top"
            style={{ opacity: 0.3, filter: 'saturate(0.6)' }}
            onError={() => {}}
            unoptimized
          />
          <div
            className="absolute inset-0"
            style={{ background: `linear-gradient(to bottom, ${C.panel}11 0%, ${C.panel}66 45%, ${C.panel}cc 65%, ${C.panel} 80%)` }}
          />
        </div>

        <div className="p-6 flex flex-col h-full relative z-10">
          <div className="flex items-center gap-3 mb-4">
            <Image
              src={FACTION_ICON_IMAGE[faction.id] ?? ''}
              alt={faction.name}
              width={44}
              height={44}
              className="rounded-lg flex-shrink-0"
              unoptimized
            />
            <div>
              <div className="font-display font-bold text-base" style={{ color: faction.color }}>
                {faction.name}
              </div>
              <div className="text-xs font-display" style={{ color: C.muted }}>
                {faction.kanji}
              </div>
            </div>
          </div>

          <p className="text-sm font-body leading-relaxed mb-5" style={{ color: C.body, minHeight: '2.5rem' }}>
            {faction.tagline}
          </p>

          <div className="space-y-2 mb-5">
            {Object.entries(faction.stats).map(([key, val]) => (
              <div key={key} className="flex items-center gap-3">
                <span className="text-xs font-display capitalize w-16" style={{ color: C.dim }}>
                  {key}
                </span>
                <StatBar value={val} color={faction.color} />
                <span className="text-xs font-display w-3 text-right" style={{ color: faction.color }}>
                  {val}
                </span>
              </div>
            ))}
          </div>

          <div
            className="text-center py-2 rounded text-xs font-display font-bold tracking-widest uppercase mt-auto"
            style={{ backgroundColor: faction.color, color: '#fff' }}
          >
            Select →
          </div>
        </div>
      </motion.button>

      {/* Hover popover */}
      <AnimatePresence>
        {hovered && popoverPos && (
          <motion.div
            initial={{ opacity: 0, scale: 0.92, x: -8 }}
            animate={{ opacity: 1, scale: 1, x: 0 }}
            exit={{ opacity: 0, scale: 0.92, x: -8 }}
            transition={{ duration: 0.15 }}
            className="fixed z-[9999] pointer-events-none rounded-xl overflow-hidden"
            style={{
              left: popoverPos.x,
              top: popoverPos.y,
              width: 320,
              backgroundColor: '#faf7f0',
              border: `1px solid ${faction.color}55`,
              boxShadow: `0 0 32px ${faction.color}33, 0 16px 40px rgba(0,0,0,0.15)`,
            }}
          >
            {/* Large character image */}
            <div className="relative h-48 overflow-hidden">
              <Image
                src={FACTION_BG_IMAGE[faction.id] ?? ''}
                alt={faction.name}
                fill
                className="object-cover object-top"
                style={{ filter: `saturate(0.8)` }}
                onError={() => {}}
                unoptimized
              />
              <div
                className="absolute inset-0"
                style={{ background: 'linear-gradient(to bottom, transparent 40%, #faf7f0 100%)' }}
              />
              <div
                className="absolute top-3 left-3 px-2 py-1 rounded text-xs font-display font-bold"
                style={{ backgroundColor: faction.color, color: '#fff' }}
              >
                {faction.name}
              </div>
            </div>

            <div className="p-4">
              <p className="text-xs font-body leading-relaxed mb-3" style={{ color: C.body }}>
                {FACTION_LORE[faction.id]?.lore.split('\n\n')[0]?.slice(0, 180)}…
              </p>
              <div className="space-y-1.5">
                {Object.entries(faction.stats).map(([key, val]) => (
                  <div key={key} className="flex items-center gap-3">
                    <span className="text-xs font-display capitalize w-16" style={{ color: C.dim }}>
                      {key}
                    </span>
                    <StatBar value={val} color={faction.color} />
                    <span className="text-xs font-display w-3 text-right" style={{ color: faction.color }}>
                      {val}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

function StatBar({ value, color }: { value: number; color: string }) {
  return (
    <div className="h-1 rounded-full overflow-hidden w-full" style={{ backgroundColor: C.border }}>
      <motion.div
        className="h-full rounded-full"
        style={{ backgroundColor: color }}
        initial={{ width: 0 }}
        animate={{ width: `${value * 10}%` }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
      />
    </div>
  );
}

function PageHeader({ left, center, right }: {
  left: React.ReactNode;
  center: React.ReactNode;
  right: React.ReactNode;
}) {
  return (
    <header
      className="px-6 py-3 flex items-center justify-between"
      style={{ backgroundColor: C.panel, borderBottom: `1px solid ${C.border}` }}
    >
      <div className="w-32">{left}</div>
      <div>{center}</div>
      <div className="w-32 flex justify-end">{right}</div>
    </header>
  );
}

export default function BuildPage() {
  const { t, locale } = useI18n();
  const searchParams = useSearchParams();
  const [allCards, setAllCards] = useState<CardDefinition[]>([]);
  const [selectedFaction, setSelectedFaction] = useState<string | null>(null);
  const [selectedLeader, setSelectedLeader] = useState<CardDefinition | null>(null);
  const [deck, setDeck] = useState<CardDefinition[]>([]);
  const [filter, setFilter] = useState<string>('ALL');
  const [tacticalPrompt, setTacticalPrompt] = useState('');
  const [walletAddress, setWalletAddress] = useState('');
  const [saved, setSaved] = useState(false);
  const [deckName, setDeckName] = useState('My Deck');
  const [savedDecks, setSavedDecks] = useState<import('@/hooks/useDeckStorage').SavedDeck[]>([]);
  const [registerResult, setRegisterResult] = useState<{ deckHash: string; txHash: string } | null>(null);

  const { address } = useWallet();
  const deckStorage = useDeckStorage(address);
  const { register, saveOffchain, registering, error: chainError } = useDeckChain(address);

  useEffect(() => {
    setSavedDecks(deckStorage.list());
  }, [address]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    fetch('/api/cards')
      .then((r) => r.json())
      .then((data: CardDefinition[]) => {
        setAllCards(data);
        const factionParam = searchParams.get('faction');
        const leaderParam = searchParams.get('leader');
        if (factionParam) {
          setSelectedFaction(factionParam);
          if (leaderParam) {
            const leaderCard = data.find((c) => c.id === leaderParam && c.cardType === 'LEADER');
            if (leaderCard) setSelectedLeader(leaderCard);
          }
        }
      })
      .catch(() => setAllCards([]));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const leaders = allCards.filter((c) => c.cardType === 'LEADER');
  const factionLeaders = leaders.filter((l) => l.faction === selectedFaction);

  const deckCards = allCards.filter(
    (c) =>
      c.cardType !== 'LEADER' &&
      (filter === 'ALL' || c.faction === filter || (filter === 'NEUTRAL' && c.faction === 'NEUTRAL')),
  );

  const factionFilter = selectedLeader
    ? [selectedLeader.faction, 'NEUTRAL', 'ALL']
    : ['ALL', 'CYPHER_LIVE', 'VOID_STREAMERS', 'GENESIS_IDOLS', 'NEUTRAL'];

  function addToDeck(card: CardDefinition) {
    if (deck.length >= DECK_SIZE) return;
    if (deck.filter((c) => c.id === card.id).length >= 2) return;
    setDeck((prev) => [...prev, card]);
  }

  function removeFromDeck(idx: number) {
    setDeck((prev) => prev.filter((_, i) => i !== idx));
  }

  function saveDeck() {
    if (!selectedLeader || deck.length !== DECK_SIZE) return;

    // Save to localStorage if wallet connected
    if (address) {
      deckStorage.save({
        name: deckName,
        leaderId: selectedLeader.id,
        leaderName: selectedLeader.name,
        factionId: selectedLeader.faction,
        cardIds: deck.map((c) => c.id),
        tacticalPrompt,
      });
      setSavedDecks(deckStorage.list());
    }

    // Always export deck.json
    const config = {
      leaderId: selectedLeader.id,
      cardIds: deck.map((c) => c.id),
      tacticalPrompt,
      ownerAddress: walletAddress || address || '',
    };
    const blob = new Blob([JSON.stringify(config, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${deckName.replace(/\s+/g, '-').toLowerCase()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  }

  function loadSavedDeck(saved: import('@/hooks/useDeckStorage').SavedDeck) {
    const leader = allCards.find((c) => c.id === saved.leaderId);
    if (!leader) return;
    const cards = saved.cardIds
      .map((id) => allCards.find((c) => c.id === id))
      .filter(Boolean) as CardDefinition[];
    setSelectedFaction(leader.faction);
    setSelectedLeader(leader);
    setDeck(cards);
    setTacticalPrompt(saved.tacticalPrompt);
    setDeckName(saved.name);
    setFilter(leader.faction);
  }

  async function registerOnChain() {
    if (!selectedLeader || deck.length !== DECK_SIZE) return;
    const result = await register({
      name: deckName,
      leaderId: selectedLeader.id,
      cardIds: deck.map((c) => c.id),
      tacticalPrompt,
    });
    if (result) {
      setRegisterResult(result);
      // Also save to localStorage for quick load
      if (address) {
        deckStorage.save({
          name: deckName,
          leaderId: selectedLeader.id,
          leaderName: selectedLeader.name,
          factionId: selectedLeader.faction,
          cardIds: deck.map((c) => c.id),
          tacticalPrompt,
        });
        setSavedDecks(deckStorage.list());
      }
    }
  }

  function loadPresetDeck(presetId: string) {
    const preset = PRESET_DECKS.find((p) => p.id === presetId);
    if (!preset || allCards.length === 0) return;
    const leader = allCards.find((c) => c.id === preset.leaderId);
    if (!leader) return;
    const cards = preset.cardIds
      .map((id) => allCards.find((c) => c.id === id))
      .filter(Boolean) as CardDefinition[];
    setSelectedFaction(preset.faction);
    setSelectedLeader(leader);
    setDeck(cards);
    setTacticalPrompt(preset.tacticalPrompt);
    setDeckName(locale === 'zh-TW' ? preset.nameZh : preset.name);
    setFilter(preset.faction);
  }

  const deckComplete = selectedLeader && deck.length === DECK_SIZE && tacticalPrompt.length > 10;

  // ── STEP 1: Choose Faction ─────────────────────────────────────────────────
  if (!selectedFaction) {
    const DIFFICULTY_COLOR: Record<string, string> = { Beginner: '#22c55e', Intermediate: '#f59e0b', Advanced: '#cc0044' };
    return (
      <div className="min-h-screen flex flex-col" style={{ backgroundColor: C.bg }}>
        <PageHeader
          left={
            <Link href="/" className="font-display text-xs transition-colors hover:opacity-70" style={{ color: C.muted }}>
              {t('build.back')}
            </Link>
          }
          center={
            <span className="font-display font-bold text-sm tracking-widest" style={{ color: C.text }}>
              DECK BUILDER
            </span>
          }
          right={<LocaleToggle />}
        />

        <div className="flex-1 flex flex-col items-center px-6 py-12 gap-14 max-w-5xl mx-auto w-full">
          {/* Preset Decks */}
          <div className="w-full">
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-center mb-6"
            >
              <p className="text-xs font-display tracking-[0.4em] uppercase mb-1" style={{ color: C.muted }}>
                {t('build.preset.title')}
              </p>
              <p className="text-sm font-body" style={{ color: C.body }}>{t('build.preset.desc')}</p>
            </motion.div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {PRESET_DECKS.map((preset, i) => (
                <motion.div
                  key={preset.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.07 }}
                  className="rounded-lg overflow-hidden relative flex flex-col"
                  style={{ backgroundColor: C.panel, border: `1px solid ${C.border}`, borderLeft: `3px solid ${preset.color}` }}
                >
                  {/* Character background */}
                  <div className="absolute inset-0 pointer-events-none">
                    <Image
                      src={`/cards/${preset.leaderId}.png`}
                      alt=""
                      fill
                      className="object-cover object-top"
                      style={{ opacity: 0.32, filter: 'saturate(0.6)' }}
                      onError={() => {}}
                      unoptimized
                    />
                    <div
                      className="absolute inset-0"
                      style={{ background: `linear-gradient(to bottom, ${C.panel}11 0%, ${C.panel}66 45%, ${C.panel}cc 65%, ${C.panel} 80%)` }}
                    />
                  </div>

                  <div className="relative z-10 p-5 flex flex-col h-full">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <div className="font-display font-bold text-sm" style={{ color: preset.color }}>
                        {locale === 'zh-TW' ? preset.nameZh : preset.name}
                      </div>
                      <div className="text-xs font-display" style={{ color: C.muted }}>{preset.leaderName}</div>
                    </div>
                    <span
                      className="text-xs font-display px-2 py-0.5 rounded"
                      style={{
                        color: DIFFICULTY_COLOR[preset.difficulty],
                        backgroundColor: `${DIFFICULTY_COLOR[preset.difficulty]}22`,
                        border: `1px solid ${DIFFICULTY_COLOR[preset.difficulty]}44`,
                      }}
                    >
                      {locale === 'zh-TW' ? preset.difficultyZh : preset.difficulty}
                    </span>
                  </div>

                  <p className="text-xs font-body leading-relaxed mb-3" style={{ color: C.body }}>
                    {locale === 'zh-TW' ? preset.strategyZh : preset.strategy}
                  </p>

                  <div className="space-y-1.5 flex-1">
                    <div>
                      <p className="text-xs font-display uppercase tracking-wide mb-1" style={{ color: '#22c55e' }}>
                        + {t('build.preset.pros')}
                      </p>
                      {(locale === 'zh-TW' ? preset.prosZh : preset.pros).slice(0, 2).map((p) => (
                        <p key={p} className="text-xs font-body leading-snug pl-2" style={{ color: C.body }}>
                          · {p}
                        </p>
                      ))}
                    </div>
                    <div>
                      <p className="text-xs font-display uppercase tracking-wide mb-1" style={{ color: '#cc0044' }}>
                        − {t('build.preset.cons')}
                      </p>
                      {(locale === 'zh-TW' ? preset.consZh : preset.cons).slice(0, 1).map((c) => (
                        <p key={c} className="text-xs font-body leading-snug pl-2" style={{ color: C.body }}>
                          · {c}
                        </p>
                      ))}
                    </div>
                  </div>

                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => loadPresetDeck(preset.id)}
                    disabled={allCards.length === 0}
                    className="w-full py-2 rounded text-xs font-display font-bold tracking-widest uppercase mt-4"
                    style={
                      allCards.length > 0
                        ? { backgroundColor: preset.color, color: '#fff' }
                        : { backgroundColor: 'transparent', border: `1px solid ${C.border}`, color: C.dim }
                    }
                  >
                    {allCards.length === 0 ? t('build.noCards') : t('build.preset.load')}
                  </motion.button>
                  </div>{/* /relative z-10 */}
                </motion.div>
              ))}
            </div>
          </div>

          {/* Divider */}
          <div className="w-full flex items-center gap-4">
            <div className="flex-1" style={{ height: 1, backgroundColor: C.border }} />
            <span className="text-xs font-display uppercase tracking-widest" style={{ color: C.dim }}>
              {t('build.step1.label')}
            </span>
            <div className="flex-1" style={{ height: 1, backgroundColor: C.border }} />
          </div>

          {/* Faction Cards */}
          <div className="w-full">
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-center mb-8"
            >
              <h2 className="text-3xl font-display font-bold" style={{ color: C.text }}>
                {t('build.step1.title')}
              </h2>
            </motion.div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {FACTIONS.map((faction) => (
                <FactionCard
                  key={faction.id}
                  faction={faction}
                  onSelect={() => { setSelectedFaction(faction.id); setFilter(faction.id); }}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ── STEP 2: Choose Leader ──────────────────────────────────────────────────
  if (!selectedLeader) {
    const factionMeta = FACTIONS.find((f) => f.id === selectedFaction)!;
    return (
      <div className="min-h-screen flex flex-col" style={{ backgroundColor: C.bg }}>
        <PageHeader
          left={
            <button
              onClick={() => setSelectedFaction(null)}
              className="font-display text-xs transition-colors hover:opacity-70"
              style={{ color: C.muted }}
            >
              {t('build.factions')}
            </button>
          }
          center={
            <span className="font-display font-bold text-sm tracking-widest" style={{ color: factionMeta.color }}>
              {factionMeta.icon} {factionMeta.name.toUpperCase()}
            </span>
          }
          right={<LocaleToggle />}
        />

        <div className="flex-1 flex flex-col items-center justify-center px-6 py-16">
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mb-12"
          >
            <p className="text-xs font-display tracking-[0.4em] uppercase mb-3" style={{ color: C.muted }}>
              {factionMeta.kanji} · {t('build.step2.label')}
            </p>
            <h2 className="text-3xl font-display font-bold" style={{ color: C.text }}>
              {t('build.step2.title')}
            </h2>
            <p className="text-sm font-body mt-2" style={{ color: C.muted }}>
              {t('build.step2.subtitle')}
            </p>
          </motion.div>

          {allCards.length === 0 ? (
            <p className="font-display text-sm" style={{ color: C.muted }}>{t('build.startServer')}</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-3xl w-full items-end">
              {factionLeaders.map((leader, i) => (
                <motion.div
                  key={leader.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.1 }}
                  className="flex flex-col items-center gap-4"
                >
                  <CardComponent
                    card={leader}
                    size="lg"
                    onClick={() => { setSelectedLeader(leader); setFilter(leader.faction); }}
                  />

                  {/* Leader info panel — fixed height for alignment */}
                  <div
                    className="w-44 rounded-lg p-3 text-center"
                    style={{
                      height: '14rem',
                      overflow: 'hidden',
                      backgroundColor: C.panel,
                      border: `1px solid ${C.border}`,
                      borderLeft: `2px solid ${factionMeta.color}`,
                    }}
                  >
                    <div className="font-display font-bold text-sm mb-0.5" style={{ color: factionMeta.color }}>
                      {leader.name}
                    </div>
                    <div className="text-xs font-display" style={{ color: C.muted }}>
                      {LEADER_KANJI[leader.id] ?? ''}
                    </div>
                    {LEADER_LORE[leader.id] && (
                      <div className="text-xs font-display mb-1 italic" style={{ color: C.dim }}>
                        {LEADER_LORE[leader.id]!.title}
                      </div>
                    )}
                    <div
                      className="text-xs font-body leading-relaxed pt-2 mb-2"
                      style={{ borderTop: `1px solid ${C.border}`, color: C.body }}
                    >
                      {leader.description}
                    </div>
                    {LEADER_LORE[leader.id] && (
                      <div
                        className="text-xs font-body leading-snug italic pt-1"
                        style={{ borderTop: `1px solid ${C.border}`, color: C.muted }}
                      >
                        {LEADER_LORE[leader.id]!.signature_line.slice(0, 60)}…
                      </div>
                    )}
                  </div>

                  <Link
                    href={`/lore`}
                    className="text-xs font-display hover:opacity-70 transition-opacity -mt-2"
                    style={{ color: C.dim }}
                  >
                    View Profile →
                  </Link>

                  <motion.button
                    whileHover={{ scale: 1.04 }}
                    whileTap={{ scale: 0.96 }}
                    onClick={() => { setSelectedLeader(leader); setFilter(leader.faction); }}
                    className="w-40 py-2 rounded font-display font-bold text-xs tracking-widest uppercase"
                    style={{ backgroundColor: factionMeta.color, color: '#fff' }}
                  >
                    Select Leader
                  </motion.button>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // ── STEP 3: Deck Builder ───────────────────────────────────────────────────
  const factionMeta = FACTIONS.find((f) => f.id === selectedFaction)!;

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: C.bg }}>
      <PageHeader
        left={
          <Link href="/" className="font-display text-xs transition-colors hover:opacity-70" style={{ color: C.muted }}>
            ← Back
          </Link>
        }
        center={
          <span className="font-display font-bold text-sm tracking-widest" style={{ color: C.text }}>
            DECK BUILDER
          </span>
        }
        right={
          <span className="font-display text-xs" style={{ color: C.muted }}>
            {deck.length} / {DECK_SIZE}
          </span>
        }
      />

      {/* Leader banner */}
      <div
        className="px-5 py-3 flex items-center justify-between"
        style={{ backgroundColor: C.panel, borderBottom: `1px solid ${C.border}`, borderLeft: `3px solid ${factionMeta.color}` }}
      >
        <div className="flex items-center gap-4">
          <CardComponent card={selectedLeader} size="sm" disableTooltip />
          <div>
            <div className="font-display font-bold text-sm" style={{ color: factionMeta.color }}>
              {selectedLeader.name}
            </div>
            <div className="text-xs font-display" style={{ color: C.muted }}>
              {factionMeta.icon} {factionMeta.name} · {LEADER_KANJI[selectedLeader.id] ?? ''}
            </div>
            <div className="text-xs font-body mt-0.5 max-w-sm leading-snug" style={{ color: C.body }}>
              {selectedLeader.description}
            </div>
          </div>
        </div>
        <button
          onClick={() => { setSelectedLeader(null); setSelectedFaction(null); setDeck([]); }}
          className="text-xs font-display hover:opacity-70 transition-opacity px-3 py-1.5 rounded"
          style={{ color: C.muted, border: `1px solid ${C.border}` }}
        >
          Change Leader
        </button>
      </div>

      <div className="flex-1 grid grid-cols-1 xl:grid-cols-[1fr_340px] gap-0 min-h-0">

        {/* Left: card pool — warm "table" surface */}
        <div className="flex flex-col min-h-0" style={{ backgroundColor: C.table }}>

          {/* Faction filter */}
          <div
            className="p-3 flex gap-2 flex-wrap"
            style={{ borderBottom: `1px solid ${C.tableBorder}` }}
          >
            {factionFilter.map((f) => {
              const color = FACTION_COLORS[f] ?? C.muted;
              const active = filter === f;
              return (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className="px-3 py-1 rounded text-xs font-display transition-all"
                  style={{
                    color: active ? '#fff' : C.body,
                    backgroundColor: active ? color : C.panel,
                    border: `1px solid ${active ? color : C.border}`,
                  }}
                >
                  {f === 'ALL' ? 'All Cards' : FACTION_LABELS[f] ?? f}
                </button>
              );
            })}
          </div>

          {/* Card grid */}
          <div className="flex-1 overflow-y-auto p-4">
            {allCards.length === 0 ? (
              <div className="text-center font-display text-sm py-10" style={{ color: C.muted }}>
                Start the web server to load cards
              </div>
            ) : (
              <div className="flex flex-wrap gap-3">
                {deckCards.map((card) => {
                  const inDeck = deck.filter((c) => c.id === card.id).length;
                  return (
                    <div key={card.id} className="relative">
                      <CardComponent card={card} size="md" onClick={() => addToDeck(card)} />
                      {inDeck > 0 && (
                        <div
                          className="absolute top-1 right-1 w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold font-display z-10"
                          style={{ backgroundColor: factionMeta.color, color: '#fff' }}
                        >
                          {inDeck}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right: deck config — cream white panel */}
        <div
          className="flex flex-col min-h-0"
          style={{ backgroundColor: C.panel, borderLeft: `1px solid ${C.border}` }}
        >
          <div className="flex-1 overflow-y-auto p-4 space-y-5">

            {/* Wallet + saved decks */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <p className="text-xs font-display uppercase tracking-widest" style={{ color: C.dim }}>
                  Wallet
                </p>
                <WalletButton />
              </div>

              {address && savedDecks.length > 0 && (
                <div className="space-y-1">
                  <p className="text-xs font-display uppercase tracking-widest mb-2" style={{ color: C.dim }}>
                    Saved Decks
                  </p>
                  {savedDecks.map((sd) => (
                    <div
                      key={sd.id}
                      className="flex items-center gap-2 px-2 py-1.5 rounded cursor-pointer group"
                      style={{ backgroundColor: C.bg, border: `1px solid ${C.border}` }}
                    >
                      <span className="text-xs font-body flex-1" style={{ color: C.text }}>
                        {sd.name}
                      </span>
                      <button
                        onClick={() => loadSavedDeck(sd)}
                        className="text-xs font-display opacity-0 group-hover:opacity-100 transition-opacity"
                        style={{ color: factionMeta.color }}
                      >
                        Load
                      </button>
                      <button
                        onClick={() => { deckStorage.remove(sd.id); setSavedDecks(deckStorage.list()); }}
                        className="text-xs opacity-0 group-hover:opacity-100 transition-opacity"
                        style={{ color: C.muted }}
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Deck list */}
            <div>
              <p className="text-xs font-display uppercase tracking-widest mb-3" style={{ color: C.dim }}>
                {t('build.yourDeck')} ({deck.length}/{DECK_SIZE})
              </p>
              <div className="space-y-1 min-h-20">
                <AnimatePresence>
                  {deck.map((card, i) => (
                    <motion.div
                      key={`${card.id}-${i}`}
                      initial={{ opacity: 0, x: 8 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 8, height: 0 }}
                      className="px-2 py-2 rounded cursor-pointer group"
                      style={{
                        backgroundColor: C.bg,
                        border: `1px solid ${C.border}`,
                        borderLeft: `2px solid ${FACTION_COLORS[card.faction] ?? C.border}`,
                      }}
                      onClick={() => removeFromDeck(i)}
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className="w-5 h-5 rounded-full flex items-center justify-center text-xs font-display font-bold flex-shrink-0"
                          style={{ backgroundColor: '#1a237e22', border: '1px solid #3b82f6', color: '#60a5fa' }}
                        >
                          {card.cost}
                        </span>
                        <span className="text-xs font-body font-medium flex-1 leading-tight" style={{ color: C.text }}>
                          {card.name}
                        </span>
                        <span
                          className="text-xs font-display px-1 py-0.5 rounded flex-shrink-0"
                          style={{ backgroundColor: `${FACTION_COLORS[card.faction] ?? C.muted}22`, color: FACTION_COLORS[card.faction] ?? C.muted, fontSize: '9px' }}
                        >
                          {card.cardType === 'ITEM' ? '⚙' : '⚡'}
                        </span>
                        <span
                          className="text-xs opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0"
                          style={{ color: C.muted }}
                        >
                          ✕
                        </span>
                      </div>
                      <p
                        className="text-xs font-body leading-snug mt-1 line-clamp-1 pl-7"
                        style={{ color: C.muted, fontSize: '10px' }}
                      >
                        {card.description}
                      </p>
                    </motion.div>
                  ))}
                </AnimatePresence>
                {deck.length < DECK_SIZE && (
                  <div
                    className="text-xs font-display px-2 py-1.5 rounded text-center"
                    style={{ border: `1px dashed ${C.border}`, color: C.dim }}
                  >
                    {t('build.moreNeeded', { n: DECK_SIZE - deck.length })}
                  </div>
                )}
              </div>
            </div>

            {/* Deck name */}
            {address && (
              <div>
                <label className="text-xs font-display uppercase tracking-widest block mb-2" style={{ color: C.dim }}>
                  Deck Name
                </label>
                <input
                  value={deckName}
                  onChange={(e) => setDeckName(e.target.value)}
                  placeholder="My Deck"
                  className="w-full rounded-lg px-3 py-2 text-sm font-body focus:outline-none"
                  style={{ backgroundColor: C.bg, border: `1px solid ${C.border}`, color: C.text }}
                />
              </div>
            )}

            {/* Tactical prompt */}
            <div>
              <label
                className="text-xs font-display uppercase tracking-widest block mb-2"
                style={{ color: C.dim }}
              >
                Tactical Prompt
              </label>
              <textarea
                value={tacticalPrompt}
                onChange={(e) => setTacticalPrompt(e.target.value)}
                placeholder="Describe your strategy in plain language…"
                className="w-full h-28 rounded-lg p-3 text-sm font-body resize-none focus:outline-none"
                style={{
                  backgroundColor: C.bg,
                  border: `1px solid ${C.border}`,
                  color: C.text,
                }}
              />
            </div>

            {/* Wallet */}
            <div>
              <label
                className="text-xs font-display uppercase tracking-widest block mb-2"
                style={{ color: C.dim }}
              >
                Wallet Address
              </label>
              <input
                value={walletAddress}
                onChange={(e) => setWalletAddress(e.target.value)}
                placeholder="0x..."
                className="w-full rounded-lg px-3 py-2 text-sm font-display focus:outline-none"
                style={{
                  backgroundColor: C.bg,
                  border: `1px solid ${C.border}`,
                  color: C.text,
                }}
              />
            </div>
          </div>

          {/* Action buttons */}
          <div className="p-4 space-y-2" style={{ borderTop: `1px solid ${C.border}` }}>

            {/* Register On-Chain (primary, requires wallet) */}
            {address ? (
              <motion.button
                whileHover={{ scale: deckComplete ? 1.02 : 1 }}
                whileTap={{ scale: deckComplete ? 0.97 : 1 }}
                onClick={registerOnChain}
                disabled={!deckComplete || registering}
                className="w-full py-3 rounded font-display font-bold text-xs tracking-widest uppercase transition-all"
                style={
                  deckComplete && !registering
                    ? { backgroundColor: factionMeta.color, color: '#fff' }
                    : { backgroundColor: 'transparent', border: `1px solid ${C.border}`, color: C.dim }
                }
              >
                {registering ? 'Signing…' : registerResult ? '✓ Registered On-Chain' : '⛓ Register On-Chain'}
              </motion.button>
            ) : null}

            {/* Export deck.json (always available) */}
            <motion.button
              whileHover={{ scale: deckComplete ? 1.02 : 1 }}
              whileTap={{ scale: deckComplete ? 0.97 : 1 }}
              onClick={saveDeck}
              disabled={!deckComplete}
              className="w-full py-2 rounded font-display font-bold text-xs tracking-widest uppercase transition-all"
              style={
                deckComplete
                  ? { border: `1px solid ${C.text}`, color: C.text }
                  : { border: `1px solid ${C.border}`, color: C.dim }
              }
            >
              {saved ? '✓ Saved' : 'Export deck.json'}
            </motion.button>

            {/* Error message */}
            {chainError && (
              <p className="text-xs font-display text-center" style={{ color: '#cc0044' }}>
                {chainError}
              </p>
            )}

            {/* Registration result */}
            {registerResult && (
              <div
                className="rounded-lg p-3 space-y-1"
                style={{ backgroundColor: C.bg, border: `1px solid ${C.border}` }}
              >
                <p className="text-xs font-display uppercase tracking-widest mb-1" style={{ color: C.dim }}>
                  On-Chain Receipt
                </p>
                <div className="text-xs font-display break-all" style={{ color: C.text }}>
                  <span style={{ color: C.muted }}>Hash: </span>
                  {registerResult.deckHash.slice(0, 10)}…{registerResult.deckHash.slice(-6)}
                </div>
                <div className="text-xs font-display break-all" style={{ color: C.text }}>
                  <span style={{ color: C.muted }}>Tx: </span>
                  {registerResult.txHash.slice(0, 10)}…{registerResult.txHash.slice(-6)}
                </div>
              </div>
            )}

            {deckComplete && !address && (
              <p className="text-xs font-display text-center" style={{ color: C.dim }}>
                Connect wallet to register on-chain
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

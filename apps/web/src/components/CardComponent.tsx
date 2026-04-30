'use client';

import { useRef, useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import Image from 'next/image';
import type { CardDefinition, CardInstance } from '@neural-protocol/game-engine';
import { useI18n } from '@/lib/i18n';
import CARD_TRANSLATIONS from '@/data/card-translations';

interface Props {
  card: CardInstance | CardDefinition;
  size?: 'sm' | 'md' | 'lg';
  selected?: boolean;
  faceDown?: boolean;
  onClick?: () => void;
  showFull?: boolean;
  disableTooltip?: boolean;
}

const FACTION_STYLES: Record<string, { border: string; glow: string; text: string; bg: string }> = {
  CYPHER_LIVE: {
    border: 'border-cypher-500/50',
    glow: 'rgba(0,245,255,0.3)',
    text: '#00f5ff',
    bg: 'rgba(0,245,255,0.05)',
  },
  VOID_STREAMERS: {
    border: 'border-void-500/50',
    glow: 'rgba(255,0,102,0.3)',
    text: '#ff0066',
    bg: 'rgba(255,0,102,0.05)',
  },
  GENESIS_IDOLS: {
    border: 'border-genesis-500/50',
    glow: 'rgba(204,0,255,0.3)',
    text: '#cc00ff',
    bg: 'rgba(204,0,255,0.05)',
  },
  NEUTRAL: {
    border: 'border-muted/30',
    glow: 'rgba(100,100,150,0.2)',
    text: '#888',
    bg: 'rgba(100,100,150,0.05)',
  },
};

const RARITY_DOTS: Record<string, { color: string; label: string }> = {
  COMMON: { color: '#888', label: 'C' },
  UNCOMMON: { color: '#22c55e', label: 'U' },
  RARE: { color: '#3b82f6', label: 'R' },
  EPIC: { color: '#a855f7', label: 'E' },
  LEGENDARY: { color: '#f59e0b', label: 'L' },
};

const SIZES = {
  sm: { outer: 'w-20 h-28',  cost: 'w-5 h-5 text-xs',  name: 'text-xs', desc: 'hidden' },
  md: { outer: 'w-28 h-44',  cost: 'w-6 h-6 text-sm',  name: 'text-xs', desc: 'hidden' },
  lg: { outer: 'w-40 h-56',  cost: 'w-8 h-8 text-base', name: 'text-sm', desc: 'text-xs' },
};

const EFFECT_ICONS: Record<string, string> = {
  DAMAGE: '⚔', DAMAGE_EQ_HAND: '⚔', SELF_DAMAGE: '💀',
  SHIELD: '🛡', HEAL: '♥', FULL_HEAL: '♥',
  MANA_NOW: '◆', MANA_REFUND: '◆', MANA_CAP_BOOST: '◆+', MANA_BONUS: '◆+',
  DRAW: '✦', OPP_DISCARD: '✂', FORCED_DISCARD_SELF: '✂',
  EXTRA_PLAYS: '+▶', REFLECT_NEXT_ACTION: '↩', RANDOM_DMG_HEAL: '?',
};

function getPrimaryStats(effects: { type: string; value: number }[]): { icon: string; value: number }[] {
  const seen = new Set<string>();
  const out: { icon: string; value: number }[] = [];
  for (const eff of effects) {
    const icon = EFFECT_ICONS[eff.type];
    if (!icon || eff.value <= 0 || seen.has(icon)) continue;
    seen.add(icon);
    out.push({ icon, value: eff.value });
    if (out.length >= 2) break;
  }
  return out;
}

const FACTION_LABEL: Record<string, string> = {
  CYPHER_LIVE: '密碼女團',
  VOID_STREAMERS: '虛空實況主',
  GENESIS_IDOLS: '創世偶像',
  NEUTRAL: '中立',
};

const CARD_TYPE_ZH: Record<string, string> = {
  ACTION: '行動牌',
  ITEM: '裝備牌',
  LEADER: '領袖',
};

// ── Card art image with emoji fallback ────────────────────────────────────────

function CardArt({
  cardId,
  cardType,
  factionStyle,
  className,
  fill = false,
  objectPosition = 'top',
}: {
  cardId: string;
  cardType: string;
  factionStyle: { text: string; bg: string; glow: string };
  className?: string;
  fill?: boolean;
  objectPosition?: string;
}) {
  const [hasArt, setHasArt] = useState(true);
  const fallbackEmoji = cardType === 'LEADER' ? '👑' : cardType === 'ITEM' ? '🔧' : '⚡';

  if (!hasArt) {
    return (
      <div
        className={`flex items-center justify-center relative overflow-hidden ${className ?? ''}`}
        style={{ background: `linear-gradient(135deg, ${factionStyle.bg}, rgba(0,0,0,0.6))` }}
      >
        <div
          className="absolute inset-0"
          style={{ background: `radial-gradient(circle at center, ${factionStyle.text}22, transparent 70%)` }}
        />
        <span className="text-4xl select-none relative z-10">{fallbackEmoji}</span>
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden ${className ?? ''}`}>
      <Image
        src={`/cards/${cardId}.png`}
        alt={cardId}
        fill={fill}
        width={fill ? undefined : 160}
        height={fill ? undefined : 224}
        className="object-cover"
        style={{ objectPosition }}
        onError={() => setHasArt(false)}
        unoptimized
      />
    </div>
  );
}

// ── Tooltip popup ─────────────────────────────────────────────────────────────

function CardTooltip({ card, rect, locale }: { card: CardDefinition; rect: DOMRect; locale: string }) {
  const style = FACTION_STYLES[card.faction] ?? FACTION_STYLES['NEUTRAL']!;
  const rarity = RARITY_DOTS[card.rarity] ?? RARITY_DOTS['COMMON']!;
  const tr = CARD_TRANSLATIONS[card.id];
  const displayName = locale === 'zh-TW' && tr ? tr.nameZh : card.name;
  const displayDesc = locale === 'zh-TW' && tr ? tr.descZh : card.description;
  const displayType = locale === 'zh-TW' ? (CARD_TYPE_ZH[card.cardType] ?? card.cardType) : card.cardType;

  const TOOLTIP_W = 260;
  const TOOLTIP_H = 420;
  const GAP = 14;

  let x = rect.right + GAP;
  let y = rect.top;

  if (x + TOOLTIP_W > window.innerWidth - 16) {
    x = rect.left - TOOLTIP_W - GAP;
  }
  if (y + TOOLTIP_H > window.innerHeight - 16) {
    y = Math.max(8, window.innerHeight - TOOLTIP_H - 16);
  }

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9, y: 6 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.9, y: 6 }}
      transition={{ duration: 0.14, ease: 'easeOut' }}
      className="fixed z-[9999] rounded-xl overflow-hidden pointer-events-none"
      style={{
        left: x,
        top: y,
        width: TOOLTIP_W,
        backgroundColor: '#0b0b18',
        border: `1px solid ${style.text}44`,
        boxShadow: `0 0 40px ${style.glow}, 0 24px 48px rgba(0,0,0,0.9)`,
      }}
    >
      {/* Art area — shows real image or emoji fallback */}
      <div className="h-56 relative overflow-hidden">
        <CardArt
          cardId={card.id}
          cardType={card.cardType}
          factionStyle={style}
          className="w-full h-full"
          fill
          objectPosition="center 20%"
        />

        {/* Overlays always on top of art */}
        <div
          className="absolute top-2 left-2 w-8 h-8 rounded-full flex items-center justify-center font-display font-bold text-sm z-10"
          style={{ backgroundColor: '#1a237ecc', border: '1.5px solid #3b82f6', color: '#60a5fa' }}
        >
          {card.cost}
        </div>
        <div
          className="absolute bottom-2 left-2 px-2 py-0.5 rounded text-xs font-display z-10"
          style={{ backgroundColor: `${style.text}33`, color: style.text, backdropFilter: 'blur(4px)' }}
        >
          {displayType}
        </div>
        <div className="absolute top-2 right-2 flex items-center gap-1 z-10">
          <div className="w-2 h-2 rounded-full" style={{ backgroundColor: rarity.color }} />
          <span className="text-xs font-display" style={{ color: rarity.color }}>
            {rarity.label}
          </span>
        </div>
      </div>

      {/* Info */}
      <div className="p-3 space-y-2">
        <div>
          <div className="font-display font-bold text-sm" style={{ color: style.text }}>
            {displayName}
          </div>
          <div className="text-xs text-muted font-display tracking-wide">
            {FACTION_LABEL[card.faction] ?? card.faction}
          </div>
        </div>
        <div
          className="text-xs text-gray-400 leading-relaxed pt-2"
          style={{ borderTop: `1px solid ${style.text}22` }}
        >
          {displayDesc}
        </div>
      </div>

      <div className="h-0.5 w-full" style={{ backgroundColor: style.text, opacity: 0.5 }} />
    </motion.div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────

export default function CardComponent({
  card,
  size = 'md',
  selected = false,
  faceDown = false,
  onClick,
  showFull = false,
  disableTooltip = false,
}: Props) {
  const { locale } = useI18n();
  const def = 'definition' in card ? card.definition : card;
  const style = FACTION_STYLES[def.faction] ?? FACTION_STYLES['NEUTRAL']!;
  const rarity = RARITY_DOTS[def.rarity] ?? RARITY_DOTS['COMMON']!;
  const sz = SIZES[size];
  const tr = CARD_TRANSLATIONS[def.id];
  const displayName = locale === 'zh-TW' && tr ? tr.nameZh : def.name;

  const cardRef = useRef<HTMLDivElement>(null);
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [isMounted, setIsMounted] = useState(false);
  const [showTooltip, setShowTooltip] = useState(false);
  const [tooltipRect, setTooltipRect] = useState<DOMRect | null>(null);

  useEffect(() => {
    setIsMounted(true);
    return () => {
      if (hoverTimer.current) clearTimeout(hoverTimer.current);
    };
  }, []);

  const handleMouseEnter = useCallback(() => {
    if (disableTooltip) return;
    hoverTimer.current = setTimeout(() => {
      if (cardRef.current) {
        setTooltipRect(cardRef.current.getBoundingClientRect());
        setShowTooltip(true);
      }
    }, 500);
  }, [disableTooltip]);

  const handleMouseLeave = useCallback(() => {
    if (hoverTimer.current) {
      clearTimeout(hoverTimer.current);
      hoverTimer.current = null;
    }
    setShowTooltip(false);
  }, []);

  if (faceDown) {
    return (
      <motion.div
        className={`${sz.outer} rounded-lg border border-border bg-panel cursor-pointer flex-shrink-0 relative overflow-hidden`}
        whileHover={{ y: -4, scale: 1.05 }}
        onClick={onClick}
      >
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="text-muted text-2xl opacity-30">🂠</div>
        </div>
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'repeating-linear-gradient(45deg, transparent, transparent 4px, rgba(255,255,255,0.03) 4px, rgba(255,255,255,0.03) 8px)',
          }}
        />
      </motion.div>
    );
  }

  return (
    <>
      <motion.div
        ref={cardRef}
        className={`${sz.outer} rounded-lg border ${style.border} bg-panel cursor-pointer flex-shrink-0 relative overflow-hidden flex flex-col`}
        style={{
          backgroundColor: style.bg,
          boxShadow: selected
            ? `0 0 16px ${style.glow}, 0 0 0 1.5px ${style.text}`
            : 'none',
        }}
        whileHover={{
          y: -4,
          scale: 1.02,
          boxShadow: `0 8px 20px ${style.glow}66, 0 0 0 1px ${style.text}44`,
        }}
        whileTap={{ scale: 0.97 }}
        animate={{ y: selected ? -4 : 0 }}
        transition={{ duration: 0.15 }}
        onClick={onClick}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
      >
        {/* Mana cost bubble */}
        <div
          className={`absolute top-1.5 left-1.5 ${sz.cost} rounded-full flex items-center justify-center font-display font-bold z-10`}
          style={{ backgroundColor: '#1a237e', border: '1.5px solid #3b82f6', color: '#60a5fa' }}
        >
          {def.cost}
        </div>

        {/* Rarity dot */}
        <div
          className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full z-10"
          style={{ backgroundColor: rarity.color }}
          title={def.rarity}
        />

        {/* Card art */}
        <CardArt
          cardId={def.id}
          cardType={def.cardType}
          factionStyle={style}
          className="flex-1 w-full"
          fill
        />

        {/* Card name + stats — dark backdrop for legibility */}
        <div
          className="px-2 pt-1.5 pb-1"
          style={{ backgroundColor: 'rgba(0,0,0,0.60)' }}
        >
          <div className={`${sz.name} font-display font-bold leading-tight truncate`} style={{ color: style.text }}>
            {displayName}
          </div>
          {size === 'md' && (
            <div className="flex gap-2 mt-0.5 flex-wrap">
              {getPrimaryStats(def.effects).map(({ icon, value }, i) => (
                <span key={i} className="text-[10px] font-display" style={{ color: style.text, opacity: 0.85 }}>
                  {icon} {value}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Description — only in lg */}
        {size === 'lg' && (
          <div className={`px-2 pb-2 ${sz.desc} text-gray-500 leading-snug`}>
            {def.description.length > 60 && !showFull
              ? `${def.description.slice(0, 57)}…`
              : def.description}
          </div>
        )}

        {/* Faction stripe */}
        <div className="h-0.5 w-full" style={{ backgroundColor: style.text, opacity: 0.5 }} />
      </motion.div>

      {/* Tooltip portal */}
      {isMounted &&
        createPortal(
          <AnimatePresence>
            {showTooltip && tooltipRect && (
              <CardTooltip key="card-tooltip" card={def} rect={tooltipRect} locale={locale} />
            )}
          </AnimatePresence>,
          document.body,
        )}
    </>
  );
}

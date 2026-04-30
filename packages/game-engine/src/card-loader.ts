// ─── Load card definitions from the CSV database ─────────────────────────────
// Cards are stored in /data/cards.csv — edit that file to balance the game.

import { parse } from 'csv-parse/sync';
import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';
import type { CardDefinition, CardEffect, Faction, CardType, Rarity, EffectTrigger } from './types.js';

// ESM-safe __dirname shim
const _file = typeof __filename !== 'undefined' ? __filename : fileURLToPath(import.meta.url);
const _dir = path.dirname(_file);

interface CsvRow {
  id: string;
  name: string;
  faction: string;
  card_type: string;
  cost: string;
  rarity: string;
  drop_weight: string;
  effect_1_type: string;
  effect_1_value: string;
  effect_1_value2: string;
  effect_1_trigger: string;
  effect_1_condition: string;
  effect_2_type: string;
  effect_2_value: string;
  effect_2_value2: string;
  effect_2_trigger: string;
  effect_2_condition: string;
  description: string;
}

function parseEffect(
  type: string,
  value: string,
  value2: string,
  trigger: string,
  condition: string,
): CardEffect | null {
  if (!type || type.trim() === '') return null;
  return {
    type: type.trim(),
    value: parseFloat(value) || 0,
    value2: parseFloat(value2) || 0,
    trigger: (trigger.trim() as EffectTrigger) || 'ON_PLAY',
    condition: condition.trim(),
  };
}

function rowToDefinition(row: CsvRow): CardDefinition {
  const effects: CardEffect[] = [];

  const e1 = parseEffect(
    row.effect_1_type,
    row.effect_1_value,
    row.effect_1_value2,
    row.effect_1_trigger,
    row.effect_1_condition,
  );
  if (e1) effects.push(e1);

  const e2 = parseEffect(
    row.effect_2_type,
    row.effect_2_value,
    row.effect_2_value2,
    row.effect_2_trigger,
    row.effect_2_condition,
  );
  if (e2) effects.push(e2);

  return {
    id: row.id.trim(),
    name: row.name.trim(),
    faction: row.faction.trim() as Faction,
    cardType: row.card_type.trim() as CardType,
    cost: parseInt(row.cost, 10),
    rarity: row.rarity.trim() as Rarity,
    dropWeight: parseInt(row.drop_weight, 10) || 1,
    effects,
    description: row.description.trim(),
  };
}

// Module-level cache so we parse once per process
let _cache: Map<string, CardDefinition> | null = null;

export function loadCardDatabase(csvPath?: string): Map<string, CardDefinition> {
  if (_cache) return _cache;

  const resolved = csvPath ?? path.resolve(
    // Climb from packages/game-engine/src → packages/game-engine → packages → root → data
    path.join(_dir, '../../../../data/cards.csv'),
  );

  const raw = fs.readFileSync(resolved, 'utf-8');
  const rows: CsvRow[] = parse(raw, {
    columns: true,
    skip_empty_lines: true,
    trim: true,
  });

  _cache = new Map(rows.map((r) => [r.id.trim(), rowToDefinition(r)]));
  return _cache;
}

export function getCard(id: string, csvPath?: string): CardDefinition {
  const db = loadCardDatabase(csvPath);
  const card = db.get(id);
  if (!card) throw new Error(`Card definition not found: ${id}`);
  return card;
}

export function getAllCards(csvPath?: string): CardDefinition[] {
  return Array.from(loadCardDatabase(csvPath).values());
}

export function getCardsByFaction(faction: string, csvPath?: string): CardDefinition[] {
  return getAllCards(csvPath).filter((c) => c.faction === faction || c.faction === 'NEUTRAL');
}

// Invalidate cache (useful in tests)
export function resetCardCache(): void {
  _cache = null;
}

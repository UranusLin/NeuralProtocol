import { NextResponse } from 'next/server';
import * as fs from 'fs';
import * as path from 'path';
import { parse } from 'csv-parse/sync';

// Serve the card database as JSON for the deck builder frontend.
// Reads directly from /data/cards.csv at build/request time.

interface CsvRow {
  id: string;
  name: string;
  faction: string;
  card_type: string;
  cost: string;
  rarity: string;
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

export function GET() {
  try {
    // Resolve from apps/web → root → data/cards.csv
    const csvPath = path.resolve(process.cwd(), '../../data/cards.csv');
    const raw = fs.readFileSync(csvPath, 'utf-8');

    const rows: CsvRow[] = parse(raw, { columns: true, skip_empty_lines: true, trim: true });

    const cards = rows.map((row) => {
      const effects = [];
      if (row.effect_1_type?.trim()) {
        effects.push({
          type: row.effect_1_type.trim(),
          value: parseFloat(row.effect_1_value) || 0,
          value2: parseFloat(row.effect_1_value2) || 0,
          trigger: row.effect_1_trigger.trim() || 'ON_PLAY',
          condition: row.effect_1_condition.trim(),
        });
      }
      if (row.effect_2_type?.trim()) {
        effects.push({
          type: row.effect_2_type.trim(),
          value: parseFloat(row.effect_2_value) || 0,
          value2: parseFloat(row.effect_2_value2) || 0,
          trigger: row.effect_2_trigger.trim() || 'ON_PLAY',
          condition: row.effect_2_condition.trim(),
        });
      }
      return {
        id: row.id.trim(),
        name: row.name.trim(),
        faction: row.faction.trim(),
        cardType: row.card_type.trim(),
        cost: parseInt(row.cost, 10),
        rarity: row.rarity.trim(),
        effects,
        description: row.description.trim(),
      };
    });

    return NextResponse.json(cards, {
      headers: { 'Cache-Control': 'public, max-age=3600' },
    });
  } catch (err) {
    console.error('[/api/cards] Failed to load cards.csv:', err);
    return NextResponse.json([], { status: 200 });
  }
}

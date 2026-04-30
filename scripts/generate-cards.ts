#!/usr/bin/env tsx
// ─── Card art generator (Gemini) ──────────────────────────────────────────────
// Reads data/card_prompts.csv, generates images via Gemini API,
// saves PNG to apps/web/public/cards/{id}.png
//
// Usage:
//   GEMINI_API_KEY=AIza... pnpm generate-cards
//   GEMINI_API_KEY=AIza... pnpm generate-cards --filter cypher_leader
//   GEMINI_API_KEY=AIza... pnpm generate-cards --skip-existing
//   pnpm generate-cards:dry

import * as fs from 'fs';
import * as path from 'path';
import { parse } from 'csv-parse/sync';
import { GoogleGenAI } from '@google/genai';

// ── Config ─────────────────────────────────────────────────────────────────────

const ROOT        = path.resolve(__dirname, '..');
const PROMPTS_CSV = path.join(ROOT, 'data', 'card_prompts.csv');
const OUT_DIR     = path.join(ROOT, 'apps', 'web', 'public', 'cards');

const MODEL = 'gemini-3.1-flash-image-preview';

// Global style prefix — same for every card to keep visual consistency
// Target aesthetic: Arknights / Blue Archive operator portrait
const STYLE_PREFIX = [
  'arknights operator character art',
  'blue archive character illustration',
  'japanese mobile game 2D anime art',
  'clean cel shading, sharp linework',
  'expressive anime face and eyes',
  'single character portrait from waist up',
  'dynamic pose',
  // Unified background — every card shares this dark digital world
  'dark background with subtle digital hexagonal grid pattern',
  'faction-color neon rim lighting on character edges',
  'depth of field background blur, character in sharp focus',
  'masterpiece, best quality, highly detailed',
].join(', ');

// Global negative prefix
const NEGATIVE_PREFIX = [
  'worst quality, low quality, blurry, jpeg artifacts, deformed, ugly',
  'card frame, trading card border, card template, card ui overlay',
  'stat box, ATK number, DEF number, card text box, holographic foil',
  'yu-gi-oh card, magic the gathering card, full card render',
  'western cartoon, american comic style, 3d cgi, realistic photo, real person',
  'headless, faceless, no face, cropped head, multiple characters',
  'product concept art, object only, no character',
  'text, watermark, signature, logo',
  'nsfw, nude',
].join(', ');

// ── Types ──────────────────────────────────────────────────────────────────────

interface PromptRow {
  id: string;
  name: string;
  faction: string;
  style_base: string;
  image_prompt: string;
  negative_prompt: string;
  midjourney_suffix: string;
}

interface GenerateOptions {
  filter?: string;
  skipExisting: boolean;
  dryRun: boolean;
  concurrency: number;
}

// ── Helpers ────────────────────────────────────────────────────────────────────

function outPath(id: string): string {
  return path.join(OUT_DIR, `${id}.png`);
}

function buildPrompt(row: PromptRow): string {
  const parts = [
    STYLE_PREFIX,
    row.image_prompt,
  ];
  if (row.style_base) parts.push(row.style_base);
  return parts.join(', ');
}

function buildNegativePrompt(row: PromptRow): string {
  const parts = [NEGATIVE_PREFIX];
  if (row.negative_prompt) parts.push(row.negative_prompt);
  return parts.join(', ');
}

async function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

// ── Gemini image generation ────────────────────────────────────────────────────

async function generateViaGemini(
  row: PromptRow,
  ai: GoogleGenAI,
): Promise<Buffer> {
  const prompt = [
    buildPrompt(row),
    `Negative: ${buildNegativePrompt(row)}`,
  ].join('\n\n');

  const response = await ai.models.generateContent({
    model: MODEL,
    contents: prompt,
    config: {
      responseModalities: ['IMAGE'],
      imageConfig: {
        aspectRatio: '2:3',
      },
    } as Parameters<typeof ai.models.generateContent>[0]['config'],
  });

  const parts = response.candidates?.[0]?.content?.parts ?? [];
  for (const part of parts) {
    if (part.inlineData?.data) {
      return Buffer.from(part.inlineData.data, 'base64');
    }
  }

  throw new Error(`No image returned for card: ${row.id}`);
}

// ── Progress bar ───────────────────────────────────────────────────────────────

function logProgress(done: number, total: number, id: string, status: string) {
  const pct = Math.round((done / total) * 100);
  const filled = Math.floor(pct / 5);
  const bar = '█'.repeat(filled) + '░'.repeat(20 - filled);
  process.stdout.write(`\r[${bar}] ${pct}% (${done}/${total}) ${id} ${status}          `);
}

// ── Main ───────────────────────────────────────────────────────────────────────

async function main() {
  const args = process.argv.slice(2);
  const opts: GenerateOptions = {
    filter:       args.find((_, i) => args[i - 1] === '--filter'),
    skipExisting: args.includes('--skip-existing'),
    dryRun:       args.includes('--dry-run'),
    concurrency:  parseInt(args.find((_, i) => args[i - 1] === '--concurrency') ?? '3', 10),
  };

  const apiKey = process.env['GEMINI_API_KEY'];
  if (!apiKey && !opts.dryRun) {
    console.error('Error: set GEMINI_API_KEY env var');
    console.error('  export GEMINI_API_KEY=AIza...');
    process.exit(1);
  }

  const ai = apiKey ? new GoogleGenAI({ apiKey }) : null;

  fs.mkdirSync(OUT_DIR, { recursive: true });

  const csv = fs.readFileSync(PROMPTS_CSV, 'utf-8');
  let rows = parse(csv, { columns: true, skip_empty_lines: true }) as PromptRow[];

  if (opts.filter) {
    rows = rows.filter((r) => r.id.includes(opts.filter!));
    console.log(`\nFiltered to ${rows.length} cards matching "${opts.filter}"`);
  }

  if (opts.skipExisting) {
    const before = rows.length;
    rows = rows.filter((r) => !fs.existsSync(outPath(r.id)));
    console.log(`\nSkipping ${before - rows.length} already-generated cards`);
  }

  if (rows.length === 0) {
    console.log('\nNo cards to generate. Done.');
    return;
  }

  console.log(`\nGenerating ${rows.length} card images`);
  console.log(`  Model:       ${MODEL}`);
  console.log(`  Aspect:      2:3`);
  console.log(`  Output:      ${OUT_DIR}`);
  console.log(`  Concurrency: ${opts.concurrency}`);
  if (opts.dryRun) console.log('  DRY RUN — no API calls\n');
  console.log('');

  let done = 0;
  const errors: string[] = [];

  for (let i = 0; i < rows.length; i += opts.concurrency) {
    const batch = rows.slice(i, i + opts.concurrency);

    await Promise.all(
      batch.map(async (row) => {
        if (opts.dryRun) {
          console.log(`[DRY] ${row.id}`);
          console.log(`  prompt: ${buildPrompt(row).slice(0, 100)}…`);
          done++;
          return;
        }

        try {
          logProgress(done, rows.length, row.id, '⏳ generating…');
          const buf = await generateViaGemini(row, ai!);
          fs.writeFileSync(outPath(row.id), buf);
          done++;
          logProgress(done, rows.length, row.id, '✓');
        } catch (err) {
          done++;
          const msg = `${row.id}: ${err instanceof Error ? err.message : String(err)}`;
          errors.push(msg);
          logProgress(done, rows.length, row.id, '✗ ERROR');
        }

        // Small delay to avoid hitting rate limits
        await sleep(200);
      }),
    );
  }

  console.log('\n\n── Summary ──────────────────────────────');
  console.log(`  Generated: ${done - errors.length} / ${rows.length}`);
  if (errors.length > 0) {
    console.log(`  Errors (${errors.length}):`);
    errors.forEach((e) => console.log(`    ✗ ${e}`));
  } else {
    console.log('  All cards generated successfully ✓');
  }
  console.log(`  Output: ${OUT_DIR}`);
}

main().catch((e) => {
  console.error('\nFatal:', e);
  process.exit(1);
});

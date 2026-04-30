#!/usr/bin/env tsx
// ─── Icon generator (Gemini) ──────────────────────────────────────────────────
// Generates game logo + 3 faction emblems via Gemini API
// Output: apps/web/public/icons/{id}.png
//
// Usage:
//   GEMINI_API_KEY=AIza... pnpm generate-icons
//   GEMINI_API_KEY=AIza... pnpm generate-icons --skip-existing
//   GEMINI_API_KEY=AIza... pnpm generate-icons --filter cypher
//   pnpm generate-icons --dry-run

import * as fs from 'fs';
import * as path from 'path';
import { GoogleGenAI } from '@google/genai';

const ROOT    = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT, 'apps', 'web', 'public', 'icons');
const MODEL   = 'gemini-3.1-flash-image-preview';

// ── Icon definitions ───────────────────────────────────────────────────────────

const ICONS = [
  {
    id: 'game-logo',
    label: 'Neural Protocol — Game Logo',
    prompt: [
      'emblem logo design for a competitive card game called "Neural Protocol"',
      'central motif: a stylized neural network diagram fused with a holographic playing card',
      'the card face shows a faint anime VTuber silhouette behind circuit-board tracings',
      'glowing cyan and violet energy lines radiate outward from the center like synaptic sparks',
      'dark deep-space background, black and very dark navy',
      'the overall shape is a crest or badge — octagonal outer border with sharp angular corners',
      'clean vector-art aesthetic, flat shading with neon rim glow',
      'blockchain hexagonal grid texture subtly behind the emblem',
      'gold and white fine linework for the border frame',
      'no text, no letters, no words — pure iconographic emblem',
      'masterpiece, ultra sharp, highly detailed icon design',
    ].join(', '),
  },
  {
    id: 'faction-cypher',
    label: 'Cypher-Live — Faction Emblem',
    prompt: [
      'faction emblem for a defensive anime VTuber card game faction called Cypher-Live',
      'central motif: a crystalline hexagonal shield with zero-knowledge proof mathematical symbols etched inside',
      'glowing cyan (#00ccff) energy fills the shield face, pulsing with encryption circuit patterns',
      'layered nested shields behind the main shield, like defense in depth',
      'dark background, deep black with faint cyan hexagonal grid',
      'sharp angular outer frame, like a digital fortress crest',
      'small anime girl silhouette reflected in the shield surface (ghost-like, faint)',
      'clean flat vector art, cel-shaded with neon cyan glow and rim lighting',
      'no text, no letters — pure emblem / badge design',
      'masterpiece, ultra sharp, highly detailed icon design',
    ].join(', '),
  },
  {
    id: 'faction-void',
    label: 'Void-Streamers — Faction Emblem',
    prompt: [
      'faction emblem for a chaotic anime VTuber card game faction called Void-Streamers',
      'central motif: a jagged glitch-corrupted sword or blade split diagonally by digital static',
      'the blade is bisected by a horizontal VHS-style scan-line glitch effect',
      'crimson red (#cc0044) and deep black color scheme, with acid-red neon glow on edges',
      'surrounding the sword: fragments of a broken stream video UI — play buttons, buffering circles, error codes — all corrupted and dissolving',
      'dark void background with noise and static grain texture',
      'the outer frame is broken and irregular, as if the emblem is corrupting itself',
      'some pixels drop away at the edges like digital decay',
      'clean-meets-glitch art style: structured design being destroyed by entropy',
      'no text, no letters — pure emblem / badge design',
      'masterpiece, ultra sharp, highly detailed icon design',
    ].join(', '),
  },
  {
    id: 'faction-genesis',
    label: 'Genesis-Idols — Faction Emblem',
    prompt: [
      'faction emblem for a magical anime VTuber card game faction called Genesis-Idols',
      'central motif: a radiant magic circle / spell formation with flowing musical note symbols woven into the geometric pattern',
      'a perfect crystalline orb floats at the center, glowing with soft violet-gold light',
      'deep purple (#8800cc) and warm gold color scheme, with soft lavender luminescence',
      'DeFi protocol hexagonal nodes connected by light-threads form the outer ring of the circle',
      'small sparkle and star motifs scattered around the emblem like idol concert light effects',
      'dark cosmic background, deep space purple-black with faint star field',
      'the overall shape is a perfect circle crest — elegant, symmetrical, radiant',
      'ethereal idol-concert aesthetic fused with blockchain protocol geometry',
      'no text, no letters — pure emblem / badge design',
      'masterpiece, ultra sharp, highly detailed icon design',
    ].join(', '),
  },
];

// ── Gemini generation ──────────────────────────────────────────────────────────

async function generate(icon: typeof ICONS[0], ai: GoogleGenAI): Promise<Buffer> {
  const response = await ai.models.generateContent({
    model: MODEL,
    contents: `${icon.prompt}\n\nNegative: photorealistic, 3d render, text, watermark, signature, logo text, anime character portrait, multiple characters, low quality, blurry`,
    config: {
      responseModalities: ['IMAGE'],
      imageConfig: { aspectRatio: '1:1' },
    } as Parameters<typeof ai.models.generateContent>[0]['config'],
  });

  const parts = response.candidates?.[0]?.content?.parts ?? [];
  for (const part of parts) {
    if (part.inlineData?.data) return Buffer.from(part.inlineData.data, 'base64');
  }
  throw new Error(`No image returned for: ${icon.id}`);
}

// ── Main ───────────────────────────────────────────────────────────────────────

async function main() {
  const args = process.argv.slice(2);
  const dryRun       = args.includes('--dry-run');
  const skipExisting = args.includes('--skip-existing');
  const filter       = args.find((_, i) => args[i - 1] === '--filter');

  const apiKey = process.env['GEMINI_API_KEY'];
  if (!apiKey && !dryRun) {
    console.error('Error: set GEMINI_API_KEY env var');
    console.error('  export GEMINI_API_KEY=AIza...');
    process.exit(1);
  }

  const ai = apiKey ? new GoogleGenAI({ apiKey }) : null;
  fs.mkdirSync(OUT_DIR, { recursive: true });

  let targets = filter ? ICONS.filter((ic) => ic.id.includes(filter)) : [...ICONS];
  if (skipExisting) targets = targets.filter((ic) => !fs.existsSync(path.join(OUT_DIR, `${ic.id}.png`)));

  if (targets.length === 0) { console.log('Nothing to generate.'); return; }

  console.log(`\nGenerating ${targets.length} icon(s) → ${OUT_DIR}`);
  console.log(`Model: ${MODEL}  Aspect: 1:1\n`);

  for (const icon of targets) {
    if (dryRun) {
      console.log(`[DRY] ${icon.id} — ${icon.label}`);
      console.log(`      ${icon.prompt.slice(0, 120)}…\n`);
      continue;
    }
    process.stdout.write(`  ⏳ ${icon.label}… `);
    try {
      const buf = await generate(icon, ai!);
      fs.writeFileSync(path.join(OUT_DIR, `${icon.id}.png`), buf);
      console.log('✓');
    } catch (err) {
      console.log(`✗  ${err instanceof Error ? err.message : String(err)}`);
    }
    await new Promise((r) => setTimeout(r, 500));
  }

  console.log('\nDone.');
}

main().catch((e) => { console.error('\nFatal:', e); process.exit(1); });

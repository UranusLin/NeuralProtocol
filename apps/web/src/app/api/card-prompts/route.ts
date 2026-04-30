import { NextResponse } from 'next/server';
import * as fs from 'fs';
import * as path from 'path';
import { parse } from 'csv-parse/sync';

export function GET() {
  try {
    const csvPath = path.resolve(process.cwd(), '../../data/card_prompts.csv');
    const raw = fs.readFileSync(csvPath, 'utf-8');
    const rows = parse(raw, { columns: true, skip_empty_lines: true, trim: true });
    return NextResponse.json(rows, {
      headers: { 'Cache-Control': 'public, max-age=86400' },
    });
  } catch {
    return NextResponse.json([], { status: 200 });
  }
}

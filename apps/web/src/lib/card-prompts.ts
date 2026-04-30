// ─── Utility: fetch the image generation prompt for a given card ID ───────────
// Reads from /data/card_prompts.csv via the API route.
// Result is cached in module scope for the session.

let _cache: Map<string, string> | null = null;

interface PromptRow {
  id: string;
  image_prompt: string;
  negative_prompt: string;
  midjourney_suffix: string;
}

async function loadPromptCache(): Promise<Map<string, string>> {
  if (_cache) return _cache;
  const res = await fetch('/api/card-prompts');
  if (!res.ok) return new Map();
  const rows: PromptRow[] = await res.json();
  _cache = new Map(rows.map((r) => [r.id, r.image_prompt]));
  return _cache;
}

export async function getCardPrompt(cardId: string): Promise<string | null> {
  const cache = await loadPromptCache();
  return cache.get(cardId) ?? null;
}

// Returns the full Midjourney-ready prompt string
export async function getMidjourneyPrompt(cardId: string): Promise<string | null> {
  const res = await fetch('/api/card-prompts');
  if (!res.ok) return null;
  const rows: PromptRow[] = await res.json();
  const row = rows.find((r) => r.id === cardId);
  if (!row) return null;
  return `${row.image_prompt} ${row.midjourney_suffix}`;
}

// ─── Inference integration ─────────────────────────────────────────────────────
// Primary target: 0G Labs decentralized compute (OpenAI-compatible API)
// Fallback chain when no API key is set:
//   1. Any OpenAI-compatible endpoint (OpenAI, Anthropic proxy, Ollama, etc.)
//   2. Heuristic brain — no external service needed, works fully offline
//
// Set exactly ONE of these env vars to use LLM mode:
//   ZG_API_KEY + ZG_ENDPOINT   → 0G Labs (hackathon target)
//   OPENAI_API_KEY             → OpenAI GPT-4o
//   LOCAL_LLM_URL              → Ollama or any local OpenAI-compatible server
//
// If none are set, the heuristic brain runs automatically.

import OpenAI from 'openai';

interface DecisionRequest {
  gameStateJson: Record<string, unknown>;
  tacticalPrompt: string;
  legalMoves: LegalMove[];
}

export interface LegalMove {
  type: 'PLAY_CARD' | 'END_TURN';
  cardInstanceId?: string;
  cardName?: string;
  cardCost?: number;
  cardDescription?: string;
}

export interface AgentDecision {
  type: 'PLAY_CARD' | 'END_TURN';
  cardInstanceId?: string;
  reasoning: string;
}

// ─── Client factory ───────────────────────────────────────────────────────────

type InferenceMode = '0g' | 'openai' | 'local' | 'heuristic';

function detectMode(): InferenceMode {
  if (process.env['ZG_API_KEY']) return '0g';
  if (process.env['OPENAI_API_KEY']) return 'openai';
  if (process.env['LOCAL_LLM_URL']) return 'local';
  return 'heuristic';
}

function buildLLMClient(): { client: OpenAI; model: string } {
  const mode = detectMode();

  if (mode === '0g') {
    return {
      client: new OpenAI({
        apiKey: process.env['ZG_API_KEY']!,
        baseURL: process.env['ZG_ENDPOINT'] ?? 'https://api.0g.ai/v1',
      }),
      model: process.env['ZG_MODEL'] ?? 'meta-llama/Llama-3-8b-chat-hf',
    };
  }

  if (mode === 'openai') {
    return {
      client: new OpenAI({ apiKey: process.env['OPENAI_API_KEY']! }),
      model: process.env['OPENAI_MODEL'] ?? 'gpt-4o-mini',
    };
  }

  if (mode === 'local') {
    return {
      client: new OpenAI({
        apiKey: 'local',
        baseURL: process.env['LOCAL_LLM_URL']!,
      }),
      model: process.env['LOCAL_LLM_MODEL'] ?? 'llama3',
    };
  }

  throw new Error('No LLM client available — use heuristic mode');
}

// ─── System prompt ────────────────────────────────────────────────────────────

const SYSTEM_PROMPT = `You are an autonomous card-battle agent in a game called Neural Protocol.
Your goal is to defeat the opponent by reducing their HP to 0 before your own reaches 0.

Rules summary:
- Players start with 30 HP and Mana that increases by 1 each turn (capped at 10).
- Shield absorbs damage before HP. Fatigue deals escalating damage when deck is empty.
- Items (ITEM cards) stay in play and provide passive bonuses. Actions (ACTION cards) go to discard.
- 15-card decks; no reshuffling — manage your resources carefully.

You MUST respond with valid JSON matching this schema:
{
  "action": "PLAY_CARD" | "END_TURN",
  "cardInstanceId": "<string, only when action=PLAY_CARD>",
  "reasoning": "<one sentence explaining your decision>"
}

Do not output anything except the JSON object.`;

function formatLegalMoves(moves: LegalMove[]): string {
  return moves
    .map((m, i) => {
      if (m.type === 'END_TURN') return `${i}. END_TURN`;
      return `${i}. PLAY_CARD instanceId="${m.cardInstanceId}" name="${m.cardName}" cost=${m.cardCost} — ${m.cardDescription}`;
    })
    .join('\n');
}

// ─── Heuristic brain (no external service required) ───────────────────────────
// Strategy: greedily spend mana on the highest-cost playable card each action.
// Prioritise: damage cards when opponent is low, shield/heal when own HP is low.

function heuristicDecision(req: DecisionRequest): AgentDecision {
  const playable = req.legalMoves.filter((m) => m.type === 'PLAY_CARD');

  if (playable.length === 0) {
    return { type: 'END_TURN', reasoning: 'No playable cards — ending turn' };
  }

  const state = req.gameStateJson as {
    self?: { hp?: number; shield?: number };
    opponent?: { hp?: number };
  };
  const selfHp = state.self?.hp ?? 30;
  const oppHp = state.opponent?.hp ?? 30;

  // Sort: if opponent is low, prefer damage; if self is low, prefer heal/shield
  const scored = playable.map((m) => {
    const desc = (m.cardDescription ?? '').toLowerCase();
    const name = (m.cardName ?? '').toLowerCase();
    let score = m.cardCost ?? 0; // base: prefer high-cost cards (more impactful)

    if (oppHp <= 10) {
      if (desc.includes('damage') || name.includes('spike') || name.includes('strike')) score += 10;
    }
    if (selfHp <= 12) {
      if (desc.includes('heal') || desc.includes('shield')) score += 8;
    }
    return { move: m, score };
  });

  scored.sort((a, b) => b.score - a.score);
  const chosen = scored[0]!.move;

  return {
    type: 'PLAY_CARD',
    cardInstanceId: chosen.cardInstanceId,
    reasoning: `Heuristic: playing ${chosen.cardName} (cost ${chosen.cardCost}) — best value given game state`,
  };
}

// ─── LLM brain ────────────────────────────────────────────────────────────────

async function llmDecision(req: DecisionRequest): Promise<AgentDecision> {
  const { client, model } = buildLLMClient();

  const userContent = `
Current game state:
${JSON.stringify(req.gameStateJson, null, 2)}

Your tactical directive:
"${req.tacticalPrompt}"

Legal moves:
${formatLegalMoves(req.legalMoves)}

Choose the single best move and respond with JSON.
`.trim();

  const response = await client.chat.completions.create({
    model,
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: userContent },
    ],
    temperature: 0.3,
    max_tokens: 256,
    response_format: { type: 'json_object' },
  });

  const raw = response.choices[0]?.message.content ?? '{}';

  let parsed: { action?: string; cardInstanceId?: string; reasoning?: string };
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { type: 'END_TURN', reasoning: 'Parse failure — defaulting to END_TURN' };
  }

  if (parsed.action === 'PLAY_CARD' && parsed.cardInstanceId) {
    const valid = req.legalMoves.some(
      (m) => m.type === 'PLAY_CARD' && m.cardInstanceId === parsed.cardInstanceId,
    );
    if (!valid) {
      return { type: 'END_TURN', reasoning: 'Model chose invalid card — defaulting to END_TURN' };
    }
    return {
      type: 'PLAY_CARD',
      cardInstanceId: parsed.cardInstanceId,
      reasoning: parsed.reasoning ?? '',
    };
  }

  return { type: 'END_TURN', reasoning: parsed.reasoning ?? 'Ending turn' };
}

// ─── Main entry point ─────────────────────────────────────────────────────────

export async function queryDecision(req: DecisionRequest): Promise<AgentDecision> {
  const mode = detectMode();

  if (mode === 'heuristic') {
    // Small delay to simulate "thinking" and avoid instant moves
    await new Promise((r) => setTimeout(r, 400 + Math.random() * 600));
    return heuristicDecision(req);
  }

  try {
    return await llmDecision(req);
  } catch (err) {
    console.warn('[Brain] LLM call failed, falling back to heuristic:', (err as Error).message);
    return heuristicDecision(req);
  }
}

// ─── Build legal moves from player state ──────────────────────────────────────

export function buildLegalMoves(
  hand: Array<{ instanceId: string; definition: { id: string; name: string; cost: number; description: string } }>,
  currentMana: number,
  extraPlays: number,
  cardsPlayedThisTurn: number,
): LegalMove[] {
  const moves: LegalMove[] = [];

  for (const card of hand) {
    const isFree = extraPlays > 0 && cardsPlayedThisTurn > 0;
    if (isFree || card.definition.cost <= currentMana) {
      moves.push({
        type: 'PLAY_CARD',
        cardInstanceId: card.instanceId,
        cardName: card.definition.name,
        cardCost: card.definition.cost,
        cardDescription: card.definition.description,
      });
    }
  }

  moves.push({ type: 'END_TURN' });
  return moves;
}

// ─── Print active mode on startup ─────────────────────────────────────────────

export function logInferenceMode(): void {
  const mode = detectMode();
  const labels: Record<string, string> = {
    '0g': '0G Labs decentralized compute',
    openai: 'OpenAI API',
    local: `Local LLM (${process.env['LOCAL_LLM_URL']})`,
    heuristic: 'Heuristic (offline — no API key required)',
  };
  console.log(`[Brain] Inference mode: ${labels[mode]}`);
}

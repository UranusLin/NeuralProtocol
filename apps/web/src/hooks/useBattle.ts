'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import type { GameState, GameEvent } from '@neural-protocol/game-engine';

export type BattleConnectionState = 'DISCONNECTED' | 'CONNECTING' | 'CONNECTED' | 'ERROR';

export interface AgentStatus {
  nodeId: string;
  phase: string;
  gameId?: string;
  opponentNodeId?: string;
  currentTurn?: number;
}

export interface BattleState {
  connectionState: BattleConnectionState;
  agentStatus: AgentStatus | null;
  gameState: GameState | null;
  recentEvents: GameEvent[];
  decisionLog: Array<{ turn: number; reasoning: string; action: string }>;
  settlementTxHash: string | null;
  error: string | null;
}

const MAX_EVENTS = 50;
const MAX_DECISIONS = 20;

export function useBattle(wsUrl: string): BattleState {
  const [connectionState, setConnectionState] = useState<BattleConnectionState>('DISCONNECTED');
  const [agentStatus, setAgentStatus] = useState<AgentStatus | null>(null);
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [recentEvents, setRecentEvents] = useState<GameEvent[]>([]);
  const [decisionLog, setDecisionLog] = useState<Array<{ turn: number; reasoning: string; action: string }>>([]);
  const [settlementTxHash, setSettlementTxHash] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const connect = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) return;

    setConnectionState('CONNECTING');
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      setConnectionState('CONNECTED');
      setError(null);
    };

    ws.onclose = () => {
      setConnectionState('DISCONNECTED');
      wsRef.current = null;
      // Auto-reconnect after 3 seconds
      reconnectTimer.current = setTimeout(connect, 3000);
    };

    ws.onerror = () => {
      setError(`Cannot connect to agent at ${wsUrl}`);
      setConnectionState('ERROR');
    };

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data as string) as {
          type: string;
          [key: string]: unknown;
        };

        switch (msg.type) {
          case 'STATUS':
            setAgentStatus(msg.status as AgentStatus);
            break;

          case 'GAME_STATE':
            setGameState(msg.state as GameState);
            break;

          case 'GAME_EVENT': {
            const events = msg.events as GameEvent[];
            setRecentEvents((prev) => [...events, ...prev].slice(0, MAX_EVENTS));
            break;
          }

          case 'DECISION': {
            const d = msg.decision as { type: string; reasoning: string };
            setDecisionLog((prev) =>
              [
                {
                  turn: (gameState?.turn ?? 0),
                  reasoning: d.reasoning,
                  action: d.type,
                },
                ...prev,
              ].slice(0, MAX_DECISIONS),
            );
            break;
          }

          case 'SETTLEMENT':
            setSettlementTxHash(msg.txHash as string);
            break;

          case 'ERROR':
            setError(msg.message as string);
            break;
        }
      } catch {
        // Ignore malformed messages
      }
    };
  }, [wsUrl, gameState?.turn]);

  useEffect(() => {
    connect();
    return () => {
      if (reconnectTimer.current) clearTimeout(reconnectTimer.current);
      wsRef.current?.close();
    };
  }, [connect]);

  return {
    connectionState,
    agentStatus,
    gameState,
    recentEvents,
    decisionLog,
    settlementTxHash,
    error,
  };
}

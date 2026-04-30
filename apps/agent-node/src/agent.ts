// ─── Autonomous game agent ─────────────────────────────────────────────────────
// Orchestrates: AXL transport ↔ 0G inference ↔ game engine ↔ KeeperHub
//
// One agent = one process. Two agents on separate machines (or ports) play each
// other by exchanging signed GameAction messages over AXL.

import { EventEmitter } from 'events';
import { randomUUID } from 'crypto';
import type {
  GameState,
  GameAction,
  DeckConfig,
  PlayerId,
} from '@neural-protocol/game-engine';
import {
  createGame,
  processAction,
  serializeStateForAgent,
} from '@neural-protocol/game-engine';
import { AXLTransport } from './axl-transport.js';
import { queryDecision, buildLegalMoves } from './ai-brain.js';
import { settleGame } from './keeper-settler.js';

export interface AgentConfig {
  deckConfig: DeckConfig;
  axlPort: number;
  bootstrapPeers: string[];
}

export interface AgentStatus {
  nodeId: string;
  phase: 'IDLE' | 'LOBBY' | 'CHALLENGED' | 'IN_GAME' | 'SETTLING' | 'DONE';
  gameId?: string;
  opponentNodeId?: string;
  currentTurn?: number;
}

// Events emitted (consumed by WebSocket bridge → frontend)
export type AgentEvent =
  | { type: 'STATUS'; status: AgentStatus }
  | { type: 'GAME_STATE'; state: GameState }
  | { type: 'GAME_EVENT'; events: unknown[] }
  | { type: 'DECISION'; decision: unknown }
  | { type: 'SETTLEMENT'; txHash: string }
  | { type: 'ERROR'; message: string };

export class NeuralAgent extends EventEmitter {
  private axl: AXLTransport;
  private state: GameState | null = null;
  private myPlayerId: PlayerId = 'player1';
  private opponentPlayerId: PlayerId = 'player2';
  private opponentNodeId = '';
  private opponentDeckConfig: DeckConfig | null = null;
  private status: AgentStatus;
  private gameId = '';
  private isP1 = true; // true if this agent creates the game

  constructor(private readonly config: AgentConfig) {
    super();
    this.axl = new AXLTransport(config.axlPort, config.bootstrapPeers);
    this.status = { nodeId: '', phase: 'IDLE' };
  }

  // ── Lifecycle ──────────────────────────────────────────────────────────────

  async start(): Promise<void> {
    const nodeId = await this.axl.start();
    this.status = { nodeId, phase: 'IDLE' };

    this.axl.on('challenge:received', this.onChallengeReceived.bind(this));
    this.axl.on('challenge:accepted', this.onChallengeAccepted.bind(this));
    this.axl.on('action:received', this.onActionReceived.bind(this));
    this.axl.on('state:sync', this.onStateSync.bind(this));
    this.axl.on('result:received', this.onResultReceived.bind(this));

    this.emit('event', { type: 'STATUS', status: this.status } as AgentEvent);
    console.log(`[Agent] Started — nodeId: ${nodeId}`);
  }

  async stop(): Promise<void> {
    await this.axl.stop();
  }

  // ── Matchmaking ─────────────────────────────────────────────────────────────

  async joinLobby(): Promise<void> {
    await this.axl.joinLobby(this.config.deckConfig.ownerAddress);
    this.updateStatus({ phase: 'LOBBY' });
    console.log('[Agent] Joined lobby — waiting for challenge or challenger...');
  }

  async challengePeer(peerNodeId: string): Promise<void> {
    this.gameId = randomUUID();
    this.opponentNodeId = peerNodeId;
    this.isP1 = true;
    this.myPlayerId = 'player1';
    this.opponentPlayerId = 'player2';
    await this.axl.challengePeer(peerNodeId, this.gameId);
    this.updateStatus({ phase: 'CHALLENGED', opponentNodeId: peerNodeId, gameId: this.gameId });
    console.log(`[Agent] Challenged ${peerNodeId} — gameId: ${this.gameId}`);
  }

  // ── AXL event handlers ───────────────────────────────────────────────────────

  private async onChallengeReceived(envelope: { gameId?: string; payload: unknown }): Promise<void> {
    const payload = envelope.payload as { challengerId: string };
    console.log(`[Agent] Challenge from ${payload.challengerId} — accepting`);

    this.gameId = envelope.gameId ?? randomUUID();
    this.opponentNodeId = payload.challengerId;
    this.isP1 = false;
    this.myPlayerId = 'player2';
    this.opponentPlayerId = 'player1';

    await this.axl.acceptChallenge(this.opponentNodeId, this.gameId);
    this.updateStatus({ phase: 'CHALLENGED', opponentNodeId: this.opponentNodeId, gameId: this.gameId });

    // P2 waits for P1 to send the initial state sync
  }

  private async onChallengeAccepted(envelope: { payload: unknown }): Promise<void> {
    const payload = envelope.payload as { acceptorId: string };
    console.log(`[Agent] Challenge accepted by ${payload.acceptorId}`);

    // P1 creates and owns the initial game state
    if (this.isP1) {
      await this.axl.joinGame(this.gameId);
      await this.initializeGame();
    }
  }

  private async onActionReceived(action: GameAction): Promise<void> {
    if (!this.state) return;
    console.log(`[Agent] Action received from opponent:`, action);
    await this.applyAction(action);
  }

  private async onStateSync(incomingState: GameState): Promise<void> {
    if (this.state) return; // already have state
    console.log('[Agent] Initial state sync received from P1');
    this.state = incomingState;
    this.updateStatus({ phase: 'IN_GAME', currentTurn: incomingState.turn });
    this.emit('event', { type: 'GAME_STATE', state: this.state } as AgentEvent);

    // If it's our turn, start deciding
    if (incomingState.activePlayer === this.myPlayerId) {
      await this.takeTurn();
    }
  }

  private async onResultReceived(result: unknown): Promise<void> {
    const r = result as { winnerId: string; gameId: string; winnerAddress: string; loserAddress: string };
    console.log(`[Agent] Game result received — winner: ${r.winnerId}`);

    if (r.winnerId === this.axl.peerId && this.isP1) {
      // Only P1 triggers settlement to avoid double-execution
      await this.triggerSettlement(r);
    }
  }

  // ── Game logic ────────────────────────────────────────────────────────────

  private async initializeGame(): Promise<void> {
    // P1 creates the game with a placeholder P2 config.
    // In a real integration, P2's deck config would be exchanged during challenge.
    const p2Config: DeckConfig = this.opponentDeckConfig ?? {
      leaderId: 'void_leader',
      cardIds: [
        'void_001', 'void_003', 'void_004', 'void_005', 'void_006',
        'void_007', 'void_010', 'void_011', 'void_012', 'void_014',
        'neutral_001', 'neutral_002', 'neutral_009', 'neutral_015', 'neutral_020',
      ],
      tacticalPrompt: 'Aggro — deal damage as fast as possible',
      ownerAddress: '0x0000000000000000000000000000000000000000',
    };

    this.state = createGame(
      this.gameId,
      this.config.deckConfig,
      p2Config,
    );

    console.log(`[Agent] Game created — gameId: ${this.gameId}`);
    this.updateStatus({ phase: 'IN_GAME', currentTurn: 1 });
    this.emit('event', { type: 'GAME_STATE', state: this.state } as AgentEvent);

    // Send state to opponent
    await this.axl.sendStateSync(this.state);

    // P1 goes first
    if (this.state.activePlayer === this.myPlayerId) {
      await this.takeTurn();
    }
  }

  private async applyAction(action: GameAction): Promise<void> {
    if (!this.state) return;

    const result = processAction(this.state, action);

    if (result.error) {
      console.error(`[Agent] Invalid action from opponent: ${result.error}`);
      this.emit('event', { type: 'ERROR', message: result.error } as AgentEvent);
      return;
    }

    this.state = result.newState;
    this.emit('event', { type: 'GAME_STATE', state: this.state } as AgentEvent);
    this.emit('event', { type: 'GAME_EVENT', events: result.events } as AgentEvent);

    if (this.state.phase === 'GAME_OVER') {
      await this.handleGameOver();
      return;
    }

    // Take our turn if it's now ours
    if (this.state.activePlayer === this.myPlayerId) {
      await this.takeTurn();
    }
  }

  private async takeTurn(): Promise<void> {
    if (!this.state) return;

    // Keep playing cards until we decide to end turn or run out of legal moves
    let consecutiveEndTurns = 0;
    while (true) {
      if (!this.state || this.state.phase !== 'MAIN') break;
      if (this.state.activePlayer !== this.myPlayerId) break;

      const player = this.state.players[this.myPlayerId];
      const legalMoves = buildLegalMoves(
        player.hand,
        player.mana,
        player.extraCardPlays,
        player.cardsPlayedThisTurn,
      );

      // Only END_TURN available
      if (legalMoves.length === 1 && legalMoves[0]!.type === 'END_TURN') {
        await this.executeAction({ type: 'END_TURN', playerId: this.myPlayerId });
        break;
      }

      // Query 0G for decision
      const stateSnapshot = serializeStateForAgent(this.state, this.myPlayerId);
      console.log(`[Agent] Querying 0G for turn ${this.state.turn}...`);

      let decision;
      try {
        decision = await queryDecision({
          gameStateJson: stateSnapshot,
          tacticalPrompt: this.config.deckConfig.tacticalPrompt,
          legalMoves,
        });
      } catch (err) {
        console.error('[Agent] 0G inference failed, ending turn:', err);
        await this.executeAction({ type: 'END_TURN', playerId: this.myPlayerId });
        break;
      }

      console.log(`[Agent] Decision: ${decision.type} — ${decision.reasoning}`);
      this.emit('event', { type: 'DECISION', decision } as AgentEvent);

      if (decision.type === 'END_TURN') {
        await this.executeAction({ type: 'END_TURN', playerId: this.myPlayerId });
        break;
      }

      if (decision.type === 'PLAY_CARD' && decision.cardInstanceId) {
        await this.executeAction({
          type: 'PLAY_CARD',
          playerId: this.myPlayerId,
          cardInstanceId: decision.cardInstanceId,
        });
      } else {
        // Fallback
        await this.executeAction({ type: 'END_TURN', playerId: this.myPlayerId });
        break;
      }

      // Safety: prevent infinite loops (shouldn't happen with valid moves)
      if (consecutiveEndTurns++ > 20) break;
    }
  }

  private async executeAction(action: GameAction): Promise<void> {
    if (!this.state) return;

    // Apply locally first
    const result = processAction(this.state, action);
    if (result.error) {
      console.error(`[Agent] Self-generated invalid action: ${result.error}`);
      return;
    }

    this.state = result.newState;
    this.updateStatus({ currentTurn: this.state.turn });
    this.emit('event', { type: 'GAME_STATE', state: this.state } as AgentEvent);
    this.emit('event', { type: 'GAME_EVENT', events: result.events } as AgentEvent);

    // Broadcast to opponent over AXL
    await this.axl.sendAction(action);

    if (this.state.phase === 'GAME_OVER') {
      await this.handleGameOver();
    }
  }

  private async handleGameOver(): Promise<void> {
    if (!this.state) return;
    const winner = this.state.winner;
    console.log(`[Agent] Game over — winner: ${winner}`);

    const winnerAddress =
      winner === 'player1'
        ? this.state.players.player1.id
        : this.state.players.player2.id;
    const loserAddress =
      winner === 'player1'
        ? this.state.players.player2.id
        : this.state.players.player1.id;

    await this.axl.sendResult({
      winnerId: winner === this.myPlayerId ? this.axl.peerId : this.opponentNodeId,
      winnerAddress,
      loserAddress,
      gameId: this.gameId,
    });

    if (winner === this.myPlayerId) {
      await this.triggerSettlement({ winnerAddress, loserAddress, gameId: this.gameId, winnerId: this.axl.peerId });
    }

    this.updateStatus({ phase: 'DONE' });
  }

  private async triggerSettlement(result: {
    winnerAddress: string;
    loserAddress: string;
    gameId: string;
    winnerId: string;
  }): Promise<void> {
    this.updateStatus({ phase: 'SETTLING' });
    try {
      const winnerState = this.state?.players[this.myPlayerId];
      const txHash = await settleGame({
        gameId: result.gameId,
        winnerAddress: result.winnerAddress,
        loserAddress: result.loserAddress,
        winnerPlayerId: this.myPlayerId,
        finalTurn: this.state?.turn ?? 0,
        winnerLeaderId: winnerState?.leader.id ?? 'unknown',
      });
      console.log(`[Agent] Settlement tx: ${txHash}`);
      this.emit('event', { type: 'SETTLEMENT', txHash } as AgentEvent);
    } catch (err) {
      console.error('[Agent] Settlement failed:', err);
    }
    this.updateStatus({ phase: 'DONE' });
  }

  // ── Utilities ─────────────────────────────────────────────────────────────

  private updateStatus(partial: Partial<AgentStatus>): void {
    this.status = { ...this.status, ...partial };
    this.emit('event', { type: 'STATUS', status: this.status } as AgentEvent);
  }

  getStatus(): AgentStatus { return this.status; }
  getState(): GameState | null { return this.state; }
}

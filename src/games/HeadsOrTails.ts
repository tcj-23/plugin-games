/**
 * Heads or Tails Game Implementation
 *
 * A simple coin flip game for 2 players or solo play.
 * - 2 Player Mode: Both players vote on heads/tails before coin flips
 * - Solo Mode: Single player flips coin and gets a random result
 *
 * Game Flow:
 * Phase 1: Both players submit their choice (heads or tails)
 * Phase 2: Coin animation begins (stalls until both voted)
 * Phase 3: Result is revealed
 */

import { Game, type GameConfig, type GamePlayState, type ValidationResult } from '@/engine/Game'
import type { GameMove, ValidatedMove, GameResult } from '@/types/games'
import type { GameEvent } from '@/types/events'

type CoinFace = 'heads' | 'tails'

interface HeadsOrTailsState extends GamePlayState {
  phase: 1 | 2 | 3  // 1: voting, 2: flipping, 3: result
  player1Choice?: CoinFace
  player2Choice?: CoinFace
  coinResult?: CoinFace
  serverSeed?: string  // For deterministic outcome
}

/**
 * HeadsOrTails Game Class
 */
export class HeadsOrTails extends Game {
  private serverSeed: string = ''

  constructor() {
    const config: GameConfig = {
      id: 'coin',
      name: 'Heads or Tails',
      description: 'Flip a coin and guess the outcome',
      version: '1.0.0',
      minPlayers: 1,
      maxPlayers: 2,
      timeoutSeconds: 30,
    }
    super(config)
  }

  /**
   * Initialize game for new match
   */
  initialize(): void {
    this.state = {
      currentTurn: 'none',  // No turn concept in coin flip
      phase: 1,
      moves: [],
      metadata: {},
    } as HeadsOrTailsState

    // Generate server seed for deterministic outcome
    this.serverSeed = this.generateServerSeed()
    ;(this.state as HeadsOrTailsState).serverSeed = this.serverSeed
  }

  /**
   * Validate a move according to game rules
   * Move must be either 'heads' or 'tails'
   */
  validateMove(move: GameMove): ValidationResult {
    const state = this.state as HeadsOrTailsState

    // Game must be in voting phase (phase 1)
    if (state.phase !== 1) {
      return {
        isValid: false,
        error: 'Game is not in voting phase',
      }
    }

    // Check if player has already voted
    if (move.role === 'player1' && state.player1Choice !== undefined) {
      return {
        isValid: false,
        error: 'Player 1 has already voted',
      }
    }

    if (move.role === 'player2' && state.player2Choice !== undefined) {
      return {
        isValid: false,
        error: 'Player 2 has already voted',
      }
    }

    // Validate move data
    const choice = move.moveData.choice as CoinFace
    if (!choice || !['heads', 'tails'].includes(choice)) {
      return {
        isValid: false,
        error: 'Invalid choice. Must be "heads" or "tails"',
      }
    }

    return { isValid: true }
  }

  /**
   * Execute a validated move
   * Store player's choice and advance to phase 2 if both players have voted
   */
  executeMove(move: ValidatedMove): void {
    const state = this.state as HeadsOrTailsState
    const choice = move.moveData.choice as CoinFace

    if (move.role === 'player1') {
      state.player1Choice = choice
    } else {
      state.player2Choice = choice
    }

    // Record the move in history
    this.recordMove(move)

    // Check if both players have voted (or it's a solo game with one player)
    const bothVoted = state.player1Choice && state.player2Choice
    const soloGame = this.config.minPlayers === 1 && state.player2Choice !== undefined

    if (bothVoted || soloGame) {
      // Advance to phase 2 (flipping)
      state.phase = 2
    }
  }

  /**
   * Check if game has ended
   * Game ends after coin flip result is determined
   */
  isGameOver(): boolean {
    const state = this.state as HeadsOrTailsState
    return state.phase === 3
  }

  /**
   * Determine winner/result
   * Compares player choices with coin result
   */
  getResult(): GameResult {
    const state = this.state as HeadsOrTailsState

    if (!state.coinResult) {
      return 'aborted'
    }

    if (state.phase !== 3) {
      return 'aborted'
    }

    // In solo mode (player2Choice undefined), don't compare - just return the flip result
    if (state.player2Choice === undefined) {
      return 'draw'  // Solo player gets the result, not a win/loss
    }

    // Compare choices with coin result
    const player1Correct = state.player1Choice === state.coinResult
    const player2Correct = state.player2Choice === state.coinResult

    if (player1Correct && !player2Correct) {
      return 'player1_wins'
    }
    if (player2Correct && !player1Correct) {
      return 'player2_wins'
    }
    if (player1Correct && player2Correct) {
      return 'draw'
    }

    return 'draw'
  }

  /**
   * Get current game state serializable form
   */
  getState(): GamePlayState {
    return { ...this.state }
  }

  /**
   * Reconstruct game state from event log
   * Used for replays and verification
   */
  reconstructFromEvents(events: GameEvent[]): void {
    this.initialize()

    for (const event of events) {
      if (event.eventType === 'move_validated') {
        const moveData = event.payload as ValidatedMove
        this.executeMove(moveData)
      }
      if (event.eventType === 'game_won' || event.eventType === 'game_draw') {
        // Set coin result from event
        const state = this.state as HeadsOrTailsState
        const result = event.payload as { coinFace: CoinFace }
        state.coinResult = result.coinFace
        state.phase = 3
      }
    }
  }

  /**
   * Get valid moves for current position
   * In voting phase, 'heads' and 'tails' are valid
   */
  getAvailableMoves(): string[] {
    const state = this.state as HeadsOrTailsState

    if (state.phase !== 1) {
      return []
    }

    return ['heads', 'tails']
  }

  /**
   * Convert game state to JSON
   */
  toJSON(): Record<string, any> {
    return {
      config: this.config,
      state: this.state,
      serverSeed: this.serverSeed,
    }
  }

  /**
   * Restore game from serialized state
   */
  fromJSON(data: Record<string, any>): void {
    this.state = data.state as HeadsOrTailsState
    this.serverSeed = data.serverSeed || this.generateServerSeed()
  }

  /**
   * Reveal coin result
   * Called after both players have voted
   * Deterministic based on server seed
   */
  revealCoin(): CoinFace {
    const state = this.state as HeadsOrTailsState

    if (state.phase !== 2) {
      throw new Error('Cannot reveal coin in phase ' + state.phase)
    }

    // Deterministic outcome from seed
    const result = this.determineCoinResult()
    state.coinResult = result
    state.phase = 3

    return result
  }

  /**
   * Get the server-generated seed
   */
  getServerSeed(): string {
    return this.serverSeed
  }

  // ——————————————————————————————————————
  // Private helper methods
  // ——————————————————————————————————————

  /**
   * Generate server seed for deterministic outcomes
   */
  private generateServerSeed(): string {
    return Math.random().toString(36).substring(2, 10)
  }

  /**
   * Determine coin result based on server seed
   * Deterministic: same seed always produces same result
   */
  private determineCoinResult(): CoinFace {
    // Use server seed to deterministically choose heads or tails
    const seed = this.serverSeed
    const hash = this.simpleHash(seed)
    return hash % 2 === 0 ? 'heads' : 'tails'
  }

  /**
   * Simple hash function for deterministic outcome
   */
  private simpleHash(str: string): number {
    let hash = 0
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i)
      hash = (hash << 5) - hash + char
      hash = hash & hash  // Convert to 32-bit integer
    }
    return Math.abs(hash)
  }
}

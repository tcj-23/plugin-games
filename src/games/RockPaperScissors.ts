/**
 * Rock Paper Scissors Game Implementation
 *
 * A timing-based game for 2 players or solo play.
 * - 2 Player Mode: Both players submit choices simultaneously
 * - Solo Mode: Player chooses, CPU makes random selection
 *
 * Game Flow:
 * Phase 1: Both players submit their choice (rock/paper/scissors)
 * Phase 2: Reveal and determine winner
 * Phase 3: Display result
 *
 * Rules:
 * - Rock beats Scissors
 * - Scissors beats Paper
 * - Paper beats Rock
 */

import { Game, type GameConfig, type GamePlayState, type ValidationResult } from '@/engine/Game'
import type { GameMove, ValidatedMove, GameResult } from '@/types/games'
import type { GameEvent } from '@/types/events'

type Choice = 'rock' | 'paper' | 'scissors'

interface RockPaperScissorsState extends GamePlayState {
  phase: 1 | 2 | 3  // 1: choosing, 2: revealing, 3: result
  player1Choice?: Choice
  player2Choice?: Choice
  cpuChoice?: Choice
  serverSeed?: string  // For deterministic CPU moves
}

/**
 * RockPaperScissors Game Class
 */
export class RockPaperScissors extends Game {
  private serverSeed: string = ''

  constructor() {
    const config: GameConfig = {
      id: 'rps',
      name: 'Rock Paper Scissors',
      description: 'The classic. Beat your opponent.',
      version: '1.0.0',
      minPlayers: 1,
      maxPlayers: 2,
      timeoutSeconds: 15,
    }
    super(config)
  }

  /**
   * Initialize game for new match
   */
  initialize(): void {
    this.state = {
      currentTurn: 'none',
      phase: 1,
      moves: [],
      metadata: {},
    } as RockPaperScissorsState

    // Generate server seed for deterministic CPU moves
    this.serverSeed = this.generateServerSeed()
    ;(this.state as RockPaperScissorsState).serverSeed = this.serverSeed
  }

  /**
   * Validate a move according to game rules
   * Move must be one of: 'rock', 'paper', 'scissors'
   */
  validateMove(move: GameMove): ValidationResult {
    const state = this.state as RockPaperScissorsState

    // Game must be in choosing phase (phase 1)
    if (state.phase !== 1) {
      return {
        isValid: false,
        error: 'Game is not in choosing phase',
      }
    }

    // Check if player has already chosen
    if (move.role === 'player1' && state.player1Choice !== undefined) {
      return {
        isValid: false,
        error: 'Player 1 has already chosen',
      }
    }

    if (move.role === 'player2' && state.player2Choice !== undefined) {
      return {
        isValid: false,
        error: 'Player 2 has already chosen',
      }
    }

    // Validate move data
    const choice = move.moveData.choice as Choice
    if (!choice || !['rock', 'paper', 'scissors'].includes(choice)) {
      return {
        isValid: false,
        error: 'Invalid choice. Must be "rock", "paper", or "scissors"',
      }
    }

    return { isValid: true }
  }

  /**
   * Execute a move and update game state
   */
  executeMove(validatedMove: ValidatedMove): void {
    const state = this.state as RockPaperScissorsState
    const choice = validatedMove.moveData.choice as Choice

    if (validatedMove.role === 'player1') {
      state.player1Choice = choice
    } else {
      state.player2Choice = choice
    }

    // Check if both players have chosen
    if (state.player1Choice !== undefined && state.player2Choice !== undefined) {
      state.phase = 3  // Move directly to result phase
    }
  }

  /**
   * Check if game has ended
   */
  isGameOver(): boolean {
    const state = this.state as RockPaperScissorsState
    return state.phase === 3
  }

  /**
   * Determine game result
   */
  getResult(): GameResult {
    const state = this.state as RockPaperScissorsState

    if (state.phase !== 3) {
      return 'aborted'
    }

    const p1Choice = state.player1Choice
    const p2Choice = state.player2Choice

    if (!p1Choice || !p2Choice) {
      return 'aborted'
    }

    if (p1Choice === p2Choice) {
      return 'draw'
    }

    const p1Wins = this.winsAgainst(p1Choice, p2Choice)
    return p1Wins ? 'player1_wins' : 'player2_wins'
  }

  /**
   * Get current game state serializable form
   */
  getState(): GamePlayState {
    return { ...this.state }
  }

  /**
   * Reconstruct game state from event log
   */
  reconstructFromEvents(events: GameEvent[]): void {
    this.initialize()

    for (const event of events) {
      if (event.eventType === 'move_validated') {
        const moveData = event.payload as ValidatedMove
        this.executeMove(moveData)
      }
    }
  }

  /**
   * Get valid moves for current position
   */
  getAvailableMoves(): string[] {
    const state = this.state as RockPaperScissorsState

    if (state.phase !== 1) {
      return []
    }

    return ['rock', 'paper', 'scissors']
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
    this.state = data.state as RockPaperScissorsState
    this.serverSeed = data.serverSeed || this.generateServerSeed()
  }

  /**
   * Check if choice1 wins against choice2
   */
  private winsAgainst(choice1: Choice, choice2: Choice): boolean {
    const rules: Record<Choice, Choice> = {
      rock: 'scissors',
      scissors: 'paper',
      paper: 'rock',
    }
    return rules[choice1] === choice2
  }

  /**
   * For solo mode: generate CPU choice based on server seed
   */
  generateCPUChoice(): Choice {
    const choices: Choice[] = ['rock', 'paper', 'scissors']
    // Use server seed to deterministically pick a choice
    const seedValue = this.serverSeed.charCodeAt(0) % 3
    return choices[seedValue]
  }

  /**
   * For solo mode: automatically set CPU choice and proceed to result
   */
  executeForSolo(playerChoice: Choice): void {
    const state = this.state as RockPaperScissorsState

    if (state.phase !== 1) {
      throw new Error('Game is not in choosing phase')
    }

    state.player1Choice = playerChoice
    state.cpuChoice = this.generateCPUChoice()
    state.player2Choice = state.cpuChoice
    state.phase = 3
  }

  /**
   * Check if game is ready to reveal (both players have chosen)
   */
  isReadyToReveal(): boolean {
    const state = this.state as RockPaperScissorsState
    return (
      state.phase === 3 &&
      state.player1Choice !== undefined &&
      state.player2Choice !== undefined
    )
  }

  /**
   * Reset game for rematch
   */
  reset(): void {
    this.initialize()
  }

  /**
   * Generate server seed for deterministic outcomes
   */
  private generateServerSeed(): string {
    return Math.random().toString(36).substring(2, 10)
  }
}

/**
 * Game Context
 *
 * Provides game state and WebRTC data channel to components
 * Manages game instance, connection status, and move synchronization
 */

import { createContext, useContext, type ReactNode } from 'react'
import type { Game } from '@/engine/Game'
import type { GameResult } from '@/types/games'

export interface GameContextType {
  gameToken: string
  playerId: string
  gameInstance: Game | null
  dataChannel: RTCDataChannel | null
  connectionState: 'idle' | 'connecting' | 'connected' | 'disconnected' | 'error'
  playerRole: 'player1' | 'player2'
  opponentMove: Record<string, any> | null
  gameResult: GameResult | null
  playerMove: Record<string, any> | null
  isReady: boolean
  error: string | null
  submitMove: (move: Record<string, any>) => void
}

const GameContext = createContext<GameContextType | undefined>(undefined)

export function useGameContext(): GameContextType {
  const context = useContext(GameContext)
  if (!context) {
    throw new Error('useGameContext must be used within GameProvider')
  }
  return context
}

export interface GameProviderProps {
  children: ReactNode
  value: GameContextType
}

export function GameProvider({ children, value }: GameProviderProps) {
  return <GameContext.Provider value={value}>{children}</GameContext.Provider>
}

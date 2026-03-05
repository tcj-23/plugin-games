/**
 * useGameSync Hook
 *
 * Synchronizes game state between peers through RTCDataChannel
 * Handles move submission and event logging
 */

import React, { useState, useCallback, useEffect } from 'react'
import { EventEngine } from '@/engine/EventEngine'
import { Game } from '@/engine/Game'
import type { GameResult } from '@/types/games'
import { GameEventType } from '@/types/events'

export interface GameMoveMessage {
  type: 'move'
  gameToken: string
  playerId: string
  move: Record<string, any>
  timestamp: number
}

export interface GameSyncState {
  playerMove: Record<string, any> | null
  opponentMove: Record<string, any> | null
  gameResult: GameResult | null
  isReady: boolean
  error: string | null
}

export interface UseGameSyncOptions {
  gameToken: string
  playerId: string
  gameInstance: Game | null
  dataChannel: RTCDataChannel | null
  isInitiator: boolean
  onOpponentMove?: (move: Record<string, any>) => void
  onGameResult?: (result: GameResult) => void
  onError?: (error: Error) => void
}

export interface UseGameSyncReturn extends GameSyncState {
  submitMove: (move: Record<string, any>) => void
}

export function useGameSync(options: UseGameSyncOptions): UseGameSyncReturn {
  const {
    gameToken,
    playerId,
    gameInstance,
    dataChannel,
    onOpponentMove,
    onGameResult,
    onError,
  } = options

  const [syncState, setSyncState] = useState<GameSyncState>({
    playerMove: null,
    opponentMove: null,
    gameResult: null,
    isReady: dataChannel?.readyState === 'open',
    error: null,
  })

  // Setup event engine for this game
  const eventEngineRef = React.useRef(new EventEngine())

  // Handle incoming messages from opponent
  const handleDataChannelMessage = useCallback((messageStr: string) => {
    try {
      const message = JSON.parse(messageStr) as GameMoveMessage

      if (message.type === 'move' && message.gameToken === gameToken) {
        // Record event
        const event = EventEngine.createEvent(
          GameEventType.MOVE_VALIDATED,
          message.playerId,
          gameToken,
          { move: message.move },
        )

        eventEngineRef.current.addEvent(event)

        setSyncState(prev => ({
          ...prev,
          opponentMove: message.move,
        }))

        onOpponentMove?.(message.move)

        // Check if game is over
        if (gameInstance && gameInstance.isGameOver()) {
          const result = gameInstance.getResult()
          setSyncState(prev => ({
            ...prev,
            gameResult: result,
          }))
          onGameResult?.(result)
        }
      }
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err))
      setSyncState(prev => ({
        ...prev,
        error: error.message,
      }))
      onError?.(error)
    }
  }, [gameToken, gameInstance, onOpponentMove, onGameResult, onError])

  // Listen to data channel messages
  useEffect(() => {
    if (!dataChannel) return

    const handleMessage = (event: MessageEvent) => {
      handleDataChannelMessage(event.data as string)
    }

    dataChannel.addEventListener('message', handleMessage)

    return () => {
      dataChannel.removeEventListener('message', handleMessage)
    }
  }, [dataChannel, handleDataChannelMessage])

  // Track data channel readiness
  useEffect(() => {
    if (!dataChannel) {
      setSyncState(prev => ({ ...prev, isReady: false }))
      return
    }

    const handleOpen = () => {
      setSyncState(prev => ({ ...prev, isReady: true }))
    }

    const handleClose = () => {
      setSyncState(prev => ({ ...prev, isReady: false }))
    }

    dataChannel.addEventListener('open', handleOpen)
    dataChannel.addEventListener('close', handleClose)

    // Set initial state
    setSyncState(prev => ({
      ...prev,
      isReady: dataChannel.readyState === 'open',
    }))

    return () => {
      dataChannel.removeEventListener('open', handleOpen)
      dataChannel.removeEventListener('close', handleClose)
    }
  }, [dataChannel])

  // Submit player move
  const submitMove = useCallback((move: Record<string, any>) => {
    if (!dataChannel || dataChannel.readyState !== 'open') {
      const error = new Error('Data channel not ready')
      setSyncState(prev => ({
        ...prev,
        error: error.message,
      }))
      onError?.(error)
      return
    }

    try {
      // Record event locally
      const event = EventEngine.createEvent(
        GameEventType.MOVE_VALIDATED,
        playerId,
        gameToken,
        { move },
      )

      eventEngineRef.current.addEvent(event)

      // Update local state
      setSyncState(prev => ({
        ...prev,
        playerMove: move,
      }))

      // Send move to opponent
      const message: GameMoveMessage = {
        type: 'move',
        gameToken,
        playerId,
        move,
        timestamp: Date.now(),
      }

      dataChannel.send(JSON.stringify(message))
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err))
      setSyncState(prev => ({
        ...prev,
        error: error.message,
      }))
      onError?.(error)
    }
  }, [gameToken, playerId, dataChannel, onError])

  return {
    ...syncState,
    submitMove,
  }
}

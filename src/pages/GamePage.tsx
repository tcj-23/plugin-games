/**
 * Game Page
 *
 * Routes to the appropriate game component based on game type.
 * Solo mode: local game engine only (no networking).
 * Multiplayer: real WebRTC connection via useWebRTC + useGameSync hooks.
 */

import { useState, useEffect, useRef, useMemo, useCallback } from 'react'
import { useParams, useLocation } from 'react-router'
import { motion } from 'motion/react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { CoinFlipGame } from '@/components/games/CoinFlipGame'
import { RockPaperScissorsGame } from '@/components/games/RockPaperScissorsGame'
import { GameConnectionStatus } from '@/components/GameConnectionStatus'
import { useWebRTC } from '@/hooks/useWebRTC'
import { useGameSync } from '@/hooks/useGameSync'
import { createSignalingClient } from '@/networking/signalingClient'
import { getOrCreatePlayerId } from '@/utils/playerId'
import { fadeInAnimation } from '@/lib/animations'
import type { GameResult } from '@/types/games'

// Lazy-load game classes to avoid circular dependencies
let RockPaperScissors: any = null
let HeadsOrTails: any = null

const loadGameClasses = async () => {
  if (!RockPaperScissors) {
    const { RockPaperScissors: RPS } = await import('@/games/RockPaperScissors')
    RockPaperScissors = RPS
  }
  if (!HeadsOrTails) {
    const { HeadsOrTails: HOT } = await import('@/games/HeadsOrTails')
    HeadsOrTails = HOT
  }
}

interface GameStateManager {
  gameInstance: any
  playerChoice: string | null
  opponentChoice: string | null
  opponentReady: boolean
  isRevealing: boolean
  gameResult: GameResult | null
}

export function GamePage() {
  const { token, gameType } = useParams<{ token: string; gameType: string }>()
  const location = useLocation()

  // Derive isSoloMode and isCreator — persist in sessionStorage so page refresh works
  const isSoloMode = (() => {
    const fromState = (location.state as any)?.isSoloMode
    if (fromState !== undefined) {
      if (token) sessionStorage.setItem(`game:${token}:solo`, String(fromState))
      return !!fromState
    }
    return sessionStorage.getItem(`game:${token}:solo`) === 'true'
  })()

  const isCreator = (() => {
    const fromState = (location.state as any)?.isCreator
    if (fromState !== undefined) {
      if (token) sessionStorage.setItem(`game:${token}:creator`, String(fromState))
      return !!fromState
    }
    // Default to value from sessionStorage, fallback to false (not true!) to avoid both being initiator
    const stored = sessionStorage.getItem(`game:${token}:creator`)
    return stored === 'true'
  })()

  const [gameState, setGameState] = useState<GameStateManager>({
    gameInstance: null,
    playerChoice: null,
    opponentChoice: null,
    opponentReady: false,
    isRevealing: false,
    gameResult: null,
  })
  const [classesLoaded, setClassesLoaded] = useState(false)

  // Player & signaling (stable across renders)
  const playerId = useMemo(() => getOrCreatePlayerId(), [])
  const signalingClient = useMemo(() => createSignalingClient(playerId), [playerId])

  // ── Load game classes ───────────────────────────────────────
  useEffect(() => {
    loadGameClasses().then(() => setClassesLoaded(true))
  }, [])

  // ── Create game instance once classes are loaded ─────────────
  const gameInstanceRef = useRef<any>(null)

  useEffect(() => {
    if (!classesLoaded || !gameType) return
    if (gameInstanceRef.current) return // already created

    let instance: any = null
    if (gameType === 'rps' && RockPaperScissors) {
      instance = new RockPaperScissors()
      instance.initialize()
    } else if (gameType === 'coin' && HeadsOrTails) {
      instance = new HeadsOrTails()
      instance.initialize()
    }

    gameInstanceRef.current = instance
    setGameState(prev => ({ ...prev, gameInstance: instance }))
  }, [classesLoaded, gameType])

  // ── Multiplayer: opponent move handler ────────────────────────
  const handleOpponentMove = useCallback(
    (move: Record<string, any>) => {
      const game = gameInstanceRef.current
      if (!game) return

      const choice = move.choice as string

      setGameState(prev => ({ ...prev, opponentReady: true }))

      // Short delay before revealing
      setTimeout(() => {
        setGameState(prev => ({ ...prev, isRevealing: true }))

        setTimeout(() => {
          // Execute opponent's move in game engine
          if (gameType === 'rps') {
            game.executeMove({
              playerId: 'opponent',
              role: 'player2',
              moveData: { choice },
              timestamp: Date.now(),
              serverTimestamp: Date.now(),
              isValid: true,
            })

            const result = game.getResult()
            setGameState(prev => ({
              ...prev,
              isRevealing: false,
              opponentChoice: choice,
              gameResult: result,
            }))
          } else if (gameType === 'coin') {
            const coinResult = game.revealCoin?.() ?? choice
            const result = game.getResult()
            setGameState(prev => ({
              ...prev,
              isRevealing: false,
              opponentChoice: coinResult,
              gameResult: result,
            }))
          }
        }, 1200)
      }, 500)
    },
    [gameType],
  )

  // ── WebRTC hook (multiplayer only) ────────────────────────────
  const webrtc = useWebRTC({
    enabled: !isSoloMode,
    gameToken: token || '',
    playerId,
    isInitiator: isCreator,
    signalingClient,
    onDataChannelMessage: undefined, // handled by useGameSync
  })

  // ── Game sync hook (multiplayer only) ─────────────────────────
  const gameSync = useGameSync({
    gameToken: token || '',
    playerId,
    gameInstance: gameInstanceRef.current,
    dataChannel: isSoloMode ? null : webrtc.dataChannel,
    isInitiator: isCreator,
    onOpponentMove: isSoloMode ? undefined : handleOpponentMove,
  })

  // ── Solo mode: player move handler ────────────────────────────
  const handlePlayerMove = (choice: string) => {
    const game = gameInstanceRef.current
    if (!game) return

    setGameState(prev => ({ ...prev, playerChoice: choice }))

    if (isSoloMode) {
      handleSoloMove(choice)
    } else {
      // Multiplayer — send move via data channel, then execute locally
      game.executeMove({
        playerId,
        role: isCreator ? 'player1' : 'player2',
        moveData: { choice },
        timestamp: Date.now(),
        serverTimestamp: Date.now(),
        isValid: true,
      })

      gameSync.submitMove({ choice })
    }
  }

  // ── Solo move logic (unchanged from previous phases) ──────────
  const handleSoloMove = (choice: string) => {
    const game = gameInstanceRef.current
    if (!game) return

    if (gameType === 'coin') {
      game.executeMove({
        playerId: 'player-1',
        role: 'player1',
        moveData: { choice },
        timestamp: Date.now(),
        serverTimestamp: Date.now(),
        isValid: true,
      })
      game.executeMove({
        playerId: 'cpu',
        role: 'player2',
        moveData: { choice: choice === 'heads' ? 'tails' : 'heads' },
        timestamp: Date.now(),
        serverTimestamp: Date.now(),
        isValid: true,
      })

      setTimeout(() => {
        setGameState(prev => ({ ...prev, opponentReady: true }))
        setTimeout(() => {
          setGameState(prev => ({ ...prev, isRevealing: true }))
          setTimeout(() => {
            const coinResult = game.revealCoin()
            const result = game.getResult()
            setGameState(prev => ({
              ...prev,
              isRevealing: false,
              opponentChoice: coinResult,
              gameResult: result,
            }))
          }, 1800)
        }, 500)
      }, 800)
    } else if (gameType === 'rps') {
      setTimeout(() => {
        setGameState(prev => ({ ...prev, opponentReady: true }))
        setTimeout(() => {
          setGameState(prev => ({ ...prev, isRevealing: true }))
          setTimeout(() => {
            game.executeForSolo(choice as 'rock' | 'paper' | 'scissors')
            const cpuChoice = (game.getState() as any).player2Choice
            const result = game.getResult()
            setGameState(prev => ({
              ...prev,
              isRevealing: false,
              opponentChoice: cpuChoice,
              gameResult: result,
            }))
          }, 1200)
        }, 500)
      }, 800)
    }
  }

  // ── Loading state ─────────────────────────────────────────────
  if (!classesLoaded || !gameState.gameInstance) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Card className="p-8">
          <p className="text-muted-foreground">Loading game...</p>
        </Card>
      </div>
    )
  }

  const isHeadsOrTails = gameType === 'coin'
  const isRPS = gameType === 'rps'

  // Multiplayer: show connecting state until data channel is ready
  const isMultiplayerReady = isSoloMode || webrtc.connectionState === 'connected'

  return (
    <motion.div
      variants={fadeInAnimation}
      initial="initial"
      animate="animate"
      className="min-h-screen w-full bg-gradient-to-b from-background via-background to-purple-500/5"
    >
      {/* Top Navigation Bar */}
      <div className="border-b border-border/50 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="sm" onClick={() => window.history.back()}>
              ← Back
            </Button>
            <Badge variant="outline">{token}</Badge>
          </div>

          {isSoloMode ? (
            <Badge variant="outline" className="bg-blue-500/20 text-blue-700">
              Solo Mode
            </Badge>
          ) : (
            <GameConnectionStatus
              connectionState={webrtc.connectionState}
              opponentConnected={gameSync.isReady}
              error={webrtc.error?.message ?? null}
            />
          )}
        </div>
      </div>

      {/* Main Game Area */}
      <div className="flex items-center justify-center min-h-[calc(100vh-100px)] py-8">
        {/* Multiplayer connecting overlay */}
        {!isSoloMode && !isMultiplayerReady && (
          <Card className="p-8 text-center max-w-sm mx-auto">
            <motion.div
              animate={{ opacity: [0.5, 1, 0.5] }}
              transition={{ duration: 1.5, repeat: Infinity }}
              className="text-4xl mb-4"
            >
              🔗
            </motion.div>
            <h3 className="text-lg font-bold mb-2">Connecting...</h3>
            <p className="text-sm text-muted-foreground mb-4">
              {isCreator
                ? 'Waiting for your opponent to join. Share this token:'
                : 'Connecting to game session...'}
            </p>
            {isCreator && (
              <div className="p-3 rounded-lg bg-muted/50 border border-border mb-4">
                <p className="font-mono text-xl tracking-widest font-bold">{token}</p>
              </div>
            )}
            <GameConnectionStatus
              connectionState={webrtc.connectionState}
              opponentConnected={false}
              error={webrtc.error?.message ?? null}
            />
          </Card>
        )}

        {/* Game UI (visible when ready) */}
        {(isSoloMode || isMultiplayerReady) && (
          <>
            {isHeadsOrTails ? (
              <CoinFlipGame
                onMove={(choice: 'heads' | 'tails') => handlePlayerMove(choice)}
                isSoloMode={isSoloMode}
                opponentReady={gameState.opponentReady}
                gameResult={gameState.gameResult ?? undefined}
                isFlipping={gameState.isRevealing}
                coinResult={
                  gameState.opponentChoice as 'heads' | 'tails' | undefined
                }
              />
            ) : isRPS ? (
              <RockPaperScissorsGame
                onMove={(choice: 'rock' | 'paper' | 'scissors') =>
                  handlePlayerMove(choice)
                }
                isSoloMode={isSoloMode}
                opponentReady={gameState.opponentReady}
                gameResult={gameState.gameResult ?? undefined}
                playerChoice={
                  gameState.playerChoice as 'rock' | 'paper' | 'scissors' | undefined
                }
                opponentChoice={
                  gameState.opponentChoice as 'rock' | 'paper' | 'scissors' | undefined
                }
              />
            ) : (
              <Card className="p-8">
                <p className="text-muted-foreground text-center">
                  Game type "{gameType}" coming soon...
                </p>
              </Card>
            )}
          </>
        )}
      </div>
    </motion.div>
  )
}
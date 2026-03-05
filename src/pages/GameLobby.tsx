/**
 * Game Lobby Page
 *
 * Entry point for players:
 * - Create a new game
 * - Join an existing game with token
 * - Select game type (Heads or Tails, Rock Paper Scissors, etc.)
 */

import { useState } from 'react'
import { useNavigate } from 'react-router'
import { motion } from 'motion/react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { fadeInAnimation, slideUpAnimation, staggerContainerAnimation, staggerItemAnimation } from '@/lib/animations'
import { generateGameToken } from '@/utils/gameToken'
import { createSignalingClient } from '@/networking/signalingClient'
import { getOrCreatePlayerId } from '@/utils/playerId'
import type { GameType } from '@/types/games'

interface GameOption {
  id: GameType
  name: string
  description: string
  icon: string
  color: string
}

const AVAILABLE_GAMES: GameOption[] = [
  {
    id: 'coin',
    name: 'Heads or Tails',
    description: 'Flip a coin and guess the outcome. Perfect for decisions!',
    icon: '🪙',
    color: 'from-yellow-500 to-orange-500',
  },
  {
    id: 'rps',
    name: 'Rock Paper Scissors',
    description: 'The classic. Make your move and beat your opponent.',
    icon: '✂️',
    color: 'from-purple-500 to-pink-500',
  },
  {
    id: 'ttt',
    name: 'Tic Tac Toe',
    description: 'Strategy meets tactics. Get three in a row to win.',
    icon: '⭕',
    color: 'from-blue-500 to-cyan-500',
  },
]

type GameLobbyMode = 'select-game' | 'create-game' | 'join-game'

export function GameLobby() {
  const navigate = useNavigate()
  const [mode, setMode] = useState<GameLobbyMode>('select-game')
  const [selectedGame, setSelectedGame] = useState<GameType | null>(null)
  const [gameToken, setGameToken] = useState('')
  const [isSoloMode, setIsSoloMode] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const handleSelectGame = (gameId: GameType) => {
    setSelectedGame(gameId)
    setMode('create-game')
  }

  const handleCreateGame = async () => {
    if (!selectedGame) return
    setErrorMessage(null)

    if (isSoloMode) {
      // Solo mode — no API call needed, just generate a local token
      const token = generateGameToken()
      navigate(`/game/${token}/${selectedGame}`, {
        state: { isSoloMode: true, isCreator: true },
      })
      return
    }

    // Multiplayer — call signaling API
    setIsLoading(true)
    try {
      const playerId = getOrCreatePlayerId()
      const client = createSignalingClient(playerId)
      const { token } = await client.createGame(selectedGame)

      navigate(`/game/${token}/${selectedGame}`, {
        state: { isSoloMode: false, isCreator: true },
      })
    } catch (error) {
      console.error('Failed to create game:', error)
      setErrorMessage(error instanceof Error ? error.message : 'Failed to create game')
    } finally {
      setIsLoading(false)
    }
  }

  const handleJoinGame = async () => {
    if (!gameToken) return
    setErrorMessage(null)
    setIsLoading(true)

    try {
      const playerId = getOrCreatePlayerId()
      const client = createSignalingClient(playerId)
      const { gameType: serverGameType } = await client.joinGame(gameToken)

      navigate(`/game/${gameToken}/${serverGameType}`, {
        state: { isSoloMode: false, isCreator: false },
      })
    } catch (error) {
      console.error('Failed to join game:', error)
      setErrorMessage(error instanceof Error ? error.message : 'Failed to join game')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen w-full bg-gradient-to-b from-background via-background to-purple-500/5 px-4 py-8 sm:py-12">
      <div className="max-w-4xl mx-auto">
        {/* Hero Section */}
        <motion.div
          variants={fadeInAnimation}
          initial="initial"
          animate="animate"
          className="text-center mb-12"
        >
          <h1 className="text-5xl sm:text-6xl font-bold bg-gradient-to-r from-purple-600 via-pink-600 to-purple-600 dark:from-purple-400 dark:via-pink-400 dark:to-purple-400 bg-clip-text text-transparent mb-4">
            Let's Play Games
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Challenge a friend or play solo. Every game is beautifully animated and fair for all players.
          </p>
        </motion.div>

        {/* Mode Selection */}
        {mode === 'select-game' && (
          <motion.div
            variants={slideUpAnimation}
            initial="initial"
            animate="animate"
            transition={{ delay: 0.2 }}
            className="space-y-12"
          >
            {/* Game Selection Grid */}
            <motion.div
              variants={staggerContainerAnimation}
              initial="initial"
              animate="animate"
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
            >
              {AVAILABLE_GAMES.map((game) => (
                <motion.div key={game.id} variants={staggerItemAnimation}>
                  <button
                    onClick={() => handleSelectGame(game.id)}
                    className="w-full group"
                  >
                    <Card className="p-6 cursor-pointer h-full hover:shadow-lg transition-all duration-300 border border-border hover:border-purple-500/50 dark:hover:border-purple-400/50 backdrop-blur-sm">
                      <div className="flex flex-col items-center gap-4">
                        <div className={`text-5xl`}>{game.icon}</div>
                        <div className="text-center flex-1">
                          <h3 className="text-lg font-bold mb-2">{game.name}</h3>
                          <p className="text-sm text-muted-foreground line-clamp-2">{game.description}</p>
                        </div>
                        <Badge variant="outline" className="mt-2">
                          Play Now
                        </Badge>
                      </div>
                    </Card>
                  </button>
                </motion.div>
              ))}
            </motion.div>
          </motion.div>
        )}

        {/* Create or Join Game Mode */}
        {(mode === 'create-game' || mode === 'join-game') && selectedGame && (
          <motion.div
            variants={slideUpAnimation}
            initial="initial"
            animate="animate"
            className="max-w-md mx-auto"
          >
            {/* Back Button */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2 }}
              className="mb-6"
            >
              <Button
                variant="ghost"
                onClick={() => {
                  setMode('select-game')
                  setSelectedGame(null)
                  setGameToken('')
                  setIsSoloMode(false)
                }}
                className="gap-2"
              >
                ← Back to Games
              </Button>
            </motion.div>

            <Card className="p-6 sm:p-8 border border-purple-500/30 bg-gradient-to-br from-purple-500/5 via-transparent to-pink-500/5">
              <div className="text-center mb-8">
                <div className="text-4xl mb-3">
                  {AVAILABLE_GAMES.find((g) => g.id === selectedGame)?.icon}
                </div>
                <h2 className="text-2xl font-bold mb-2">
                  {AVAILABLE_GAMES.find((g) => g.id === selectedGame)?.name}
                </h2>
                <p className="text-sm text-muted-foreground">
                  {mode === 'create-game' ? 'Create a new game' : 'Join an existing game'}
                </p>
              </div>

              {/* Solo Mode Toggle */}
              <div className="mb-6 p-4 rounded-lg bg-muted/50 border border-border">
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isSoloMode}
                    onChange={(e) => setIsSoloMode(e.target.checked)}
                    className="rounded"
                  />
                  <div>
                    <p className="font-semibold">Solo Mode</p>
                    <p className="text-xs text-muted-foreground">
                      Play alone to make a decision
                    </p>
                  </div>
                </label>
              </div>

              {/* Create Game Section */}
              {mode === 'create-game' && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 }}
                  className="space-y-4"
                >
                  {!isSoloMode && (
                    <div className="p-3 rounded-lg bg-blue-500/10 border border-blue-500/30">
                      <p className="text-xs text-muted-foreground">
                        📋 A game token will be generated. Share it with your opponent to join.
                      </p>
                    </div>
                  )}

                  {errorMessage && (
                    <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30">
                      <p className="text-xs text-red-500">{errorMessage}</p>
                    </div>
                  )}

                  <Button
                    onClick={handleCreateGame}
                    disabled={isLoading}
                    size="lg"
                    className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
                  >
                    {isLoading ? 'Creating...' : isSoloMode ? 'Start Solo Game' : 'Create New Game'}
                  </Button>

                  {isSoloMode && (
                    <p className="text-xs text-center text-muted-foreground">
                      No opponent needed — just you and the game!
                    </p>
                  )}
                </motion.div>
              )}

              {/* Join Game Section */}
              {mode === 'join-game' && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 }}
                  className="space-y-4"
                >
                  <Input
                    placeholder="Enter game token..."
                    value={gameToken}
                    onChange={(e) => setGameToken(e.target.value.toUpperCase())}
                    className="text-center font-mono text-lg tracking-widest"
                    maxLength={8}
                  />

                  {errorMessage && (
                    <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30">
                      <p className="text-xs text-red-500">{errorMessage}</p>
                    </div>
                  )}

                  <Button
                    onClick={handleJoinGame}
                    disabled={!gameToken || gameToken.length !== 8 || isLoading}
                    size="lg"
                    className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
                  >
                    {isLoading ? 'Joining...' : 'Join Game'}
                  </Button>
                </motion.div>
              )}

              {/* Mode Tabs */}
              {(mode === 'create-game' || mode === 'join-game') && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.4 }}
                  className="mt-6 pt-6 border-t border-border flex gap-2 justify-center"
                >
                  <Button
                    variant={mode === 'create-game' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setMode('create-game')}
                    className={mode === 'create-game' ? 'bg-purple-600 hover:bg-purple-700' : ''}
                  >
                    Create
                  </Button>
                  <Button
                    variant={mode === 'join-game' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setMode('join-game')}
                    className={mode === 'join-game' ? 'bg-purple-600 hover:bg-purple-700' : ''}
                  >
                    Join
                  </Button>
                </motion.div>
              )}
            </Card>
          </motion.div>
        )}
      </div>
    </div>
  )
}

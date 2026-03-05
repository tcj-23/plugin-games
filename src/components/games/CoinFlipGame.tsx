/**
 * Heads or Tails Game Component
 *
 * Beautiful, animated 2-player or solo coin flip game.
 * Features:
 * - 3D coin flip animation
 * - Staggered choice button reveal
 * - Real-time opponent state sync
 * - Result celebration animation
 */

import { useState, useCallback, useEffect } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  coinFlipAnimation,
  coinLandAnimation,
  coinContainerEntrance,
  choiceButtonStagger,
  resultRevealAnimation,
  winnerCelebration,
} from '@/lib/animations'
import type { GameResult } from '@/types/games'

interface CoinFlipGameProps {
  onMove: (choice: 'heads' | 'tails') => void
  isSoloMode: boolean
  opponentReady?: boolean
  gameResult?: GameResult | undefined
  isFlipping?: boolean
  coinResult?: 'heads' | 'tails' | undefined
}

export function CoinFlipGame({
  onMove,
  isSoloMode,
  opponentReady = false,
  gameResult,
  isFlipping = false,
  coinResult,
}: CoinFlipGameProps) {
  const [playerChoice, setPlayerChoice] = useState<'heads' | 'tails' | null>(null)
  const [isChoiceSubmitted, setIsChoiceSubmitted] = useState(false)
  const [showResult, setShowResult] = useState(false)

  // Check if both players have voted (or solo mode)
  const canFlip = isSoloMode ? isChoiceSubmitted : isChoiceSubmitted && opponentReady

  // When flip is complete, show result
  useEffect(() => {
    if (isFlipping === false && coinResult) {
      setShowResult(true)
    }
  }, [isFlipping, coinResult])

  const handleChoice = useCallback(
    (choice: 'heads' | 'tails') => {
      if (isChoiceSubmitted) return

      setPlayerChoice(choice)
      setIsChoiceSubmitted(true)
      onMove(choice)
    },
    [isChoiceSubmitted, onMove],
  )

  const getResultMessage = () => {
    if (!gameResult) return ''

    if (isSoloMode) {
      return `The coin landed on ${coinResult?.toUpperCase()}`
    }

    switch (gameResult) {
      case 'player1_wins':
        return 'Player 1 Wins!'
      case 'player2_wins':
        return 'Player 2 Wins!'
      case 'draw':
        return 'Both Guessed Right!'
      case 'aborted':
        return 'Game Cancelled'
      default:
        return ''
    }
  }

  return (
    <div className="w-full max-w-2xl mx-auto px-4 py-8">
      {/* Title & Instructions */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="text-center mb-12"
      >
        <h1 className="text-4xl font-bold bg-gradient-to-r from-purple-500 to-pink-500 bg-clip-text text-transparent mb-2">
          Heads or Tails
        </h1>
        <p className="text-base text-muted-foreground">
          {isSoloMode
            ? 'Make a choice and flip the coin'
            : 'Both players choose, then the coin flips'}
        </p>
      </motion.div>

      {/* Player Status */}
      {!isSoloMode && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2, duration: 0.5 }}
          className="grid grid-cols-2 gap-4 mb-8"
        >
          {/* Player 1 Status */}
          <Card className="p-4 text-center border border-purple-500/30 bg-gradient-to-br from-purple-500/5 to-transparent">
            <p className="text-sm font-semibold text-muted-foreground mb-2">Player 1</p>
            <Badge variant={isChoiceSubmitted ? 'default' : 'secondary'} className="w-full justify-center">
              {isChoiceSubmitted ? 'Ready' : 'Waiting...'}
            </Badge>
          </Card>

          {/* Player 2 Status */}
          <Card className="p-4 text-center border border-pink-500/30 bg-gradient-to-br from-pink-500/5 to-transparent">
            <p className="text-sm font-semibold text-muted-foreground mb-2">Player 2</p>
            <Badge variant={opponentReady ? 'default' : 'secondary'} className="w-full justify-center">
              {opponentReady ? 'Ready' : 'Waiting...'}
            </Badge>
          </Card>
        </motion.div>
      )}

      {/* Coin Container */}
      <motion.div
        variants={coinContainerEntrance}
        initial="initial"
        animate="animate"
        className="flex justify-center mb-12"
      >
        <motion.div
          className="relative w-32 h-32 sm:w-40 sm:h-40"
          animate={isFlipping ? coinFlipAnimation.animate : coinLandAnimation.animate}
          transition={isFlipping ? coinFlipAnimation.transition : coinLandAnimation.transition}
          style={{
            perspective: '1000px',
          }}
        >
          {/* Coin Front (Heads) */}
          <motion.div
            className={`absolute inset-0 flex items-center justify-center rounded-full font-bold text-2xl sm:text-3xl
              ${
                (coinResult === 'heads' && showResult) || (!isFlipping && !coinResult)
                  ? 'bg-gradient-to-br from-yellow-300 via-yellow-200 to-yellow-400 text-yellow-900 shadow-lg'
                  : 'bg-gradient-to-br from-yellow-200 via-yellow-100 to-yellow-300 text-yellow-700'
              }
              border-4 border-yellow-500/50 backdrop-blur-sm
            `}
            style={{
              backfaceVisibility: 'hidden',
              transform: 'rotateY(0deg)',
            }}
          >
            <span>H</span>
          </motion.div>

          {/* Coin Back (Tails) */}
          <motion.div
            className={`absolute inset-0 flex items-center justify-center rounded-full font-bold text-2xl sm:text-3xl
              ${
                (coinResult === 'tails' && showResult) || (!isFlipping && !coinResult)
                  ? 'bg-gradient-to-br from-slate-400 via-slate-300 to-slate-500 text-slate-900 shadow-lg'
                  : 'bg-gradient-to-br from-slate-300 via-slate-200 to-slate-400 text-slate-700'
              }
              border-4 border-slate-500/50 backdrop-blur-sm
            `}
            style={{
              backfaceVisibility: 'hidden',
              transform: 'rotateY(180deg)',
            }}
          >
            <span>T</span>
          </motion.div>
        </motion.div>
      </motion.div>

      {/* Waiting Indicator */}
      <AnimatePresence>
        {!isChoiceSubmitted && (
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="text-center text-sm text-muted-foreground mb-8"
          >
            <motion.span
              animate={{
                opacity: [0.6, 1, 0.6],
              }}
              transition={{ duration: 1.5, repeat: Infinity }}
            >
              Make your choice...
            </motion.span>
          </motion.p>
        )}
      </AnimatePresence>

      {/* Choice Buttons */}
      <motion.div
        variants={choiceButtonStagger.container}
        initial="hidden"
        animate="visible"
        className="grid grid-cols-2 gap-3 sm:gap-4 mb-8"
      >
        {['heads', 'tails'].map((choice) => (
          <motion.div key={choice} variants={choiceButtonStagger.item}>
            <Button
              onClick={() => handleChoice(choice as 'heads' | 'tails')}
              disabled={isChoiceSubmitted || isFlipping}
              className={`w-full py-6 sm:py-7 font-bold text-base sm:text-lg transition-all
                ${
                  isChoiceSubmitted && playerChoice !== choice
                    ? 'opacity-50 cursor-not-allowed'
                    : playerChoice === choice
                      ? 'ring-2 ring-purple-500'
                      : ''
                }
              `}
              variant={playerChoice === choice ? 'default' : 'outline'}
            >
              <span className="capitalize">{choice}</span>
            </Button>
          </motion.div>
        ))}
      </motion.div>

      {/* Ready to Flip Message */}
      <AnimatePresence>
        {canFlip && !isFlipping && !showResult && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="text-center text-sm font-semibold text-purple-600 dark:text-purple-400 mb-4"
          >
            ✨ Ready to flip! ✨
          </motion.div>
        )}
      </AnimatePresence>

      {/* Waiting for Opponent */}
      <AnimatePresence>
        {!isSoloMode && isChoiceSubmitted && !opponentReady && !isFlipping && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="text-center"
          >
            <motion.p
              animate={{
                opacity: [0.6, 1, 0.6],
              }}
              transition={{ duration: 1.5, repeat: Infinity }}
              className="text-sm text-muted-foreground"
            >
              Waiting for opponent...
            </motion.p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Result Card */}
      <AnimatePresence>
        {showResult && gameResult && (
          <motion.div
            variants={resultRevealAnimation}
            initial="initial"
            animate="animate"
            exit={{ opacity: 0, scale: 0 }}
          >
            <Card className="mt-8 p-6 sm:p-8 border-2 border-purple-500/50 bg-gradient-to-br from-purple-500/10 via-pink-500/10 to-transparent">
              <motion.div
                variants={winnerCelebration}
                animate="animate"
                className="text-center"
              >
                <p className="text-2xl sm:text-3xl font-bold mb-4">{getResultMessage()}</p>

                {coinResult && (
                  <div className="mb-4 flex items-center justify-center gap-2">
                    <span className="text-5xl sm:text-6xl font-bold">
                      {coinResult === 'heads' ? '🪙' : '🪙'}
                    </span>
                    <p className="text-lg sm:text-xl font-semibold text-muted-foreground">
                      Landed on {coinResult}
                    </p>
                  </div>
                )}

                {!isSoloMode && (
                  <div className="grid grid-cols-2 gap-3 mt-4 text-sm">
                    <div className="p-2 rounded-lg bg-purple-500/20">
                      <p className="text-muted-foreground mb-1">Your Choice</p>
                      <p className="font-bold capitalize">{playerChoice}</p>
                    </div>
                    <div className="p-2 rounded-lg bg-pink-500/20">
                      <p className="text-muted-foreground mb-1">Opponent</p>
                      <p className="font-bold text-center">?</p>
                    </div>
                  </div>
                )}
              </motion.div>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

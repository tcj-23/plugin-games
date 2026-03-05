/**
 * Rock Paper Scissors Game Component
 *
 * Beautiful, animation-heavy 2-player or solo rock paper scissors game.
 * Features:
 * - Staggered choice button reveals with hover glow
 * - Dramatic choice throw animations
 * - CPU thinking indicator for solo mode
 * - Winner celebration with pulse effects
 * - Real-time opponent state sync
 * - Mobile-first responsive design
 */

import { useState, useCallback, useEffect } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  rpsChoiceButtonStagger,
  rpsChoiceButtonHover,
  rpsChoiceSelected,
  opponentChoiceThrow,
  cpuThinking,
  cpuChoiceReveal,
  rpsWinnerHighlight,
  rpsLoserFade,
  rpsResultReveal,
  rpsDrawCelebration,
  awaitingOpponentRPS,
} from '@/lib/animations'
import type { GameResult } from '@/types/games'

type Choice = 'rock' | 'paper' | 'scissors'

interface RockPaperScissorsGameProps {
  onMove: (choice: Choice) => void
  isSoloMode: boolean
  opponentReady?: boolean
  gameResult?: GameResult | undefined
  playerChoice?: Choice | undefined
  opponentChoice?: Choice | undefined
}

// Choice emojis and labels
const CHOICES: Record<Choice, { emoji: string; label: string }> = {
  rock: { emoji: '✊', label: 'Rock' },
  paper: { emoji: '✋', label: 'Paper' },
  scissors: { emoji: '✌️', label: 'Scissors' },
}

interface PlayerDisplayProps {
  choice?: Choice
  label: string
  isWinner?: boolean
  isLoser?: boolean
  isCpu?: boolean
  isThinking?: boolean
}

// Player display component
function PlayerDisplay({
  choice,
  label,
  isWinner = false,
  isLoser = false,
  isCpu = false,
  isThinking = false,
}: PlayerDisplayProps) {
  return (
    <div className="flex flex-col items-center gap-3">
      <div className="text-sm font-medium text-muted-foreground">{label}</div>

      <div className="h-24 w-24 sm:h-28 sm:w-28 flex items-center justify-center">
        <AnimatePresence mode="wait">
          {isThinking ? (
            <motion.div
              key="thinking"
              variants={cpuThinking}
              animate="animate"
              className="text-4xl sm:text-5xl opacity-60"
            >
              ⏳
            </motion.div>
          ) : choice ? (
            <motion.div
              key={choice}
              variants={isCpu ? cpuChoiceReveal : opponentChoiceThrow}
              initial="hidden"
              animate="visible"
              exit="exit"
              className={`text-6xl sm:text-7xl transition-all duration-300 ${
                isWinner ? 'drop-shadow-lg' : isLoser ? 'opacity-65' : ''
              }`}
            >
              {CHOICES[choice].emoji}
            </motion.div>
          ) : (
            <motion.div
              key="empty"
              animate="visible"
              initial="hidden"
              className="text-4xl sm:text-5xl text-muted-foreground/30"
            >
              ?
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {choice && (
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2 }}
          className="text-xs font-semibold text-muted-foreground"
        >
          {CHOICES[choice].label}
        </motion.div>
      )}
    </div>
  )
}

export function RockPaperScissorsGame({
  onMove,
  isSoloMode,
  opponentReady = false,
  gameResult,
  playerChoice,
  opponentChoice,
}: RockPaperScissorsGameProps) {
  const [selectedChoice, setSelectedChoice] = useState<Choice | null>(null)
  const [isSubmitted, setIsSubmitted] = useState(false)
  const [showResult, setShowResult] = useState(false)

  // Handle choice selection
  const handleChoice = useCallback(
    (choice: Choice) => {
      if (!isSubmitted) {
        setSelectedChoice(choice)
        setIsSubmitted(true)
        onMove(choice)
      }
    },
    [isSubmitted, onMove],
  )

  // Show result after delay
  useEffect(() => {
    if (gameResult && !showResult) {
      const timer = setTimeout(() => setShowResult(true), 1200)
      return () => clearTimeout(timer)
    }
  }, [gameResult, showResult])

  // Determine winner status for animations
  const isPlayerWinner = gameResult === 'player1_wins'
  const isOpponentWinner = gameResult === 'player2_wins'
  const isDraw = gameResult === 'draw'

  // Check if both players are ready
  const canReveal = isSoloMode ? isSubmitted : isSubmitted && opponentReady

  return (
    <div className="w-full h-full flex flex-col items-center justify-center gap-6 sm:gap-8 p-4">
      {/* Title */}
      <motion.h1
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-2xl sm:text-3xl font-bold"
      >
        Rock Paper Scissors
      </motion.h1>

      {/* Game Arena */}
      <div className="w-full max-w-2xl">
        {!canReveal ? (
          // Waiting state
          <Card className="p-6 sm:p-8 flex flex-col gap-6">
            <div className="text-center">
              <motion.p
                variants={awaitingOpponentRPS}
                animate="animate"
                className="text-sm text-muted-foreground font-medium"
              >
                {isSoloMode
                  ? isSubmitted
                    ? '🤔 CPU is choosing...'
                    : 'Make your choice'
                  : isSubmitted
                    ? 'Awaiting opponent...'
                    : 'Make your choice'}
              </motion.p>
            </div>

            {/* Choice Grid */}
            <motion.div
              variants={rpsChoiceButtonStagger.container}
              initial="hidden"
              animate="visible"
              className="grid grid-cols-3 gap-3 sm:gap-4"
            >
              {(Object.keys(CHOICES) as Choice[]).map((choice) => (
                <motion.div key={choice} variants={rpsChoiceButtonStagger.item}>
                  <motion.button
                    onClick={() => handleChoice(choice)}
                    disabled={isSubmitted}
                    variants={rpsChoiceButtonHover}
                    whileHover={!isSubmitted ? 'whileHover' : undefined}
                    whileTap={!isSubmitted ? 'whileTap' : undefined}
                    className={`
                      w-full aspect-square rounded-lg
                      flex flex-col items-center justify-center gap-1
                      transition-all duration-200
                      ${
                        isSubmitted
                          ? 'bg-secondary/50 text-secondary-foreground/50 cursor-not-allowed'
                          : selectedChoice === choice
                            ? 'bg-primary text-primary-foreground ring-2 ring-primary/50'
                            : 'bg-secondary hover:bg-secondary/80 text-secondary-foreground'
                      }
                    `}
                  >
                    <span className="text-3xl sm:text-4xl">
                      {CHOICES[choice].emoji}
                    </span>
                    <span className="text-xs sm:text-sm font-semibold">
                      {CHOICES[choice].label}
                    </span>
                  </motion.button>

                  {/* Selection confirmation animation */}
                  {selectedChoice === choice && isSubmitted && (
                    <motion.div
                      layoutId="selected-glow"
                      variants={rpsChoiceSelected}
                      animate="animate"
                      className="absolute inset-0 rounded-lg"
                    />
                  )}
                </motion.div>
              ))}
            </motion.div>

            {/* Status badges */}
            {!isSoloMode && (
              <div className="flex justify-between items-center text-xs">
                <Badge variant={isSubmitted ? 'default' : 'secondary'}>
                  {isSubmitted ? '✓ Ready' : 'Waiting for choice'}
                </Badge>
                <Badge variant={opponentReady ? 'default' : 'secondary'}>
                  {opponentReady ? '✓ Opponent Ready' : 'Opponent thinking'}
                </Badge>
              </div>
            )}
          </Card>
        ) : showResult ? (
          // Result display
          <Card className="p-6 sm:p-8 flex flex-col gap-8">
            <div className="grid grid-cols-2 gap-6 items-center">
              {/* Player side */}
              <motion.div
                variants={rpsLoserFade}
                animate={isOpponentWinner ? 'animate' : 'initial'}
                className={isPlayerWinner ? 'col-span-2 sm:col-span-1' : ''}
              >
                <motion.div
                  variants={isPlayerWinner ? rpsWinnerHighlight : {}}
                  animate={isPlayerWinner ? 'animate' : 'initial'}
                >
                  <PlayerDisplay
                    choice={playerChoice}
                    label="You"
                    isWinner={isPlayerWinner}
                    isLoser={isOpponentWinner}
                  />
                </motion.div>
              </motion.div>

              {/* Opponent side */}
              <motion.div
                variants={rpsLoserFade}
                animate={isPlayerWinner ? 'animate' : 'initial'}
                className={isOpponentWinner ? 'col-span-2 sm:col-span-1' : ''}
              >
                <motion.div
                  variants={isOpponentWinner ? rpsWinnerHighlight : {}}
                  animate={isOpponentWinner ? 'animate' : 'initial'}
                >
                  <PlayerDisplay
                    choice={opponentChoice}
                    label={isSoloMode ? 'CPU' : 'Opponent'}
                    isWinner={isOpponentWinner}
                    isLoser={isPlayerWinner}
                    isCpu={isSoloMode}
                  />
                </motion.div>
              </motion.div>
            </div>

            {/* Result text */}
            <motion.div
              variants={rpsResultReveal}
              initial="hidden"
              animate="visible"
              className="text-center py-4"
            >
              {isDraw ? (
                <motion.div
                  variants={rpsDrawCelebration}
                  animate="animate"
                  className="text-3xl sm:text-4xl font-bold text-amber-500"
                >
                  It's a Draw! 🤝
                </motion.div>
              ) : isPlayerWinner ? (
                <div>
                  <div className="text-3xl sm:text-4xl font-bold text-green-500 mb-2">
                    You Win! 🎉
                  </div>
                  <div className="text-sm text-muted-foreground">
                    {playerChoice} beats {opponentChoice}
                  </div>
                </div>
              ) : (
                <div>
                  <div className="text-3xl sm:text-4xl font-bold text-red-500 mb-2">
                    You Lost... 😔
                  </div>
                  <div className="text-sm text-muted-foreground">
                    {opponentChoice} beats {playerChoice}
                  </div>
                </div>
              )}
            </motion.div>

            {/* Play again button */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.6 }}
            >
              <Button
                onClick={() => {
                  setSelectedChoice(null)
                  setIsSubmitted(false)
                  setShowResult(false)
                }}
                className="w-full"
                size="lg"
              >
                Play Again
              </Button>
            </motion.div>
          </Card>
        ) : (
          // Reveal in progress
          <Card className="p-6 sm:p-8">
            <div className="grid grid-cols-2 gap-6 items-center">
              <PlayerDisplay
                choice={playerChoice}
                label="You"
              />
              <PlayerDisplay
                choice={opponentChoice}
                label={isSoloMode ? 'CPU' : 'Opponent'}
                isCpu={isSoloMode}
                isThinking={isSoloMode && !opponentChoice}
              />
            </div>
          </Card>
        )}
      </div>
    </div>
  )
}

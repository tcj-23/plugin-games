/**
 * Motion.js Animation Primitives
 * Reusable animation patterns for the portfolio
 */

// Fade in animation - simple opacity entrance
export const fadeInAnimation = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  transition: { duration: 0.6, ease: "easeOut" },
};

// Slide in from bottom - reveals content as it moves up
export const slideUpAnimation = {
  initial: { opacity: 0, y: 40 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.7, ease: "easeOut" },
};

// Slide in from left - horizontal entrance
export const slideInLeftAnimation = {
  initial: { opacity: 0, x: -60 },
  animate: { opacity: 1, x: 0 },
  transition: { duration: 0.7, ease: "easeOut" },
};

// Stagger container - for animating child elements with delay
export const staggerContainerAnimation = {
  animate: {
    transition: {
      staggerChildren: 0.1,
      delayChildren: 0.2,
    },
  },
};

// Staggered child item
export const staggerItemAnimation = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.5 },
};

// Scale entrance - emphasis on reveal
export const scaleInAnimation = {
  initial: { opacity: 0, scale: 0.95 },
  animate: { opacity: 1, scale: 1 },
  transition: { duration: 0.6, ease: "easeOut" },
};

// Hover elevation - projects, cards
export const hoverElevateAnimation = {
  whileHover: {
    y: -5,
    boxShadow: "0 20px 40px rgba(0, 0, 0, 0.3)",
  },
  transition: { duration: 0.3 },
};

// Scroll-triggered fade in (useInView compatible)
export const scrollFadeInAnimation = {
  initial: { opacity: 0 },
  whileInView: { opacity: 1 },
  transition: { duration: 0.8 },
  viewport: { once: true, margin: "-100px" },
};

// Parallax effect for hero images
export const parallaxAnimation = {
  initial: { y: 0 },
  whileInView: { y: -20 },
  transition: { duration: 1, type: "tween" },
  viewport: { once: false },
};

// Title entrance with character-level animation (cinematic)
export const titleCinematicAnimation = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  transition: {
    duration: 1,
    ease: "easeOut",
    staggerChildren: 0.05,
  },
};

// ——————————————————————————————————————
// Hero-specific animation presets
// ——————————————————————————————————————

/** Staggered character reveal (used by StaggeredText) */
export const heroCharVariants = {
  hidden: { opacity: 0, y: 30, filter: "blur(8px)" },
  visible: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { duration: 0.6, ease: "easeOut" },
  },
};

/** Hero content fade-out on deep scroll */
export const heroFadeOutRange = {
  input: [0, 0.85, 1],
  output: [1, 1, 0],
};

/** Node entrance animation */
export const heroNodeEntrance = {
  initial: { scale: 0, opacity: 0 },
  animate: { scale: 1 },
  transition: { duration: 1.2, ease: "easeOut" },
};

/** Scroll indicator bounce */
export const scrollIndicatorBounce = {
  animate: { y: [0, 8, 0] },
  transition: { duration: 1.8, repeat: Infinity, ease: "easeInOut" },
};

// ——————————————————————————————————————
// Phase 3: Section animation presets
// ——————————————————————————————————————

/** Stagger container for whileInView — children animate sequentially */
export const staggerContainerInView = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      when: "beforeChildren" as const,
      staggerChildren: 0.12,
      delayChildren: 0.1,
    },
  },
};

/** Stagger child — fade up with blur clear */
export const staggerChildFadeUp = {
  hidden: { opacity: 0, y: 30, filter: "blur(6px)" },
  visible: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: {
      default: { type: "spring" as const, visualDuration: 0.6, bounce: 0.15 },
      opacity: { duration: 0.5, ease: "easeOut" as const },
      filter: { duration: 0.5, ease: "easeOut" as const },
    },
  },
};

/** Stagger child — slide in from left */
export const staggerChildSlideLeft = {
  hidden: { opacity: 0, x: -40 },
  visible: {
    opacity: 1,
    x: 0,
    transition: {
      default: { type: "spring" as const, visualDuration: 0.6, bounce: 0.15 },
      opacity: { duration: 0.4, ease: "easeOut" as const },
    },
  },
};

/** Stagger child — scale reveal with glow */
export const staggerChildScaleIn = {
  hidden: { opacity: 0, scale: 0.85 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: {
      default: { type: "spring" as const, visualDuration: 0.5, bounce: 0.2 },
      opacity: { duration: 0.4, ease: "easeOut" as const },
    },
  },
};

/** Timeline node entrance — ping + scale */
export const timelineNodeEntrance = {
  hidden: { scale: 0, opacity: 0 },
  visible: {
    scale: 1,
    opacity: 1,
    transition: {
      type: "spring" as const,
      visualDuration: 0.6,
      bounce: 0.3,
    },
  },
};

/** Timeline connector line grow */
export const timelineLineGrow = {
  hidden: { scaleY: 0 },
  visible: {
    scaleY: 1,
    transition: {
      duration: 0.6,
      ease: "easeOut" as const,
    },
  },
};

/** Card hover with glow effect */
export const cardHoverGlow = {
  whileHover: {
    y: -6,
    boxShadow:
      "0 20px 60px rgba(34, 197, 94, 0.15), 0 8px 24px rgba(0, 0, 0, 0.3)",
    borderColor: "rgba(34, 197, 94, 0.4)",
  },
  transition: {
    type: "spring",
    visualDuration: 0.3,
    bounce: 0.2,
  },
};

// ——————————————————————————————————————
// About Section animation presets
// ——————————————————————————————————————

/** Timeline card entrance — slides up with scale and blur clear */
export const timelineCardEntrance = {
  hidden: { opacity: 0, y: 50, scale: 0.92, filter: "blur(8px)" },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    filter: "blur(0px)",
    transition: {
      default: { type: "spring" as const, visualDuration: 0.7, bounce: 0.18 },
      opacity: { duration: 0.5, ease: "easeOut" as const },
      filter: { duration: 0.6, ease: "easeOut" as const },
    },
  },
};

/** Timeline card entrance from left (desktop alternating) */
export const timelineCardFromLeft = {
  hidden: { opacity: 0, x: -60, scale: 0.92, filter: "blur(8px)" },
  visible: {
    opacity: 1,
    x: 0,
    scale: 1,
    filter: "blur(0px)",
    transition: {
      default: { type: "spring" as const, visualDuration: 0.7, bounce: 0.18 },
      opacity: { duration: 0.5, ease: "easeOut" as const },
      filter: { duration: 0.6, ease: "easeOut" as const },
    },
  },
};

/** Timeline card entrance from right (desktop alternating) */
export const timelineCardFromRight = {
  hidden: { opacity: 0, x: 60, scale: 0.92, filter: "blur(8px)" },
  visible: {
    opacity: 1,
    x: 0,
    scale: 1,
    filter: "blur(0px)",
    transition: {
      default: { type: "spring" as const, visualDuration: 0.7, bounce: 0.18 },
      opacity: { duration: 0.5, ease: "easeOut" as const },
      filter: { duration: 0.6, ease: "easeOut" as const },
    },
  },
};

/** Narrative section entrance — gentle float up with opacity */
export const narrativeEntrance = {
  hidden: { opacity: 0, y: 40, filter: "blur(6px)" },
  visible: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: {
      default: { type: "spring" as const, visualDuration: 0.8, bounce: 0.1 },
      opacity: { duration: 0.7, ease: "easeOut" as const },
      filter: { duration: 0.6, ease: "easeOut" as const },
    },
  },
};

/** Stagger container for about section — slower cadence for dramatic feel */
export const aboutStaggerContainer = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      when: "beforeChildren" as const,
      staggerChildren: 0.2,
      delayChildren: 0.15,
    },
  },
};

// ——————————————————————————————————————
// Heads or Tails game animations
// ——————————————————————————————————————

/** Coin flip 3D rotation - spinning animation */
export const coinFlipAnimation = {
  animate: {
    rotateY: [0, 360 * 3],    // Triple spin for dramatic effect
    rotateX: [-20, 0],          // Perspective tilt
  },
  transition: {
    duration: 1.8,
    ease: "easeInOut" as const,
  },
};

/** Coin landing - bounce and settle effect */
export const coinLandAnimation = {
  animate: {
    scale: [1, 1.1, 1],
    y: [0, -10, 0],
  },
  transition: {
    delay: 1.8,
    duration: 0.6,
    ease: "easeOut" as const,
  },
};

/** Coin container entrance - fade and scale in */
export const coinContainerEntrance = {
  initial: { opacity: 0, scale: 0.8 },
  animate: { opacity: 1, scale: 1 },
  transition: { duration: 0.5, ease: "easeOut" as const },
};

/** Choice button stagger - reveal buttons sequentially */
export const choiceButtonStagger = {
  container: {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.15,
        delayChildren: 0.3,
      },
    },
  },
  item: {
    hidden: { opacity: 0, y: 20, scale: 0.95 },
    visible: {
      opacity: 1,
      y: 0,
      scale: 1,
      transition: {
        type: "spring" as const,
        visualDuration: 0.4,
        bounce: 0.3,
      },
    },
  },
};

/** Choice button click - glow and scale feedback */
export const choiceButtonClick = {
  whileHover: {
    scale: 1.05,
    boxShadow: "0 0 20px rgba(168, 85, 247, 0.6)",
  },
  whileTap: {
    scale: 0.98,
  },
  transition: { type: "spring" as const, visualDuration: 0.2, bounce: 0.4 },
};

/** Result reveal - celebration animation with scale and spin */
export const resultRevealAnimation = {
  initial: { opacity: 0, scale: 0, rotate: -180 },
  animate: { opacity: 1, scale: 1, rotate: 0 },
  transition: {
    type: "spring" as const,
    visualDuration: 0.6,
    bounce: 0.5,
  },
};

/** Winner celebration - pulse and glow effect */
export const winnerCelebration = {
  animate: {
    scale: [1, 1.15, 1],
    boxShadow: [
      "0 0 0 0 rgba(34, 197, 94, 0.7)",
      "0 0 0 40px rgba(34, 197, 94, 0)",
    ],
  },
  transition: {
    duration: 1.2,
    repeat: Infinity,
    repeatDelay: 0.5,
  },
};

/** Waiting for opponent - subtle pulsing indicator */
export const waitingIndicator = {
  animate: {
    opacity: [0.6, 1, 0.6],
  },
  transition: {
    duration: 1.5,
    repeat: Infinity,
    ease: "easeInOut" as const,
  },
};

/** Coin disable state - desaturate and dim */
export const coinDisabledState = {
  opacity: 0.5,
  filter: "grayscale(1)",
};
// ——————————————————————————————————————
// Rock Paper Scissors game animations
// ——————————————————————————————————————

/** Choice button stagger - reveal buttons sequentially with scale */
export const rpsChoiceButtonStagger = {
  container: {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.12,
        delayChildren: 0.1,
      },
    },
  },
  item: {
    hidden: { opacity: 0, y: 30, scale: 0.85 },
    visible: {
      opacity: 1,
      y: 0,
      scale: 1,
      transition: {
        type: "spring" as const,
        visualDuration: 0.5,
        bounce: 0.35,
      },
    },
  },
};

/** Choice button hover - glow and scale effect */
export const rpsChoiceButtonHover = {
  whileHover: {
    scale: 1.08,
    boxShadow: "0 0 30px rgba(168, 85, 247, 0.8), 0 0 60px rgba(168, 85, 247, 0.4)",
  },
  whileTap: {
    scale: 0.96,
  },
  transition: { type: "spring" as const, visualDuration: 0.25, bounce: 0.5 },
};

/** Choice selection lock - button locks in place with confidence */
export const rpsChoiceSelected = {
  animate: {
    scale: [1, 1.12, 1],
    boxShadow: [
      "0 0 0 0 rgba(34, 197, 94, 0)",
      "0 0 40px 20px rgba(34, 197, 94, 0.6)",
      "0 0 0 0 rgba(34, 197, 94, 0)",
    ],
  },
  transition: {
    duration: 0.6,
    ease: "easeOut" as const,
  },
};

/** Player choice throw - animated toss towards center */
export const playerChoiceThrow = {
  hidden: { opacity: 0, scale: 0.9, x: -80, y: -60 },
  visible: {
    opacity: 1,
    scale: 1,
    x: 0,
    y: 0,
    transition: {
      type: "spring" as const,
      visualDuration: 0.6,
      bounce: 0.4,
    },
  },
  exit: {
    opacity: 0,
    scale: 1,
  },
};

/** Opponent choice throw - animated toss from opposite side */
export const opponentChoiceThrow = {
  hidden: { opacity: 0, scale: 0.9, x: 80, y: -60 },
  visible: {
    opacity: 1,
    scale: 1,
    x: 0,
    y: 0,
    transition: {
      type: "spring" as const,
      visualDuration: 0.6,
      bounce: 0.4,
    },
  },
  exit: {
    opacity: 0,
    scale: 1,
  },
};

/** CPU choice thinking - pulsing indicator */
export const cpuThinking = {
  animate: {
    opacity: [0.6, 1, 0.6],
    scale: [0.95, 1.05, 0.95],
  },
  transition: {
    duration: 1.2,
    repeat: Infinity,
    ease: "easeInOut" as const,
  },
};

/** CPU choice reveal - burst entrance */
export const cpuChoiceReveal = {
  hidden: { opacity: 0, scale: 0 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: {
      type: "spring" as const,
      visualDuration: 0.5,
      bounce: 0.6,
    },
  },
};

/** Winner highlight - celebration pulse with glow */
export const rpsWinnerHighlight = {
  animate: {
    scale: [1, 1.15, 1],
    boxShadow: [
      "0 0 0 0 rgba(34, 197, 94, 0.8)",
      "0 0 0 50px rgba(34, 197, 94, 0)",
    ],
  },
  transition: {
    duration: 1.4,
    repeat: Infinity,
    repeatDelay: 0.6,
  },
};

/** Loser fade - subtle desaturation and dim */
export const rpsLoserFade = {
  animate: {
    opacity: 0.65,
    scale: 0.98,
  },
  transition: {
    duration: 0.4,
  },
};

/** Result text reveal - dramatic entrance with slide and scale */
export const rpsResultReveal = {
  hidden: { opacity: 0, y: 20, scale: 0.9 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      type: "spring" as const,
      visualDuration: 0.6,
      bounce: 0.3,
    },
  },
};

/** Draw celebration - both sides glow equally */
export const rpsDrawCelebration = {
  animate: {
    boxShadow: [
      "0 0 0 0 rgba(168, 85, 247, 0.7)",
      "0 0 0 40px rgba(168, 85, 247, 0)",
    ],
  },
  transition: {
    duration: 1.2,
    repeat: Infinity,
    repeatDelay: 0.4,
  },
};

/** Waiting indicator - subtle pulsing */
export const awaitingOpponentRPS = {
  animate: {
    opacity: [0.5, 1, 0.5],
    scale: [0.98, 1.02, 0.98],
  },
  transition: {
    duration: 1.4,
    repeat: Infinity,
    ease: "easeInOut" as const,
  },
};

/** Button disabled state - desaturate and dim */
export const rpsButtonDisabled = {
  opacity: 0.5,
  filter: "grayscale(0.8)",
};

// ——————————————————————————————————————
// Connection & Network State Animations
// ——————————————————————————————————————

/** Connection waiting pulse - infinite subtle glow for connecting state */
export const connectionPulsing = {
  animate: {
    boxShadow: [
      "0 0 20px rgba(168, 85, 247, 0.3)",
      "0 0 40px rgba(168, 85, 247, 0.6)",
      "0 0 20px rgba(168, 85, 247, 0.3)",
    ],
    opacity: [0.7, 1, 0.7],
  },
  transition: {
    duration: 2,
    repeat: Infinity,
    ease: "easeInOut" as const,
  },
};

/** Connection established flash - celebratory entrance */
export const connectionEstablished = {
  initial: { scale: 0.95, opacity: 0 },
  animate: { scale: 1, opacity: 1 },
  exit: { scale: 0.95, opacity: 0 },
  transition: {
    duration: 0.5,
    type: "spring" as const,
    stiffness: 200,
    damping: 12,
  },
};

/** Connection lost warning - red pulse overlay */
export const connectionLost = {
  animate: {
    boxShadow: [
      "0 0 0px rgba(239, 68, 68, 0)",
      "0 0 20px rgba(239, 68, 68, 0.8)",
      "0 0 0px rgba(239, 68, 68, 0)",
    ],
    backgroundColor: [
      "rgba(239, 68, 68, 0)",
      "rgba(239, 68, 68, 0.1)",
      "rgba(239, 68, 68, 0)",
    ],
  },
  transition: {
    duration: 1.5,
    repeat: Infinity,
    ease: "easeInOut" as const,
  },
};

// ——————————————————————————————————————
// Game Transition Animations
// ——————————————————————————————————————

/** Game start transition - fade and scale in game board */
export const gameStartTransition = {
  initial: { opacity: 0, scale: 0.98 },
  animate: { opacity: 1, scale: 1 },
  transition: {
    duration: 0.6,
    type: "spring" as const,
    stiffness: 150,
    damping: 20,
  },
};

/** Opponent joined celebration - entrance bounce */
export const opponentJoinedPulse = {
  initial: { scale: 0.8, opacity: 0 },
  animate: { scale: 1, opacity: 1 },
  transition: {
    duration: 0.6,
    type: "spring" as const,
    stiffness: 300,
    damping: 10,
    bounce: 0.5,
  },
};

// ——————————————————————————————————————
// Game Over & Result Animations
// ——————————————————————————————————————

/** Victory confetti effect - layered pulse and expand */
export const victoryConfetti = {
  initial: { scale: 0, opacity: 0 },
  animate: {
    scale: [1, 1.2, 1.1],
    opacity: [1, 1, 0.8],
    rotate: [0, 360],
  },
  transition: {
    duration: 1,
    type: "spring" as const,
    stiffness: 200,
    damping: 15,
  },
};

/** Defeat shake - horizontal micro-oscillation */
export const defeatShake = {
  animate: {
    x: [-8, 8, -8, 8, -4, 4, 0],
  },
  transition: {
    duration: 0.5,
    ease: "easeInOut" as const,
  },
};

/** Draw celebration - both sides glow equally */
export const drawCelebration = {
  animate: {
    boxShadow: [
      "0 0 20px rgba(168, 85, 247, 0.4)",
      "0 0 40px rgba(168, 85, 247, 0.8)",
      "0 0 20px rgba(168, 85, 247, 0.4)",
    ],
    scale: [1, 1.05, 1],
  },
  transition: {
    duration: 1.5,
    repeat: Infinity,
    ease: "easeInOut" as const,
  },
};

/** Result reveal - slide up with scale */
export const resultReveal = {
  initial: { opacity: 0, y: 20, scale: 0.95 },
  animate: { opacity: 1, y: 0, scale: 1 },
  transition: {
    duration: 0.6,
    type: "spring" as const,
    stiffness: 180,
    damping: 15,
  },
};
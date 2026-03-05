/**
 * Game Configuration
 * 
 * Shared constants and configuration across the application
 */

// Game timeouts and durations
export const GAME_TIMEOUTS = {
  SESSION_EXPIRY_MINUTES: 30,
  TURN_TIMEOUT_SECONDS: 30,
  MOVE_SUBMIT_TIMEOUT_MS: 5000,
  HEARTBEAT_INTERVAL_MS: 30000,
  ICE_GATHERING_TIMEOUT_MS: 5000,
}

// WebRTC configuration
export const WEBRTC_CONFIG = {
  BUNDLE_POLICY: 'max-bundle' as RTCBundlePolicy,
  RTCP_MUX_POLICY: 'require' as RTCRtcpMuxPolicy,
  ICE_CANDIDATE_POOL_SIZE: 10,
  STUN_SERVERS: (import.meta.env.VITE_STUN_SERVERS || '').split(',').filter(Boolean),
  TURN_SERVERS: (import.meta.env.VITE_TURN_SERVERS || '').split(',').filter(Boolean),
}

// Data channel configuration
export const DATA_CHANNEL_CONFIG = {
  ORDERED: true,
  MAX_RETRANSMITS: 5,
  BUFFER_THRESHOLD: 16 * 1024, // 16KB
}

// Event sourcing
export const EVENT_CONFIG = {
  MAX_EVENTS_PER_BATCH: 100,
  MAX_LOG_SIZE_MB: 10,
  AUTO_CHECKPOINT_EVENTS: 1000,
}

// API endpoints
export const API_ENDPOINTS = {
  CREATE_GAME: '/api/games',
  JOIN_GAME: (token: string) => `/api/games/${token}/join`,
  GET_STATUS: (token: string) => `/api/games/${token}/status`,
  SEND_OFFER: (token: string) => `/api/games/${token}/offer`,
  SEND_ANSWER: (token: string) => `/api/games/${token}/answer`,
  SEND_ICE_CANDIDATE: (token: string) => `/api/games/${token}/ice-candidate`,
}

// Game modes
export const GAME_MODES = {
  QUICK_PLAY: 'quick_play',
  TOURNAMENT: 'tournament',
  PRACTICE: 'practice',
}

// Game configurations
export const GAMES = {
  HEADS_OR_TAILS: {
    id: 'coin',
    name: 'Heads or Tails',
    description: 'Flip a coin and guess the outcome',
    version: '1.0.0',
    minPlayers: 1,
    maxPlayers: 2,
    timeoutSeconds: 30,
  },
  ROCK_PAPER_SCISSORS: {
    id: 'rps',
    name: 'Rock Paper Scissors',
    description: 'The classic. Beat your opponent.',
    version: '1.0.0',
    minPlayers: 2,
    maxPlayers: 2,
    timeoutSeconds: 15,
  },
  TIC_TAC_TOE: {
    id: 'ttt',
    name: 'Tic Tac Toe',
    description: 'Get three in a row to win',
    version: '1.0.0',
    minPlayers: 2,
    maxPlayers: 2,
    timeoutSeconds: 60,
  },
}

// UI configuration
export const UI_CONFIG = {
  ANIMATION_DURATION_MS: 300,
  TOAST_DURATION_MS: 3000,
  DEBOUNCE_DELAY_MS: 300,
}

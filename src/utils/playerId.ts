/**
 * Player ID Utility
 *
 * Generates and persists a unique player identifier in localStorage.
 * Used to identify the player across signaling and game sessions.
 */

const PLAYER_ID_KEY = 'mini-games-player-id'

/**
 * Get the persisted player ID, or create and persist a new one.
 */
export function getOrCreatePlayerId(): string {
  try {
    const existing = localStorage.getItem(PLAYER_ID_KEY)
    if (existing) return existing

    const id = crypto.randomUUID()
    localStorage.setItem(PLAYER_ID_KEY, id)
    return id
  } catch {
    // Fallback if localStorage is unavailable (private browsing, etc.)
    return crypto.randomUUID()
  }
}

/**
 * Get the current player ID without creating one.
 */
export function getPlayerId(): string | null {
  try {
    return localStorage.getItem(PLAYER_ID_KEY)
  } catch {
    return null
  }
}

/**
 * Clear the stored player ID (for testing/reset).
 */
export function clearPlayerId(): void {
  try {
    localStorage.removeItem(PLAYER_ID_KEY)
  } catch {
    // ignore
  }
}

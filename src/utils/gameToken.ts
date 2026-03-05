/**
 * Game Token System
 * 
 * Generates and validates unique game session tokens
 */

/**
 * Token configuration — ambiguity-free charset (matches server)
 * Excludes I, O, 0, 1 to avoid confusion when reading aloud
 */
const TOKEN_LENGTH = 8
const TOKEN_CHARSET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

/**
 * Generate a unique game token
 * Format: 8 uppercase alphanumeric characters
 * Example: "A1B2C3D4"
 */
export function generateGameToken(): string {
  let token = ''

  // Use crypto API to generate random bytes
  const randomBytes = new Uint8Array(TOKEN_LENGTH)
  crypto.getRandomValues(randomBytes)

  for (let i = 0; i < TOKEN_LENGTH; i++) {
    const index = randomBytes[i] % TOKEN_CHARSET.length
    token += TOKEN_CHARSET[index]
  }

  return token
}

/**
 * Validate game token format
 * @param token - Token to validate
 * @returns true if token is valid format
 */
export function validateGameToken(token: string): boolean {
  if (!token || typeof token !== 'string') {
    return false
  }

  // Must be exactly TOKEN_LENGTH characters
  if (token.length !== TOKEN_LENGTH) {
    return false
  }

  // Must contain only valid charset characters
  const tokenRegex = new RegExp(`^[A-HJ-NP-Z2-9]{${TOKEN_LENGTH}}$`)
  return tokenRegex.test(token)
}

/**
 * Sanitize token (uppercase, remove invalid chars)
 * @param token - Token to sanitize
 * @returns Sanitized token or empty string if invalid
 */
export function sanitizeGameToken(token: string): string {
  if (!token || typeof token !== 'string') {
    return ''
  }

  const sanitized = token
    .toUpperCase()
    .replace(/[^A-HJ-NP-Z2-9]/g, '')
    .slice(0, TOKEN_LENGTH)

  return sanitized.length === TOKEN_LENGTH ? sanitized : ''
}

/**
 * Create a collision-resistant token pair for tracking
 * Useful for generating unique IDs for events, etc.
 */
export function generateTokenPair(): { primary: string; secondary: string } {
  return {
    primary: generateGameToken(),
    secondary: generateGameToken(),
  }
}

/**
 * Hash a token for database lookups
 * Simple SHA-256 hash (in production, use proper crypto)
 */
export async function hashGameToken(token: string): Promise<string> {
  if (!validateGameToken(token)) {
    throw new Error('Invalid token format')
  }

  // Use crypto.subtle.digest for SHA-256
  const encoder = new TextEncoder()
  const data = encoder.encode(token)
  const hashBuffer = await crypto.subtle.digest('SHA-256', data)
  const hashArray = Array.from(new Uint8Array(hashBuffer))

  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('')
}

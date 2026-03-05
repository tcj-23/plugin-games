/**
 * Event Sourcing Engine
 * 
 * Manages immutable event logs for deterministic game state
 * Enables replays, verification, and state reconstruction
 */

import type { GameEvent, GameEventLog } from '@/types/events'
import { GameEventType } from '@/types/events'

/**
 * Event sourcing engine for game state management
 */
export class EventEngine {
  private events: GameEvent[] = []

  /**
   * Create new event
   */
  static createEvent(
    eventType: GameEventType,
    playerId: string,
    gameToken: string,
    payload: Record<string, any>,
  ): GameEvent {
    return {
      id: this.generateEventId(),
      eventType,
      timestamp: Date.now(),
      playerId,
      gameToken,
      payload,
      version: 1,
    }
  }

  /**
   * Generate unique event ID
   */
  private static generateEventId(): string {
    return `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`
  }

  /**
   * Add event to log
   * Events are immutable and append-only
   */
  addEvent(event: GameEvent): void {
    // Validate event structure
    if (!this.validateEventStructure(event)) {
      throw new Error('Invalid event structure')
    }

    // Events must have increasing timestamps
    if (
      this.events.length > 0 &&
      event.timestamp < this.events[this.events.length - 1].timestamp
    ) {
      console.warn('Event has earlier timestamp than previous event')
    }

    this.events.push(event)
  }

  /**
   * Validate event structure
   */
  private validateEventStructure(event: GameEvent): boolean {
    return !!(
      event.id &&
      event.eventType &&
      event.timestamp &&
      event.playerId &&
      event.gameToken &&
      event.payload &&
      event.version
    )
  }

  /**
   * Get all events
   */
  getEvents(): GameEvent[] {
    return [...this.events]
  }

  /**
   * Get events in time range
   */
  getEventsByTimeRange(startTime: number, endTime: number): GameEvent[] {
    return this.events.filter(e => e.timestamp >= startTime && e.timestamp <= endTime)
  }

  /**
   * Get events by type
   */
  getEventsByType(eventType: GameEventType): GameEvent[] {
    return this.events.filter(e => e.eventType === eventType)
  }

  /**
   * Get events from specific player
   */
  getEventsByPlayer(playerId: string): GameEvent[] {
    return this.events.filter(e => e.playerId === playerId)
  }

  /**
   * Get last N events
   */
  getLastEvents(count: number): GameEvent[] {
    return this.events.slice(-count)
  }

  /**
   * Get event at specific index
   */
  getEventAt(index: number): GameEvent | undefined {
    return this.events[index]
  }

  /**
   * Get event by ID
   */
  getEventById(eventId: string): GameEvent | undefined {
    return this.events.find(e => e.id === eventId)
  }

  /**
   * Count events of specific type
   */
  countEventsByType(eventType: GameEventType): number {
    return this.events.filter(e => e.eventType === eventType).length
  }

  /**
   * Get total event count
   */
  getEventCount(): number {
    return this.events.length
  }

  /**
   * Replay events to specific point in time
   * Returns events up to timestamp
   */
  replayUntil(targetTimestamp: number): GameEvent[] {
    return this.events.filter(e => e.timestamp <= targetTimestamp)
  }

  /**
   * Get deterministic hash of event log
   * Used for verification across peers
   */
  getEventLogHash(): string {
    if (this.events.length === 0) return ''

    // Simple hash: concatenate all event IDs in order
    const eventIds = this.events.map(e => e.id).join('|')
    let hash = 0
    for (let i = 0; i < eventIds.length; i++) {
      const char = eventIds.charCodeAt(i)
      hash = (hash << 5) - hash + char
      hash = hash & hash // Convert to 32bit integer
    }
    return Math.abs(hash).toString(16)
  }

  /**
   * Verify event log consistency
   * Check for broken chains, duplicates, etc.
   */
  verifyEventLogConsistency(): {
    isValid: boolean
    errors: string[]
  } {
    const errors: string[] = []

    // Check for duplicates
    const seenIds = new Set<string>()
    for (const event of this.events) {
      if (seenIds.has(event.id)) {
        errors.push(`Duplicate event ID: ${event.id}`)
      }
      seenIds.add(event.id)
    }

    // Check timestamp order
    for (let i = 1; i < this.events.length; i++) {
      if (this.events[i].timestamp < this.events[i - 1].timestamp) {
        errors.push(
          `Timestamp out of order at index ${i}: ${this.events[i].timestamp} < ${this.events[i - 1].timestamp}`,
        )
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
    }
  }

  /**
   * Export event log
   */
  export(): GameEventLog {
    return {
      gameToken: this.events[0]?.gameToken || '',
      events: [...this.events],
      lastEventTimestamp: this.events[this.events.length - 1]?.timestamp || 0,
      version: 1,
    }
  }

  /**
   * Import event log
   * Replaces current log
   */
  import(log: GameEventLog): void {
    // Optionally reject import if invalid
    this.events = log.events
  }

  /**
   * Clear all events
   */
  clear(): void {
    this.events = []
  }

  /**
   * Get event metrics
   */
  getMetrics(): {
    totalEvents: number
    eventsByType: Record<GameEventType, number>
    timeSpan: number
    eventDensity: number // events per second
  } {
    const eventsByType: Record<GameEventType, number> = {} as any

    for (const event of this.events) {
      eventsByType[event.eventType] = (eventsByType[event.eventType] || 0) + 1
    }

    const timeSpan =
      this.events.length > 1
        ? this.events[this.events.length - 1].timestamp - this.events[0].timestamp
        : 0

    const timeSpanSeconds = Math.max(timeSpan / 1000, 1)
    const eventDensity = this.events.length / timeSpanSeconds

    return {
      totalEvents: this.events.length,
      eventsByType,
      timeSpan,
      eventDensity,
    }
  }
}

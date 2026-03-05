/**
 * Game Connection Status Component
 *
 * Displays WebRTC connection state with animated indicators
 * Shows connecting, connected, disconnected, and error states
 */

import { motion } from 'motion/react'
import { Badge } from '@/components/ui/badge'
import {
  connectionPulsing,
  connectionEstablished,
} from '@/lib/animations'
import type { WebRTCConnectionState } from '@/hooks/useWebRTC'

interface GameConnectionStatusProps {
  connectionState: WebRTCConnectionState
  opponentConnected?: boolean
  error?: string | null
}

export function GameConnectionStatus({
  connectionState,
  opponentConnected = false,
  error,
}: GameConnectionStatusProps) {
  const isConnecting = connectionState === 'connecting'
  const isConnected = connectionState === 'connected'
  const isDisconnected = connectionState === 'disconnected'
  const isError = connectionState === 'error'

  const statusLabel = isConnecting
    ? 'Connecting...'
    : isConnected && opponentConnected
      ? '✓ Connected'
      : isConnected && !opponentConnected
        ? 'Waiting for opponent...'
        : isDisconnected
          ? 'Disconnected'
          : isError
            ? 'Connection Error'
            : 'Idle'

  const statusColor = isConnecting
    ? 'bg-yellow-500/20 text-yellow-700'
    : isConnected && opponentConnected
      ? 'bg-green-500/20 text-green-700'
      : isConnected && !opponentConnected
        ? 'bg-blue-500/20 text-blue-700'
        : isDisconnected
          ? 'bg-gray-500/20 text-gray-700'
          : isError
            ? 'bg-red-500/20 text-red-700'
            : 'bg-gray-500/20 text-gray-700'

  return (
    <div className="flex items-center gap-3">
      {/* Animated indicator dot */}
      {isConnecting && (
        <motion.div
          className="w-2 h-2 rounded-full bg-yellow-500"
          variants={connectionPulsing}
          animate="animate"
        />
      )}

      {isConnected && opponentConnected && (
        <motion.div
          className="w-2 h-2 rounded-full bg-green-500"
          variants={connectionEstablished}
          animate="animate"
        />
      )}

      {isConnected && !opponentConnected && (
        <motion.div
          className="w-2 h-2 rounded-full bg-blue-500"
          animate={{ opacity: [0.6, 1, 0.6] }}
          transition={{ duration: 1.4, repeat: Infinity }}
        />
      )}

      {isDisconnected && (
        <motion.div
          className="w-2 h-2 rounded-full bg-gray-500"
          animate={{ opacity: [0.4, 0.7, 0.4] }}
          transition={{ duration: 1.2, repeat: Infinity }}
        />
      )}

      {isError && (
        <motion.div
          className="w-2 h-2 rounded-full bg-red-500"
          animate={{ opacity: [0.5, 1, 0.5], scale: [1, 1.2, 1] }}
          transition={{ duration: 0.8, repeat: Infinity }}
        />
      )}

      {/* Status badge */}
      <Badge variant="outline" className={statusColor}>
        {statusLabel}
      </Badge>

      {/* Error message if present */}
      {error && (
        <motion.div
          className="text-xs text-red-600 font-medium"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          {error}
        </motion.div>
      )}
    </div>
  )
}

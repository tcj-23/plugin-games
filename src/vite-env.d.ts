/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_APP_NAME: string
  readonly VITE_APP_VERSION: string
  readonly VITE_MODE: string
  readonly VITE_SIGNALING_URL: string
  readonly VITE_STUN_SERVERS: string
  readonly VITE_TURN_SERVERS?: string
  readonly VITE_JAZZ_DEPLOYMENT: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

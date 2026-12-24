/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Optional API origin, e.g. `http://localhost:8080`. Empty means same-origin `/api`. */
  readonly VITE_API_BASE_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

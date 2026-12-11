/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** "test" | "prod"; unset means test. Replaced by a literal at build time (vite.config.ts). */
  readonly VITE_SITE_MODE?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

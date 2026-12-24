/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_UPDATER_ENDPOINT?: string;
  readonly VITE_XIAOZHI_ENDPOINT?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

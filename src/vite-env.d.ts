/// <reference types="vite/client" />
/// <reference path="./i18n/virtual.d.ts" />

interface ImportMetaEnv {
  readonly VITE_R2_PUBLIC_ORIGIN?: string;
  readonly VITE_POSTHOG_KEY?: string;
  readonly VITE_POSTHOG_DEV?: string;
  readonly VITE_APP_RELEASE?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

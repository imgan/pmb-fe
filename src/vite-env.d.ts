/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL: string;
  /** Alamat aplikasi Finance (finance-fe); tile Finance di halaman login berupa tautan ke sini. */
  readonly VITE_FINANCE_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

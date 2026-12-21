/// <reference types="vite/client" />
export {};

declare global {
  const __APP_VERSION__: string;
}

// Preact accepte les variables CSS (--x) dans l'objet style.
declare module 'preact' {
  namespace JSX {
    interface CSSProperties {
      [key: `--${string}`]: string | number | undefined;
    }
  }
}

import { defineConfig, devices } from '@playwright/test';

// e2e del flujo de reserva contra un servidor que imita la API de Supabase (e2e/mock-supabase.mjs).
// La app corre como en producción (`next build` + `next start`) para probar la CSP real; NEXT_PUBLIC_SUPABASE_URL se fija en el build,
// por eso el build también recibe el mock. Escribe en .next: no correr en paralelo con `next dev`.
const MOCK = 54399;
const WEB = 3100;

export default defineConfig({
  testDir: './e2e',
  testMatch: '**/*.spec.ts',
  timeout: 60_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: `http://127.0.0.1:${WEB}`,
    locale: 'es-AR',
    timezoneId: 'America/Argentina/Buenos_Aires',
    trace: 'off',
  },
  projects: [
    { name: 'movil-320', use: { ...devices['Pixel 7'], viewport: { width: 360, height: 780 } } },
    { name: 'escritorio', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } } },
  ],
  webServer: [
    {
      command: 'node e2e/mock-supabase.mjs',
      url: `http://127.0.0.1:${MOCK}/__salud`,
      env: { MOCK_SUPABASE_PORT: String(MOCK) },
      reuseExistingServer: false,
    },
    {
      command: `npm run build && npx next start -p ${WEB} -H 127.0.0.1`,
      url: `http://127.0.0.1:${WEB}/reservar`,
      timeout: 300_000,
      env: {
        NEXT_PUBLIC_SUPABASE_URL: `http://127.0.0.1:${MOCK}`,
        NEXT_PUBLIC_SUPABASE_KEY: 'sb_publishable_clave_de_prueba_e2e',
        NEXT_TELEMETRY_DISABLED: '1',
      },
      reuseExistingServer: false,
    },
  ],
});

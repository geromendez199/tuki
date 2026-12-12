import { createHmac } from 'node:crypto';
import { defineConfig, devices } from '@playwright/test';

// e2e contra un servidor que imita la API de Supabase sobre una PostgreSQL real con las migraciones (e2e/supabase-pg.mjs):
// las RPC, la RLS y las restricciones son las de verdad. No cubre Storage, Realtime ni el GoTrue real.
// La app corre como en producción (`next build` + `next start`) para probar la CSP real; NEXT_PUBLIC_SUPABASE_URL se fija en el build,
// por eso el build también recibe el mock. Escribe en .next: no correr en paralelo con `next dev`.
const MOCK = 54399;
const SECRETO_JWT = 'secreto-solo-para-pruebas-e2e-0123456789abcdef';
const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString('base64url');
const jwt = (rol: string) => {
  const cuerpo = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ role: rol, iss: 'supabase-e2e', exp: 4_102_444_800 })}`;
  return `${cuerpo}.${createHmac('sha256', SECRETO_JWT).update(cuerpo).digest('base64url')}`;
};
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
      command: 'node e2e/supabase-pg.mjs',
      url: `http://127.0.0.1:${MOCK}/__salud`,
      timeout: 180_000,
      env: { SUPABASE_PG_PORT: String(MOCK) }, // PGHOST/PGPORT/PGUSER/PGPASSWORD se heredan del entorno
      reuseExistingServer: !!process.env.E2E_REUSAR,
    },
    {
      command: `npm run build && rm -rf .next/cache/fetch-cache && npx next start -p ${WEB} -H 127.0.0.1`,
      url: `http://127.0.0.1:${WEB}/reservar`,
      timeout: 300_000,
      env: {
        NEXT_PUBLIC_SUPABASE_URL: `http://127.0.0.1:${MOCK}`,
        NEXT_PUBLIC_SUPABASE_KEY: jwt('anon'),
        SUPABASE_SERVICE_ROLE_KEY: jwt('service_role'),
        PHOTON_URL: `http://127.0.0.1:${MOCK}/__photon`,
        NEXT_TELEMETRY_DISABLED: '1',
      },
      reuseExistingServer: !!process.env.E2E_REUSAR,
    },
  ],
});

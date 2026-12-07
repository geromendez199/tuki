import { defineConfig, globalIgnores } from 'eslint/config';
import nextTs from 'eslint-config-next/typescript';

// Dominio y cliente compartidos: solo reglas de TypeScript (sin reglas de React/Next).
export default defineConfig([...nextTs, globalIgnores(['src/backend/database.types.ts'])]);

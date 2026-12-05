

// @ts-check

import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import tseslint from 'typescript-eslint';

export default defineConfig([
  {
    files: ['**/*.{js,ts}'],
    extends: [js.configs.recommended, tseslint.configs.recommended],
    ignores: ["node_modules/**", "dist/**"]
  },
  globalIgnores(["**/*.cjs", "**/*.mjs"])
]);
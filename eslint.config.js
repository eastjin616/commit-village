import js from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    ignores: [
      'dist/**',
      'dist-pages/**',
      'node_modules/**',
      'prototype/**',
      'design/**',
      'dist-cli/**',
      'out/**',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  { languageOptions: { globals: { ...globals.browser } } },
  {
    files: [
      'cli/**/*.ts',
      'core/**/*.ts',
      'electron/**/*.ts',
      'electron.vite.config.ts',
    ],
    languageOptions: { globals: { ...globals.node } },
  },
);

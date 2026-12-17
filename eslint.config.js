import js from '@eslint/js'
import prettier from 'eslint-config-prettier'
import reactHooks from 'eslint-plugin-react-hooks'
import { defineConfig, globalIgnores } from 'eslint/config'
import globals from 'globals'
import tseslint from 'typescript-eslint'

/**
 * Imports go one way: app, then features, then shared code. The app layer puts features together,
 * so a feature can change without breaking the others.
 *
 * When several blocks match a file ESLint uses only the last one, so each block lists every rule
 * that applies to its files.
 */
const forbidImports = (files, patterns, ignores = []) => ({
  files,
  ignores,
  rules: { 'no-restricted-imports': ['error', { patterns }] },
})

const APP = {
  group: ['**/app/**'],
  message: 'Only the app layer puts features together. Nothing imports from it.',
}
const FEATURES = {
  group: ['**/features/**'],
  message: 'Shared code must not depend on a feature.',
}
const REFUND = {
  group: ['**/refund/**'],
  message: 'Orders must not depend on refunds. Put the two together in src/app.',
}
const RADIX = {
  group: ['radix-ui', '@radix-ui/*'],
  message: 'Use or add a component in src/components/ui instead.',
}
const REACT_AND_STATE = {
  group: [
    'react',
    'react-*',
    '@tanstack/*',
    'zustand',
    '**/components/**',
    '**/hooks/**',
    '**/store',
  ],
  message: 'Rules are pure functions. Keep React and state in components and hooks.',
}
const FRONTEND_CALCULATION = {
  group: ['**/refund/rules/**'],
  message: 'The mock backend prices refunds with its own code, as a real one would.',
}

export default defineConfig([
  globalIgnores(['dist', 'coverage', 'public/mockServiceWorker.js']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommendedTypeChecked,
      reactHooks.configs.flat.recommended,
      prettier,
    ],
    languageOptions: {
      globals: globals.browser,
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  forbidImports(['src/app/**'], [RADIX]),
  forbidImports(['src/components/**', 'src/lib/**'], [APP, FEATURES]),
  forbidImports(['src/features/order/**'], [APP, RADIX, REFUND]),
  forbidImports(['src/features/refund/**'], [APP, RADIX]),
  forbidImports(['src/features/order/rules/**'], [APP, RADIX, REFUND, REACT_AND_STATE]),
  forbidImports(['src/features/refund/rules/**'], [APP, RADIX, REACT_AND_STATE]),
  // The test that compares the two calculations needs both.
  forbidImports(['src/mocks/**'], [FRONTEND_CALCULATION], ['**/*.test.ts']),
])

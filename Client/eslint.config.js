import js from '@eslint/js';
import stylistic from '@stylistic/eslint-plugin';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';

export default defineConfig([
  globalIgnores(['dist', 'coverage']),
  {
    files: ['**/*.{js,jsx}'],
    extends: [
      js.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
      stylistic.configs.customize({ semi: true, arrowParens: true, braceStyle: 'stroustrup' }),
    ],
    languageOptions: {
      globals: globals.browser,
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    rules: {
      'curly': ['error', 'all'],
      '@stylistic/brace-style': ['error', 'stroustrup', { allowSingleLine: false }],
      '@stylistic/max-len': ['error', {
        code: 100,
        ignoreUrls: true,
        ignoreStrings: true,
        ignoreTemplateLiterals: true,
      }],
      // Splits text and {expressions} in JSX onto separate lines, which hurts readability.
      '@stylistic/jsx-one-expression-per-line': 'off',
      'no-restricted-imports': ['error', {
        paths: ['@mui/material', '@mui/material/styles'].map((name) => ({
          name,
          importNames: ['useTheme'],
          message: 'Import useTheme from \'src/utilities/hooks/useTheme\' instead.',
        })),
      }],
    },
  },
  {
    files: ['src/utilities/hooks/useTheme.js'],
    rules: { 'no-restricted-imports': 'off' },
  },
  {
    files: ['*.config.js', 'vitest.setup.js'],
    languageOptions: { globals: globals.node },
  },
]);

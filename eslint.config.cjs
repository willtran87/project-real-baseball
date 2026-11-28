// ESLint for Unwritten: plain browser scripts sharing one global (UW), loaded in order by index.html.
const globals = require('globals');
const js = require('@eslint/js');
module.exports = [
  { ignores: ['node_modules/**', 'shots/**', '.playwright-mcp/**'] },
  js.configs.recommended,
  {
    files: ['js/**/*.js', 'sw.js'],
    languageOptions: { ecmaVersion: 2022, sourceType: 'script', globals: { ...globals.browser, UW: 'writable', module: 'readonly', require: 'readonly', process: 'readonly' } }, // most files also declare UW (var UW = globalThis.UW || {})
    rules: {
      'no-unused-vars': ['error', { args: 'none', caughtErrors: 'none' }],
      'no-empty': ['error', { allowEmptyCatch: true }],
      'no-redeclare': ['error', { builtinGlobals: false }],
      'no-shadow': ['error', { builtinGlobals: false, hoist: 'functions' }],
      'max-len': ['error', { code: 320, ignoreStrings: true, ignoreTemplateLiterals: true, ignoreRegExpLiterals: true }]
    }
  },
  {
    files: ['tools/**/*.js', 'eslint.config.cjs'],
    languageOptions: { ecmaVersion: 2022, sourceType: 'commonjs', globals: { ...globals.node, ...globals.browser, UW: 'readonly' } },
    rules: { 'no-unused-vars': ['error', { args: 'none', caughtErrors: 'none' }], 'no-empty': ['error', { allowEmptyCatch: true }] }
  }
];

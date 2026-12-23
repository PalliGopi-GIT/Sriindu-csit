import { defineConfig, globalIgnores } from 'eslint/config'
import nextVitals from 'eslint-config-next/core-web-vitals'
import nextTs from 'eslint-config-next/typescript'

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // The generated legacy views reproduce the original markup verbatim,
    // including plain <img> tags and copy that contains apostrophes/quotes.
    files: ['src/components/public/legacy/views/**/*.tsx'],
    rules: {
      '@next/next/no-img-element': 'off',
      'react/no-unescaped-entities': 'off',
    },
  },
  globalIgnores([
    '.next/**',
    'out/**',
    'build/**',
    'cache/**',
    'next-env.d.ts',
    'legacy/**',
    'node_modules/**',
    'coverage/**',
    'playwright-report/**',
    'test-results/**',
    'media/**',
    'db/migrations/**',
    'src/payload-types.ts',
    'src/app/(payload)/admin/importMap.js',
  ]),
])

export default eslintConfig

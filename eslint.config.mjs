import nextVitals from "eslint-config-next/core-web-vitals";
import tseslint from "typescript-eslint";

const typeScriptFiles = [
  "packages/**/*.ts",
  "packages/**/*.tsx",
  "apps/worker/**/*.ts",
  "apps/web/**/*.ts",
  "apps/web/**/*.tsx",
  "vitest.config.ts",
];

export default [
  {
    ignores: [
      "**/.next/**",
      "**/node_modules/**",
      "reference/**",
      "**/playwright-report/**",
      "**/test-results/**",
      "apps/web/e2e/screenshots/**",
      "**/*.png",
      "pnpm-lock.yaml",
    ],
  },
  ...tseslint.configs.recommended.map((config) => ({
    ...config,
    files: typeScriptFiles,
  })),
  ...nextVitals.map((config) => ({
    ...config,
    files: ["apps/web/**/*.ts", "apps/web/**/*.tsx"],
  })),
  {
    files: ["apps/web/**/*.ts", "apps/web/**/*.tsx"],
    rules: {
      "@next/next/no-html-link-for-pages": ["error", "apps/web"],
    },
  },
  {
    files: ["infra/**/*.mjs"],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: "module",
      globals: {
        process: "readonly",
        console: "readonly",
        URL: "readonly",
      },
    },
  },
];

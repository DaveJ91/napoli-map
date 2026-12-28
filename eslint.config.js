import js from "@eslint/js";
import globals from "globals";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import tseslint from "typescript-eslint";
import { defineConfig, globalIgnores } from "eslint/config";

// Lightweight ESLint flat config. TypeScript 7 has no compiler API yet, so
// "typescript" is aliased to @typescript/typescript6 for typescript-eslint,
// while the tsc binary stays TypeScript 7 via @typescript/native.
export default defineConfig([
  globalIgnores(["dist", "node_modules", "work"]),
  {
    files: ["**/*.{ts,tsx}"],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      ecmaVersion: 2023,
      globals: globals.browser,
    },
    rules: {
      // React Compiler advisory rules: visible as warnings, do not fail CI.
      "react-hooks/set-state-in-effect": "warn",
      "react-hooks/refs": "warn",
      "react-hooks/immutability": "warn",
      "react-hooks/purity": "warn",
      "react-refresh/only-export-components": "warn",
    },
  },
]);

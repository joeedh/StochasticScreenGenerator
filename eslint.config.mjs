import tseslint from "@typescript-eslint/eslint-plugin";
import tsparser from "@typescript-eslint/parser";

export default [
  {
    ignores: [
      "dist/**",
      "nodejs/dist/**",
      "nodejs/scripts/**",
      "nodejs/package/**",
      "scripts/require.js",
      "scripts/dat.gui.js",
      "scripts/sph_progressive_noise_5/**",
      "node_modules/**",
      // Transitional: raw AMD .js sources are linted only after the .ts rename.
      "scripts/**/*.js",
      "nodejs/**/*.js",
    ],
  },
  {
    files: ["scripts/**/*.ts", "nodejs/**/*.ts"],
    languageOptions: {
      parser: tsparser,
      parserOptions: { ecmaVersion: 2022, sourceType: "module" },
    },
    plugins: { "@typescript-eslint": tseslint },
    rules: {
      //"prefer-const": "error",
      //"no-var": "error",
      //"no-shadow": "error",
      "no-unused-vars": "off",
      "@typescript-eslint/no-unused-vars": ["warn", { argsIgnorePattern: "^_" }],
      "no-undef": "off",
      "one-var": ["error", "never"],
    },
  },
];

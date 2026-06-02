/** @type {import('jest').Config} */
export default {
  preset: "ts-jest/presets/default-esm",
  testEnvironment: "node",
  extensionsToTreatAsEsm: [".ts"],
  roots: ["<rootDir>/test", "<rootDir>/scripts"],
  // Source files use `./foo.js` specifiers that resolve to `./foo.ts`; strip the
  // extension so ts-jest finds the TypeScript sibling.
  moduleNameMapper: {
    "^(\\.{1,2}/.*)\\.js$": "$1",
  },
  transform: {
    "^.+\\.ts$": [
      "ts-jest",
      {
        useESM: true,
        tsconfig: { allowImportingTsExtensions: false, noEmit: false },
      },
    ],
  },
};

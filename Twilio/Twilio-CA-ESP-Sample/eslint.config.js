/*
 * This program and the accompanying materials are made available and may be used, at your option, under either:
 * - Eclipse Public License v2.0, available at https://www.eclipse.org/legal/epl-v20.html, OR
 * - Apache License, version 2.0, available at http://www.apache.org/licenses/LICENSE-2.0
 *
 * SPDX-License-Identifier: EPL-2.0 OR Apache-2.0
 *
 * Copyright Contributors to the Zowe Project.
 *
 */

const js = require("@eslint/js");
const { defineConfig } = require("eslint/config");
const ts = require("@typescript-eslint/eslint-plugin");
const jest = require("eslint-plugin-jest");
const unusedImports = require("eslint-plugin-unused-imports");
const maxLines = 150;

module.exports = defineConfig([
  {
    files: ["**/*.ts"],
    ignores: ["**/*.d.ts"],
    extends: [js.configs.recommended, ts.configs["flat/recommended"]],
    plugins: { "unused-imports": unusedImports },
    rules: {
      "max-len": ["warn", maxLines],
      "no-multiple-empty-lines": "warn",
      "no-trailing-spaces": "warn",
      "comma-dangle": ["warn", "only-multiline"],
      "indent": ["warn", 2],
      "semi": "warn",
      "@typescript-eslint/no-explicit-any": "off",
      "@typescript-eslint/no-inferrable-types": "off",
      "@typescript-eslint/no-magic-numbers": ["warn", {
        ignore: [-1, 0, 1, 2],
        ignoreDefaultValues: true,
        ignoreReadonlyClassProperties: true
      }],
      "@typescript-eslint/no-unused-vars": "off",
      "@typescript-eslint/no-require-imports": "off",
      "unused-imports/no-unused-imports": "warn",
      "unused-imports/no-unused-vars": ["warn", { args: "none" }]
    }
  },
  {
    files: ["**/__tests__/**/*.ts"],
    extends: [jest.configs["flat/recommended"]],
    rules: {
      "@typescript-eslint/no-magic-numbers": "off",
      "jest/expect-expect": ["warn", { assertFunctionNames: ["expect*", "**.*expect*"] }],
      "jest/no-conditional-expect": "off",
      "jest/no-standalone-expect": "off",
      "unused-imports/no-unused-vars": "off"
    }
  }
]);

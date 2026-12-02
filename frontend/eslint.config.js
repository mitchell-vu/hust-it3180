import js from "@eslint/js";
import prettier from "eslint-config-prettier";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import { defineConfig, globalIgnores } from "eslint/config";
import globals from "globals";
import tseslint from "typescript-eslint";

export default defineConfig([
    // File cài bằng CLI UntitledUI: không sửa trực tiếp (xem UNTITLEDUI_CHANGES.md) nên không lint.
    globalIgnores(["dist", "src/components/untitledui", "src/hooks", "src/providers"]),
    {
        files: ["**/*.{ts,tsx}"],
        extends: [js.configs.recommended, tseslint.configs.recommended, reactHooks.configs.flat.recommended, reactRefresh.configs.vite, prettier],
        languageOptions: {
            globals: globals.browser,
        },
    },
]);

import react from "@vitejs/plugin-react";
import { defineConfig, lazyPlugins } from "vite-plus";

// https://vite.dev/config/
export default defineConfig({
  base: "./",
  fmt: {
    ignorePatterns: [
      "src/editor/studio-engine.js",
      "src/editor/studio-markup.html",
      "src/editor/studio.css",
      "public/**",
    ],
  },
  lint: {
    ignorePatterns: [
      "src/editor/studio-engine.js",
      "src/editor/studio-markup.html",
      "src/editor/studio.css",
      "public/**",
    ],
    plugins: ["react", "typescript", "oxc"],
    rules: {
      "react/rules-of-hooks": "error",
      "react/only-export-components": [
        "warn",
        {
          allowConstantExport: true,
        },
      ],
      "vite-plus/prefer-vite-plus-imports": "error",
    },
    options: {
      typeAware: true,
      typeCheck: true,
    },
    jsPlugins: [
      {
        name: "vite-plus",
        specifier: "vite-plus/oxlint-plugin",
      },
    ],
  },
  plugins: lazyPlugins(() => [react()]),
  build: {
    chunkSizeWarningLimit: 1200,
  },
});

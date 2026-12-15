import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Metadata } from "./src/app/Metadata.tsx";
import { App } from "./src/app/App.tsx";

export default defineConfig({
  appType: "mpa",
  plugins: [
    react(),
    tailwind(),
    {
      name: "static-landing",
      transformIndexHtml: {
        order: "pre",
        handler(html) {
          if (
            !html.includes("<!--meta-->") ||
            !html.includes("<!--landing-->")
          ) {
            throw new Error(
              "Missing static page insertion point in index.html",
            );
          }
          return html
            .replace("<!--meta-->", () =>
              renderToStaticMarkup(createElement(Metadata)),
            )
            .replace("<!--landing-->", () =>
              renderToStaticMarkup(createElement(App)),
            );
        },
      },
    },
  ],
  server: {
    fs: {
      deny: [
        ".env",
        ".env.*",
        "*.{crt,pem,pdf}",
        "**/.git/**",
        "**/.codex/**",
        "**/.agents/**",
        "**/.astryx/**",
        "**/.qa/**",
        "**/review/**",
        "**/dist/index.html",
      ],
    },
  },
});

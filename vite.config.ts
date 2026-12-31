import { defineConfig, type Connect } from "vite";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Metadata } from "./src/app/Metadata.tsx";
import { App } from "./src/app/App.tsx";
import { site } from "./src/config/site.ts";

const consolePages: Connect.NextHandleFunction = (req, _res, next) => {
  const path = (req.url ?? "").split("?")[0] ?? "";
  if (
    /^\/(admin|app)(\/|$)/.test(path) &&
    req.headers.accept?.includes("text/html")
  )
    req.url = "/admin/index.html";
  next();
};

export default defineConfig({
  appType: "mpa",
  plugins: [
    {
      name: "console-pages",
      configureServer(server) {
        server.middlewares.use(consolePages);
      },
      configurePreviewServer(server) {
        server.middlewares.use(consolePages);
      },
    },
    react(),
    tailwind(),
    {
      name: "static-landing",
      transformIndexHtml: {
        order: "pre",
        handler(html, ctx) {
          if (ctx.filename.replaceAll("\\", "/").endsWith("/admin/index.html"))
            return html;
          if (
            !html.includes("<!--meta-->") ||
            !html.includes("<!--landing-->")
          ) {
            throw new Error(
              "Missing static page insertion point in index.html",
            );
          }
          const page = html
            .replace("<!--meta-->", () =>
              renderToStaticMarkup(createElement(Metadata)),
            )
            .replace("<!--landing-->", () =>
              renderToStaticMarkup(createElement(App)),
            );
          // Only the dev server has ctx.server: a build keeps the live address.
          return ctx.server
            ? page.replaceAll(
                `href="${site.appUrl}"`,
                `href="${site.localAppUrl}"`,
              )
            : page;
        },
      },
    },
  ],
  build: { rolldownOptions: { input: ["index.html", "admin/index.html"] } },
  server: {
    proxy: { "/api": process.env.VAANI_BACKEND_URL ?? "http://127.0.0.1:8080" },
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

# Savioo-Solutions

## Saarthi marketing page

Use Node 24, npm 11 and Google Chrome. From the repository root run

```sh
npm run setup
npm run dev
```

Setup installs both lockfiles. For a production build alone, including Amplify, root `npm ci` suffices. The private `tools/lint` package supplies the older compiler API required by typescript-eslint. Application checks use TypeScript 7. See [the engineering report](ENGINEERING.md).

## Architecture

Vite inserts metadata and page markup into the two comment markers in index.html. Native anchors and details elements handle navigation and FAQs. The shell lives in `src/app`, page composition in `src/features/landing`, and the Tailwind CSS 4 entry in `src/styles/index.css`.

Vite renders the React page at build time. Only the static files in `dist/` belong on a public site. Keep business documents and review artifacts private.

Edit `src/config/site.ts` for the brand, metadata, approved HTTPS pilot URL and production origin. Use an absolute HTTPS origin without a trailing slash. An empty pilot URL keeps both actions linked to the sample transcript. No form, audio, tracking or calling service is connected. Update the preview-specific tests when activating a real destination.

Run `node scripts/preview-image.mjs` with local Chrome installed after changing the brand or headline, then rebuild. The 1200 × 630 social image is in `public/social.png`.

## Commands

| npm run               | Purpose                                                                      |
| --------------------- | ---------------------------------------------------------------------------- |
| dev                   | Start Vite locally                                                           |
| build                 | Type-check and generate dist                                                 |
| preview               | Serve the last production build                                              |
| typecheck             | Check source, tests and TypeScript configuration files                       |
| lint / lint:fix       | Check code or apply automatic ESLint fixes                                   |
| format / format:check | Write or verify formatting and Tailwind class order                          |
| test / test:watch     | Run Vitest once or watch for changes                                         |
| test:e2e              | Exercise the last build in Chrome on port 4287 using Playwright and axe      |
| validate              | Run lint, formatting checks, unit tests, type-check, build and browser tests |

## Testing and environment

The application requires no environment variables. Treat `VITE_` variables as public. Never include secrets.

The optional test variable `PLAYWRIGHT_CHANNEL` defaults to `chrome`. For Chromium run `npx playwright install chromium` and set the channel to `chromium`.

The browser suite saves full-page images in `test-results/`. Set `VISUAL_BASELINE_DIR` to a folder of approved PNGs named by width (320, 375, 390, 768, 1024, 1440 and 1920, each followed by .png) to enable exact comparison without rewriting originals. Use matching OS, browser and fonts. Without baselines the suite still checks behavior, console errors, accessibility and overflow. Review typography and overlap before approving changes.

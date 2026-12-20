# Savioo-Solutions

## Saarthi marketing page

Use Node 24.15 or a later Node 24 release and npm 11. From the repository root run

```sh
npm run setup
npm run dev
```

Setup installs the root and lint lockfiles. Run `npm run setup:ci` to include the API generator. The private `tools/lint` package supplies the older compiler API required by typescript-eslint. Application checks use TypeScript 7.

## Architecture

Vite inserts metadata and page markup into the two comment markers in index.html. Native anchors and details elements handle navigation and FAQs. The shell lives in `src/app`, page composition in `src/features/landing`, and the Tailwind CSS 4 entry in `src/styles/index.css`.

Vite renders the React page at build time. Only the static files in `dist/` belong on a public site. Keep business documents and review artifacts private.

Edit `src/config/site.ts` for the brand, metadata, approved HTTPS pilot URL and production origin. Use an absolute HTTPS origin without a trailing slash. An empty pilot URL keeps both actions linked to the sample transcript. The public landing page runs without a backend connection. Update the preview-specific tests when activating a real destination.

Run `node scripts/preview-image.mjs` with local Chrome installed after changing the brand or headline, then rebuild. The 1200 × 630 social image is in `public/social.png`.

## Commands

| npm run               | Purpose                                                                   |
| --------------------- | ------------------------------------------------------------------------- |
| dev                   | Start Vite locally                                                        |
| build                 | Type-check and generate dist                                              |
| preview               | Serve the last production build                                           |
| typecheck             | Check source, tests and TypeScript configuration files                    |
| lint / lint:fix       | Check code or apply automatic ESLint fixes                                |
| format / format:check | Write or verify formatting and Tailwind class order                       |
| test / test:watch     | Run Vitest once or watch for changes                                      |
| test:e2e              | Exercise the last build in Chrome on port 4287 using Playwright and axe   |
| validate              | Run lint, formatting, type-check and build, plus local tests when present |

## Testing and environment

The landing page requires no environment variables. Treat `VITE_` variables as public. Never include secrets.

The test suites in `tests/`, `vitest.config.ts` and `playwright.config.ts` stay local. A fresh clone can run `npm run validate` without them and will report the skipped suites. The individual test commands require the local files. Validation fails if only part of the local setup is present.

The optional test variable `PLAYWRIGHT_CHANNEL` defaults to `chrome`. For Chromium run `npx playwright install chromium` and set the channel to `chromium`.

The browser suite saves full-page images in `test-results/`. Set `VISUAL_BASELINE_DIR` to a folder of approved PNGs named by width (320, 375, 390, 768, 1024, 1440 and 1920, each followed by .png) to enable exact comparison without rewriting originals. Use matching OS, browser and fonts. Without baselines the suite still checks behavior, console errors, accessibility and overflow. Review typography and overlap before approving changes.

## Staff and owner applications

Run `npm run setup` and `npm run dev` from this root. Open `/admin/login` for staff and `/app/login` for owners. `VAANI_BACKEND_URL` overrides the local API proxy. The production build outputs one `dist` directory. Amplify rewrites browser navigation under `/admin` and `/app` to `/admin/index.html`.

## Frontend delivery

[Frontend CI](.github/workflows/ci.yml) runs on pushes, pull requests and manual requests. It uses `npm run setup:ci` and `npm run ci` to check the generated API types, lint, formatting, console tests, types and production build. A headless browser checks the landing page, staff login and owner Google sign-in URL with external requests blocked or mocked. No AWS credentials or backend checkout are needed.

Use `main` for the Amplify production environment at `voice.savioo.in`. Set `VITE_API_ORIGIN=https://api.savioo.in` in that environment before building. Keep preview environments on their own approved API origin. Amplify runs the same npm checks and publishes only `dist`. It runs independently of GitHub Actions. Require the `frontend` check on pull requests to protect `main` before automatic deployment.

## API updates and integration tests

After `npm run setup:ci`, run `npm run sync:api` to copy the reviewed contract from `../Vaani/backend/openapi.json` and regenerate TypeScript types. Set `VAANI_BACKEND_DIR` to use a different backend directory. Review both generated files and run `npm run ci`.

For local browser journeys, start the test PostgreSQL service with `docker compose up -d` in the backend directory, leave `VITE_API_ORIGIN` unset and run `npm run e2e:console` here. The test server recreates its own `vaani_e2e` database and uses fake telephony. Use a disposable database server.

To enable [Vaani integration](.github/workflows/integration.yml), add the GitHub Actions secret `VAANI_READ_TOKEN` with read-only Contents access limited to `sivajisnehith/Vaani`. Run the workflow manually from `main` first. Set the Actions variable `VAANI_INTEGRATION_ENABLED=true` to run it on pushes to `main` and daily at 03:17 UTC. It compares the contract with Vaani main and runs browser journeys on a temporary PostgreSQL service. This separate check has no deployment permissions and runs outside both release pipelines.

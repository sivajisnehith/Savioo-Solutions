# Saarthi frontend engineering report

## Scope and original assessment

The baseline is the 15-file Git index present on arrival. The working tree matched that index. The homepage already used a Vite HTML transform and React static rendering, local fonts and native fragment links and disclosure controls. There was no client router, hydration, mutable application state, network API, form, tracking, secret or backend integration. No parent or local AGENTS.md was present. The refactor preserves the prior staged snapshot and changes the working tree only.

I checked each dependency against the manifest, lock and local installation. The runtime was Node 24.12.0 with npm 11.6.2. TypeScript 7.0.2, React and React DOM 19.3.1, Vite 8.4.4, Tailwind and its Vite plugin 4.3.5, Lucide React 1.92.0, Inter 5.3.2 and Instrument Serif 5.3.1 remain in place. No original locked package was removed or changed in version.

### Priority order

| Priority | Finding                                                                                                                                             | Resolution                                                                                                                                               |
| -------- | --------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Critical | No exposed secret, broken build or known critical dependency advisory found.                                                                        | Retain static rendering. Continue audits as advisories change.                                                                                           |
| High     | There was no reproducible project quality gate. A failed HTML insertion could quietly ship an empty page.                                           | Capture the baseline first. Check insertion markers, add browser tests against dist, then make validation repeatable.                                    |
| High     | The broad dev-server deny rule for every dist folder also blocked Vite's own browser client.                                                        | Limit the dist exclusion to the duplicate HTML entry. Verify development requests separately from production. Keep local tool and document restrictions. |
| Medium   | One 272-line component file mixed SEO, page composition, controls, sample dialogue and content. One 413-line stylesheet coupled most of the layout. | Split by ownership, preserve markup, import order, native controls and breakpoints, and verify with full-page image comparisons.                         |
| Medium   | Future pilot and origin strings had no URL checks. Strict TypeScript lacked indexed-access and optional-property checks.                            | Validate configured destinations at build time, expand compiler checks and exercise preview and configured modes.                                        |
| Low      | Customer styling depended on turn number. A rotated icon used an inline style.                                                                      | Style the speaker directly and select a Lucide arrow for each action. Keep the immutable waveform geometry.                                              |

## Final structure and file changes

```text
src/
  app/                App.tsx, Layout.tsx, Metadata.tsx
  config/             site.ts, links.ts
  features/landing/
    LandingPage.tsx, landing.content.ts
    components/       CallToAction.tsx, Transcript.tsx
    sections/         Hero.tsx, HowItWorks.tsx, PilotFit.tsx, Faq.tsx
  styles/             index.css, theme.css, base.css, layout.css,
                      transcript.css, sections.css, responsive.css
tests/
  unit/               landing.test.tsx, links.test.ts
  e2e/                landing.spec.ts
tools/lint/           package.json, package-lock.json, rules.js
```

- Replaced src/Page.tsx with the shell, metadata, landing components and content above. Moved src/site.ts to src/config/site.ts and extracted URL validation. Replaced src/style.css with the style modules above. No section was removed.
- Added all test and lint files in the tree, plus eslint.config.js, vitest.config.ts, playwright.config.ts, .editorconfig, .prettierrc, .prettierignore, AGENTS.md and this report.
- Updated README.md, .gitignore, package.json, package-lock.json, tsconfig.json, index.html, vite.config.ts and scripts/preview-image.mjs. The image generator explicitly references the browser document in its page callback. Public assets and amplify.yml are unchanged.
- Local screenshots, reports and diagnostics are excluded from Git. The private documents and other packages are outside this refactor.

## Architecture and standards

[React static rendering](https://react.dev/reference/react-dom/server/renderToStaticMarkup) and [Vite HTML transforms](https://vite.dev/guide/api-plugin.html#transformindexhtml) keep the page indexable with no runtime bundle. The app composes layout and the landing feature. Following the [Bulletproof React structure guide](https://github.com/alan2207/bulletproof-react/blob/master/docs/project-structure.md), only the feature owns its sections, transcript, steps and FAQ. Relative imports are sufficient for this shallow graph. A traversal of local TS, TSX and CSS imports found no cycles or unresolved local dependencies. ESLint disallows reverse dependencies into the app. There is no provider, alias, barrel or state library to maintain.

The page uses pure named functions. Layout owns navigation, skip link, logo and footer. CallToAction selects the destination, label and arrow. Transcript maps stable turn IDs to speaker-specific markup. Waveform uses positional keys only for fixed SVG bars. The native details elements keep keyboard behavior without state duplication. [Tailwind theme variables](https://tailwindcss.com/docs/theme) define visual tokens and breakpoints. Explicit [source paths](https://tailwindcss.com/docs/detecting-classes-in-source-files) limit utility generation to app and feature code. Bespoke styles handle the original cascade and typography.

[Strict TypeScript](https://www.typescriptlang.org/tsconfig/strict.html) includes noImplicitAny and strictNullChecks. The compiler also checks indexed access, exact optional properties, unused locals and parameters, returns, switch fallthrough and explicit type imports. Flat [ESLint configuration](https://eslint.org/docs/latest/use/configure/configuration-files) checks hooks, types, imports and complexity. [Prettier](https://prettier.io/docs/install) sorts Tailwind classes. No handwritten source file exceeds 200 lines. There are no documented exceptions.

### Tool compatibility and reproducibility

- Added ESLint 10, @eslint/js, eslint-plugin-react-hooks, Prettier and its Tailwind plugin. The [typescript-eslint compatibility range](https://typescript-eslint.io/users/dependency-versions/) and package metadata for 8.76.0 exclude TypeScript 7. A workspace experiment reproduced a failure reading TypeFlags when npm hoisted ts-api-utils. The separate tools/lint lock pins the parser, TypeScript 6.0.3 and its ESLint peer. Only lint uses this API. Root tsc remains 7.0.2. Retire this exception after verifying native compiler support.
- Added [Vitest](https://vitest.dev/guide/) 5.1.2, jsdom, Testing Library React and DOM, Node 24 types, @playwright/test matching Playwright 1.66.0, and @axe-core/playwright. All are development tools. No new production dependencies.
- Verified both clean installs in a separate local copy. After npm pruned optional Tailwind WASM records during a lock rewrite, restored the original records and repeated root npm ci and build successfully. This verifies Windows. The Linux hosting environment remains untested.

## Verification results

| Measurement                     |        Before |                         After |
| ------------------------------- | ------------: | ----------------------------: |
| Handwritten files in src        |             3 |                            20 |
| Files above 200 lines in src    |             2 |                             0 |
| Largest source file             |     413 lines |                     101 lines |
| Direct compiler errors          |             0 |                             0 |
| Production build                |        Passed |                        Passed |
| npm lint / format checks        |   Unavailable | 0 errors or warnings / passed |
| Unit and component tests        | No npm script |                     14 passed |
| Browser tests                   | No npm script |                      7 passed |
| Known npm audit vulnerabilities |             0 |               0 in both locks |
| Production JavaScript           |       0 bytes |                       0 bytes |
| HTML                            |  12,254 bytes |                  12,378 bytes |
| CSS                             |   9,517 bytes |                  10,634 bytes |
| Lighthouse mobile transfer      |  99,795 bytes |                 100,080 bytes |
| LCP                             |        777 ms |                        763 ms |
| CLS                             |             0 |                             0 |
| Total blocking time             |          0 ms |                         68 ms |

The CSS and HTML increases reflect explicit tokens, generated utilities and semantic attributes. The mobile transfer increase was 285 bytes. The local Lighthouse runs each scored 100 for performance, accessibility, best practices and SEO. The small LCP difference and higher blocking time are single-run observations. They cannot establish a performance trend. There is no field INP measurement. [Web Vitals](https://web.dev/articles/vitals) targets apply to the 75th percentile of actual visits.

[Testing Library](https://testing-library.com/docs/guiding-principles/) tests verify visible dialogue, fallback actions, metadata, configured pilot links and rejected URL inputs. [Playwright](https://playwright.dev/docs/best-practices) checks focus, skip and section links, both actions, FAQ expansion and collapse, back-to-top, horizontal overflow, reduced motion, console errors and axe. Clean production snapshots used Chrome 158.0.8127.108 on Windows, width 320, 375, 390, 768, 1024, 1440 or 1920 pixels, height 900, fonts ready and reduced motion. All seven before/after full-page PNG pairs matched byte for byte. The extracted page text matched. Development checks with normal motion also found no overlapping major sections or visible targets under 24 pixels in either dimension.

## Security, accessibility and launch review

- Both URLs are trusted build settings. Validation rejects credential-bearing and non-HTTPS destinations and non-origin canonical settings. Review ownership before configuring them. The site reads no visitor redirect parameter. See [OWASP redirect guidance](https://cheatsheetseries.owasp.org/cheatsheets/Unvalidated_Redirects_and_Forwards_Cheat_Sheet.html). Configure TLS, caching and security headers on the host. No secrets belong in published files.
- Axe reported zero violations at each width before and after. The language attributes, transcript source, keyboard navigation, visible focus and reduced-motion fallback remain intact. [WCAG 2.2](https://www.w3.org/TR/WCAG22/) conformance still needs manual screen-reader, zoom and device checks. Inspect the tight header at 320 pixels before changing the wordmark.
- The real pilot destination and public origin remain empty. Canonical metadata is conditional and the social image remains relative until the origin is supplied. Retain the sample links until approval. Add an end-to-end conversion check when the real destination exists. No form, analytics events, audio player, mobile menu or remote loading/error states exist to test.
- Keep the current favicon, robots rule and static HTML. A one-page site with an unknown domain does not need speculative sitemap URLs or unverified business schema. Revisit structured data once business identity and the public origin are confirmed.
- Test Safari, Firefox and production hosting before release. Keep visual baselines tied to a consistent browser image. No deployment or Git commit was performed.

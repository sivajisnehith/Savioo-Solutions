---
name: react-typescript-engineering
description: Write, refactor, debug and test frontend code in this package using React 19, strict TypeScript 7, Vite 8 and Tailwind CSS 4. Use for TSX components, static rendering, styles, configuration and frontend tests. Skip for copywriting, business analysis and design-only requests.
---

# React and TypeScript engineering

Read the nearest AGENTS.md and inspect the affected module, its callers and tests. Check the installed versions before changing tooling. Keep the current rendering model, appearance, copy and interactions unless the request changes them.

## Decide where the code runs

- Trace the build from `index.html` through the Vite `transformIndexHtml` hook to `src/app/Metadata.tsx` and `src/app/App.tsx`. Preserve the insertion markers, pre-transform order and callback replacements. The callbacks keep dollar signs in generated text literal.
- React renders static markup under Node 24. Browser globals during render break builds. Event props, effects and state updates cannot power interactions in this output. Prefer links, fragment targets, native controls and CSS. For a disclosure, use `details` and `summary` and test Enter and Space.
- If a requested interaction genuinely requires JavaScript, identify the smallest interactive boundary, its loading cost and its no-script behavior. Keep unaffected sections static. Static markup cannot be hydrated directly.
- Exercise both development and production when editing Vite. A broad deny pattern covering every dist directory can block Vite's own client. Check failed requests as well as HTML status.

## Write the change

- Compose features in `src/app`. Keep components and typed content with their owning feature in `src/features`. Share only demonstrated reuse. Keep configuration independent of features and avoid circular imports. Use named exports, PascalCase TSX files and direct relative imports with extensions.
- Use readonly props, type-only imports and inferred return types for straightforward JSX. Model mutually exclusive states with discriminated unions. Give mutable lists stable IDs. Use `as const` for fixed data and `satisfies` to check its shape without widening it.
- Handle absent array entries explicitly. Omit optional properties when absent unless the contract permits explicit undefined. Narrow unknown external data before rendering. Avoid unsafe casts and non-null assertions.
- Validate external destinations at the configuration boundary in `src/config`. Keep URLs independent of request parameters. Render text as escaped JSX. Treat all public assets and VITE_ settings as public.
- Follow the repository size and complexity limits. Split by responsibility, such as rendering a list item separately from selecting the items. Avoid empty scaffolding, speculative hooks and wrappers with no behavior.

## Style and verify

- Use literal Tailwind class names. For variants map each typed key to a complete class string. Dynamic fragments can disappear from production CSS.
- `src/styles/index.css` disables automatic scanning. Check its explicit `@source` paths when introducing a new source directory. Use theme tokens in `src/styles/theme.css`. Preserve cascade order, responsive overrides, local font loading, focus indicators and reduced motion.
- Add Vitest tests for branching logic and React Testing Library assertions using roles and names. A DOM test can attach React handlers that the static page never ships. Verify actual interactions in Playwright against the production build.
- For a clean checkout run `npm run setup` to install both locks. Use root TypeScript 7 for `npm run typecheck`. The isolated `tools/lint` package supplies the older compiler API required by typescript-eslint. Keep the locks separate and recheck peer compatibility before changing this arrangement.
- Run focused checks during development, then `npm run validate` for code changes. For visual preservation use the README's `VISUAL_BASELINE_DIR` procedure with existing screenshots and the same browser and fonts. Report failures, checks skipped and any intentional differences.

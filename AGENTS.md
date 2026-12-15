# Engineering rules for the Saarthi frontend

For frontend code changes, use [$react-typescript-engineering](.agents/skills/react-typescript-engineering/SKILL.md). If the skill is absent from the session catalog, read the linked file directly. It covers writing, refactoring and testing React 19, TypeScript 7, Vite 8 and Tailwind CSS 4 code.

## Boundaries

- Work in the repository root. Read the current Git status and preserve unrelated changes. Never commit, push or deploy without explicit permission.
- Vite renders React to static HTML through the two markers in index.html. Keep the existing build-time rendering model and native interactions. A new browser runtime, API, analytics integration or dependency needs a concrete product use and an assessment of costs.
- src/app composes layout, metadata and features. Keep landing content, sections and controls in src/features/landing. A new independent feature gets its own kebab-case folder with a clear entry component and tests. Create only the directories it uses.
- Keep dependencies flowing from app to features to config. Avoid cross-feature imports, cycles and catch-all barrels. Move shared UI out of a feature only after a second real consumer appears.
- Keep brand and approved public destinations in src/config/site.ts. Never infer an external URL from query parameters. Validate new external inputs, use escaped JSX and keep credentials out of source, public files, VITE_ variables and build output.

## Implementation

- Prefer 100–150 lines or fewer per handwritten file. Split before 200 along responsibilities or record the exception. Prefer functions of 20–30 lines or fewer. ESLint checks a 50-line function limit excluding comments and blanks, complexity 10 and nesting depth 3 for TypeScript.
- Use named exports, PascalCase components and component files, camelCase functions and values, use-prefixed hooks, handle-prefixed handlers, on-prefixed callback props and kebab-case CSS files. Give list items stable identities.
- Use pure functions, small typed props and native HTML. Keep derived values in render. Introduce state, effects and memoisation only when necessary. Clean up effects.
- Keep strict TypeScript 7 checks. Prefer readonly contracts, type imports, inference and unknown with narrowing. Avoid any, non-null assertions, suppression comments and unchecked casts.
- Preserve approved copy, navigation, CTA behavior, metadata, fonts and visuals. Use literal Tailwind classes and tokens in src/styles/theme.css. Preserve import order and responsive overrides. Respect reduced motion and avoid layout shifts.
- Target WCAG 2.2 AA. Check accessible names, heading order, keyboard actions, focus visibility, contrast, alternative text and reflow. Keep the critical fonts and logo eager. Maintain zero client JavaScript while native controls suffice. Investigate LCP above 2.5 s, INP above 200 ms or CLS above 0.1 in field data.

## Verification

- Use Node 24 and npm. Run `npm run setup` for clean installs. Keep both locks. TypeScript 6 exists only for the lint parser. Check peer ranges and npm audit before changing dependencies. Never force peer resolution.
- Add Vitest and Testing Library coverage for new logic and Playwright coverage for user workflows. Run `npm run validate` before handoff. Use README instructions to compare unchanged designs with prior screenshots at all seven widths. Investigate changes before accepting new baselines.
- Report untested integrations and accessibility limitations. Keep internal documents, screenshots, local tool folders and secrets out of published assets. Only dist is public.

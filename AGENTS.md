# AGENTS.md

Notes for working in this repo. Compact, high-signal only.

## Stack & runtime

- **Bun** is the runtime and package manager — do not introduce `node`/`npm`/`pnpm` workflows. Install with `bun install`, run with `bun run index.ts` or `bun index.ts`.
- TypeScript, strict `tsconfig.json`. Notable flags an agent must respect:
  - `verbatimModuleSyntax: true` → use `import type` for types, never mix type and value in one import.
  - `noUncheckedIndexedAccess: true` → indexed access is `T | undefined`; guard accesses.
  - `noEmit: true`, `moduleResolution: "bundler"`, `allowImportingTsExtensions: true` → imports may include `.ts` extensions.
- `typescript` is a **peerDependency**, not installed here; `@types/bun` provides the runtime types.

## Commands

- No `package.json` scripts are defined — don't assume `npm run lint`/`test`/`build` exist. Run tools directly:
  - Typecheck: `bunx tsc --noEmit`
  - Run dev: `bun run index.ts`
  - Produce executable binary (end goal per README): `bun build --compile --outfile out/weather index.ts`
- No test, lint, or formatter config is present. Do not invent framework-specific steps; ask before adding one.

## App intent

- Weather CLI built against **OpenMeteo** (no API key, public endpoints). Two-step HTTP flow per lookup:
  1. Geocoding: `https://geocoding-api.open-meteo.com/v1/search?name=<city>&count=5&language=es&format=json` — returns up to 5 candidates; user picks from a numbered list when ambiguous (`geocodeMany` in `src/api.ts`).
  2. Forecast: `https://api.open-meteo.com/v1/forecast?latitude=<lat>&longitude=<lon>&current=temperature_2m` for current temperature; or `&daily=temperature_2m_max,temperature_2m_min,weather_code&forecast_days=7&timezone=auto` for the 7-day forecast (`forecast7` in `src/api.ts`).
- Features per README: default city, saved cities list, add/remove city, set default, °C settings unit toggle, 7-day forecast (menu option 6).
- WMO weather codes are translated to Spanish via `src/weatherCodes.ts`.
- Console UI uses ANSI colors (`src/colors.ts`): cyan for menu/titles, yellow for temperatures, green for success, red for errors, dim for hints/prompts. Colors auto-disable when `process.stdout.isTTY === false`.
- README and console UI are **Spanish** — keep user-facing strings and menu text in Spanish to match the existing spec.

## Conventions

- Only one commit so far (`first commit`), commit message in English. Match whatever the surrounding history uses as the repo grows; default to English commit messages unless later commits establish otherwise.
- Keep the entrypoint at repo root `index.ts` (declared as `"module": "index.ts"` in `package.json`); the compiled binary is written to `out/` (gitignored).
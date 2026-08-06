# AGENTS.md

Notes for working in this repo. Compact, high-signal only.

## Stack & runtime

- **Bun** is the runtime and package manager — do not introduce `node`/`npm`/`pnpm` workflows. Install with `bun install`, run with `bun run src/index.ts` or `bun src/index.ts`.
- TypeScript, strict `tsconfig.json`. Notable flags an agent must respect:
  - `verbatimModuleSyntax: true` → use `import type` for types, never mix type and value in one import.
  - `noUncheckedIndexedAccess: true` → indexed access is `T | undefined`; guard accesses.
  - `noEmit: true`, `moduleResolution: "bundler"`, `allowImportingTsExtensions: true` → imports may include `.ts` extensions.
- `typescript` is a **peerDependency**, not installed here; `@types/bun` provides the runtime types.

## Commands

- `package.json` now defines scripts:
  - `bun run dev` — CLI con `--watch`.
  - `bun run start` — CLI normal.
  - `bun run test` — `bun test --isolate` (cada archivo en global aislado; **siempre** usar `bun run test`, no `bun test` directo, porque los `mock.module` de un archivo contaminan el módulo cache de otro sin el flag `--isolate`).
  - `bun run typecheck` — `bunx tsc --noEmit`.
  - `bun run build` — **`bun run test && bun build --compile --outfile out/weather src/index.ts`**: el binario no se compila si algún test falla.
- No lint/formatter config is present. Do not invent framework-specific steps; ask before adding one.
- Tests use `bun:test` (zero extra deps, types via `@types/bun`). Tests live under `test/` mirroring `src/`:
  ```
  test/
  ├── _helpers/mocks.ts    # tipos + factory de estado mutable para input/settingsStorage
  ├── api/                 # geocoding.test.ts, weather.test.ts (mock globalThis.fetch)
  ├── actions/             # una por acción + dispatch.test.ts (mock dependencias profundas)
  ├── presentation/        # output, menu (spyOn console.log), input (integración vía Bun.spawn)
  ├── storage/             # citiesStorage (puro) + settingsStorage (mock.module("node:os") homedir→tmp)
  └── utils/               # constants, format, weatherCodes, colors (sin TTY → identidad)
  ```
- Patrones de mock que **un agente debe respetar al añadir tests**:
  - `mock.module(ruta)` debe registrarse **antes** del primer `import` del módulo que lo consume (top-level `await mock.module(...)` seguido de `await import(...)`), y el estado mutable se resetea en `beforeEach` sin re-registrar el mock.
  - **No mockear módulos fuente de `src/actions/*` en `dispatch.test.ts`** — contamina otros tests que los importan reales. Mockear dependencias profundas (`presentation/input`, `storage/settingsStorage`, `api/*`) y dejar que `dispatch` enrute a las acciones reales (hacen early-return con `cfg` vacío).
  - `bun test --isolate` es obligatorio; sin él, los mocks de un archivo persisten al siguiente.
  - `globalThis.fetch = mock(...)` se asigna vía `(globalThis as any).fetch =` para satisfacer `typeof fetch` (que exige `.preconnect`).

## App intent

- Weather CLI built against **OpenMeteo** (no API key, public endpoints). Two-step HTTP flow per lookup:
  1. Geocoding: `https://geocoding-api.open-meteo.com/v1/search?name=<city>&count=5&language=es&format=json` — returns up to 5 candidates; user picks from a numbered list when ambiguous (`geocodeMany` in `src/api/geocoding.ts`).
  2. Forecast: `https://api.open-meteo.com/v1/forecast?latitude=<lat>&longitude=<lon>&current=temperature_2m` for current temperature; or `&daily=temperature_2m_max,temperature_2m_min,weather_code&forecast_days=7&timezone=auto` for the 7-day forecast (`forecast7` in `src/api/weather.ts`).
- Features per README: default city, saved cities list, add/remove city, set default, °C settings unit toggle, 7-day forecast (menu option 6).
- WMO weather codes are translated to Spanish via `src/utils/weatherCodes.ts`.
- Console UI uses ANSI colors (`src/utils/colors.ts`): cyan for menu/titles, yellow for temperatures, green for success, red for errors, dim for hints/prompts. Colors auto-disable when `process.stdout.isTTY === false`.
- README and console UI are **Spanish** — keep user-facing strings and menu text in Spanish to match the existing spec.

## Project structure (`src/`)

```
src/
├── actions/            # acciones del menú (un archivo por acción) + index.ts con dispatch()
├── presentation/       # input.ts (prompt/EOFError/pause), menu.ts (printMenu), output.ts (ok/err/tempStr)
├── storage/            # citiesStorage.ts (CRUD de ciudades) + settingsStorage.ts (config, load/save, toggleUnit)
├── types/              # City.ts (City, Config), Weather.ts (Unit, Forecast*, DailyDay), MenuOption.ts
├── api/                # geocoding.ts + weather.ts (endpoints OpenMeteo)
├── utils/              # colors.ts, weatherCodes.ts, constants.ts, format.ts (cityLabel/unitSymbol/formatTemp)
└── index.ts            # punto de entrada CLI (loadConfig → bucle printMenu/promptOption/dispatch)
```

## Conventions

- Only one commit so far (`first commit`), commit message in English. Match whatever the surrounding history uses as the repo grows; default to English commit messages unless later commits establish otherwise.
- Keep the entrypoint at `src/index.ts` (declared as `"module": "src/index.ts"` in `package.json`); the compiled binary is written to `out/` (gitignored). The legacy repo-root `index.ts` no longer exists.
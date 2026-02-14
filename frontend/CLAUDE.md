# OncSim — Agent Rules

> **Monorepo structure:** Backend (engine) and Frontend (Next.js app) are separated.

## Repository Structure

```
/cancer/
├── backend/                  ← Engine source of truth (pure TypeScript)
│   ├── src/engine/           ← Growth models, treatments, solvers
│   ├── src/types/            ← Backend type definitions
│   ├── tests/                ← Engine unit tests (vitest)
│   └── package.json
│
├── frontend/                 ← Next.js application (this folder)
│   ├── src/app/              ← Pages and routes
│   ├── src/components/       ← React components
│   ├── src/engine/           ← Adapted copy of backend engine
│   ├── src/hooks/            ← React hooks
│   ├── src/lib/              ← Utilities and constants
│   ├── src/types/            ← Frontend type definitions
│   └── package.json
│
└── package.json              ← Root workspace
```

## Zone Map (Frontend)

| Agent        | OWNS                                           | READS ONLY                      |
| ------------ | ---------------------------------------------- | ------------------------------- |
| **Engine**   | `backend/src/engine/**`, `backend/src/types/**`, `backend/tests/**` | nothing          |
| **Render**   | `frontend/src/components/visualization/**`     | `/src/types`, `/src/engine`     |
| **Controls** | `frontend/src/components/controls/**`, `frontend/src/hooks/**` | `/src/types`, `/src/engine` |
| **Shell**    | `frontend/src/app/**`, `frontend/src/lib/**`, `frontend/public/**` | `/src/types`, `/src/components` |

### Zone Details

**Zone 1 — Engine** (pure math, zero React)

- **Source of truth:** `backend/src/engine/**`
- Growth models: exponential, logistic, Gompertz
- Treatment models: chemotherapy, radiation (LQ model), immunotherapy, combination
- ODE solver (RK4 scalar + vector)
- Tier 3: Drug resistance, tumor heterogeneity
- All functions are **pure** — no side effects, no DOM, no React
- Frontend has an adapted copy at `frontend/src/engine/` with type conversions
- Backend types: `backend/src/types/index.ts`
- Frontend types: `frontend/src/types/index.ts` (simplified for UI)
- Engine types in frontend: `frontend/src/types/engine-types.ts` (copy of backend types)

**Zone 2 — Render** (visual output only)

- `TumorVisualization3D.tsx` — Three.js / @react-three/fiber sphere
- `GrowthCurveChart.tsx` — Recharts line chart
- `TimelineSlider.tsx` — day scrubber
- Imports types from `@/types` and engine functions from `@/engine`

**Zone 3 — Controls** (user input + state)

- `SimulatorPanel.tsx` — main layout wrapper
- `ParameterControls.tsx` — sliders for growth rate, carrying capacity, etc.
- `ModelSelector.tsx` — toggle between growth models
- `CancerPresetPicker.tsx` — pick cancer type
- `TreatmentToggle.tsx` — enable/configure treatments
- `MathExplainer.tsx` — plain-English equation explanations
- `useSimulation.ts` — core simulation hook
- `useAnimationFrame.ts` — requestAnimationFrame hook

**Zone 4 — Shell** (Next.js app chrome)

- `/src/app/layout.tsx` — root layout, fonts, metadata
- `/src/app/page.tsx` — landing page
- `/src/app/simulator/page.tsx` — simulator page (composes Zones 2+3)
- `/src/lib/constants.ts` — cancer presets, model info, defaults
- `/src/lib/formatters.ts` — volume/cell/day formatting utilities
- `/src/app/globals.css` — Tailwind base + dark theme

## Type System

The frontend and backend use different type systems:

**Frontend types** (`frontend/src/types/index.ts`):
- `SimulationConfig` with `timeStepDays`, `cancerPreset`
- `TreatmentConfig` with `type: 'none' | 'radiation' | 'chemotherapy' | 'immunotherapy'`
- `SimulationOutput` with `timePoints[]`, `volumes[]`, `cellCounts[]`

**Backend types** (`frontend/src/types/engine-types.ts`):
- `SimulationConfig` with `timeStep` (no cancerPreset)
- `TreatmentConfig` as union of `RadiationConfig | ChemotherapyConfig | ImmunotherapyConfig`
- `SimulationOutput` with `data: SimulationDataPoint[]`

The `frontend/src/engine/index.ts` exports an adapted `runSimulation` that:
1. Converts frontend config to backend config
2. Converts frontend treatment to backend treatment
3. Runs the backend engine
4. Converts output back to frontend format

## Tech Rules

1. **TypeScript strict.** No `any`. No `as unknown as X` hacks.
2. **Tailwind only.** No CSS modules. No inline `style={{}}` except for dynamic Three.js values.
3. **All math functions are pure.** `(input) => output`. No mutations. No side effects.
4. **Every equation gets a JSDoc** explaining the biology in plain English.
5. **Dark mode default.** Teal `#14b8a6` accent on slate `#0f172a` base.
6. **Import aliases:**
   - `@/engine` → `./src/engine`
   - `@/types` → `./src/types`
   - `@/components` → `./src/components`
   - `@/hooks` → `./src/hooks`
   - `@/lib` → `./src/lib`

## Conventions

- File names: PascalCase for components, camelCase for utilities/hooks
- One component per file
- Hooks start with `use`
- Test files: `<name>.test.ts` in `backend/tests/engine/`
- Export barrel files where sensible (`index.ts`)

## Commands

```bash
# From root (/cancer/)
npm run dev              # Start frontend dev server
npm run test:backend     # Run backend tests
npm run test:frontend    # Run frontend tests
npm run typecheck        # Typecheck both

# From backend/
npm test                 # Run vitest
npx tsc --noEmit         # Typecheck

# From frontend/
npm run dev              # Start dev server
npm run build            # Production build
npx tsc --noEmit         # Typecheck
```

## Git / PR Rules

- Each agent works on a feature branch: `engine/*`, `render/*`, `controls/*`, `shell/*`
- Never merge without passing `npx tsc --noEmit` and `npx vitest run`
- The shared contract (`frontend/src/types/index.ts`) changes require all agents to pull

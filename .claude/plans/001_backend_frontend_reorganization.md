# Plan 001: Backend / Frontend Folder Reorganization

> Archived migration plan. These paths were relative to the old repository root.
> The workspace has been reorganized. Follow the root README for setup.

## Goal

Reorganize the entire `/cancer/` repository into two top-level folders — `backend/` and `frontend/` — so the simulation engine and the Next.js app are cleanly separated. Then wire the frontend to import from the backend engine.

---

## Current Structure (BEFORE)

```
/cancer/
├── src/                      ← BACKEND (fully implemented engine)
│   ├── engine/
│   │   ├── index.ts              (barrel exports + runSimulation + runComparison)
│   │   ├── solver.ts             (RK4 scalar + vector ODE solver)
│   │   ├── presets.ts            (8 cancer presets)
│   │   ├── models/
│   │   │   ├── exponential.ts
│   │   │   ├── logistic.ts
│   │   │   ├── gompertz.ts
│   │   │   ├── drugResistance.ts
│   │   │   └── tumorHeterogeneity.ts
│   │   └── treatment/
│   │       ├── radiation.ts
│   │       ├── chemotherapy.ts
│   │       ├── immunotherapy.ts
│   │       └── combination.ts
│   └── types/
│       └── index.ts              (all shared type definitions)
├── tests/                    ← BACKEND TESTS
│   └── engine/
│       ├── solver.test.ts
│       ├── gompertz.test.ts
│       ├── treatment.test.ts
│       └── tier3.test.ts
├── package.json              ← BACKEND package (tumor-growth-engine)
├── tsconfig.json             ← BACKEND tsconfig
├── vitest.config.ts          ← BACKEND vitest config
│
├── oncsim/                   ← FRONTEND (Next.js app, engine stubs are EMPTY)
│   ├── src/
│   │   ├── app/              (pages: landing, simulator)
│   │   ├── components/       (controls + visualization)
│   │   ├── hooks/            (useSimulation, useAnimationFrame)
│   │   ├── lib/              (constants, formatters)
│   │   ├── engine/           ← EMPTY STUBS — every file is just export {}
│   │   └── types/            (oncsim-specific type definitions)
│   ├── tests/                ← EMPTY STUBS
│   ├── CLAUDE.md
│   ├── package.json          (Next.js app config)
│   ├── tsconfig.json
│   ├── tailwind.config.ts
│   └── next.config.js
│
├── .claude/
│   ├── agents/               (front.md, frontend-developer.md)
│   ├── plans/                ← THIS FOLDER (plans for Claude)
│   └── settings.local.json
└── node_modules/
```

---

## Target Structure (AFTER)

```
/cancer/
├── backend/                  ← ALL engine code lives here
│   ├── src/
│   │   ├── engine/
│   │   │   ├── index.ts
│   │   │   ├── solver.ts
│   │   │   ├── presets.ts
│   │   │   ├── models/
│   │   │   │   ├── exponential.ts
│   │   │   │   ├── logistic.ts
│   │   │   │   ├── gompertz.ts
│   │   │   │   ├── drugResistance.ts
│   │   │   │   └── tumorHeterogeneity.ts
│   │   │   └── treatment/
│   │   │       ├── radiation.ts
│   │   │       ├── chemotherapy.ts
│   │   │       ├── immunotherapy.ts
│   │   │       └── combination.ts
│   │   └── types/
│   │       └── index.ts
│   ├── tests/
│   │   └── engine/
│   │       ├── solver.test.ts
│   │       ├── gompertz.test.ts
│   │       ├── treatment.test.ts
│   │       └── tier3.test.ts
│   ├── package.json
│   ├── tsconfig.json
│   └── vitest.config.ts
│
├── frontend/                 ← Next.js app (renamed from oncsim/)
│   ├── src/
│   │   ├── app/
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── lib/
│   │   ├── engine/           ← REPLACED: no more stubs, imports from backend
│   │   └── types/
│   ├── tests/
│   ├── CLAUDE.md
│   ├── package.json
│   ├── tsconfig.json
│   ├── tailwind.config.ts
│   └── next.config.js
│
├── .claude/
│   ├── agents/
│   └── plans/
└── package.json              ← Root workspace package.json (NEW)
```

---

## Step-by-Step Implementation

### Phase 1 — Create folder structure and move backend files

**1.1** Create the `backend/` directory:

```bash
mkdir -p ./backend
```

**1.2** Move root-level backend source files into `backend/`:

```bash
mv ./src ./backend/src
mv ./tests ./backend/tests
mv ./vitest.config.ts ./backend/vitest.config.ts
mv ./tsconfig.json ./backend/tsconfig.json
mv ./package.json ./backend/package.json
mv ./package-lock.json ./backend/package-lock.json
```

**1.3** Move the `node_modules/` at root level into `backend/`:

```bash
mv ./node_modules ./backend/node_modules
```

---

### Phase 2 — Rename oncsim to frontend

**2.1** Rename the `oncsim/` directory to `frontend/`:

```bash
mv ./oncsim ./frontend
```

---

### Phase 3 — Update backend import paths

**3.1** Update `backend/tsconfig.json` — ensure `rootDir` and `paths` are correct:

- `rootDir` should be `"."` (relative to `backend/`)
- `paths` should map `"@/*"` to `["./src/*"]`
- `include` should be `["src/**/*", "tests/**/*"]`

**3.2** Update `backend/vitest.config.ts` — ensure test include pattern still works:

- `include: ['tests/**/*.test.ts']` — no change needed (paths are relative)

**3.3** Verify all imports in `backend/src/engine/` and `backend/tests/` use relative paths (e.g., `../../src/engine`). These are already relative, so they should work without changes.

---

### Phase 4 — Wire frontend engine to use real implementations

> [!IMPORTANT]
> This is the most critical phase. The frontend currently has **empty engine stubs** that export nothing. We need to replace them with a bridge that re-exports from the backend, OR copy the backend engine into the frontend with adapted types.

**Recommended approach: Copy & Adapt**

Since Next.js needs the engine code to be within its own `src/` tree for the `@/engine` path alias to work, we should:

**4.1** Delete the empty stub files in `frontend/src/engine/`:

```bash
rm -rf ./frontend/src/engine/*
rm -rf ./frontend/tests/engine/*
```

**4.2** Copy the implemented engine files from backend into the frontend:

```bash
cp -r ./backend/src/engine/* ./frontend/src/engine/
cp ./backend/src/types/index.ts ./frontend/src/types/engine-types.ts
```

**4.3** Create an adapter file at `frontend/src/engine/adapter.ts` that:

- Imports from the backend engine types (`engine-types.ts`)
- Re-exports functions mapped to the oncsim type interfaces (`SimulationConfig`, `TreatmentConfig`, `SimulationOutput` as defined in `frontend/src/types/index.ts`)
- Converts between the two type systems (e.g., `data: SimulationDataPoint[]` → `timePoints: number[], volumes: number[], cellCounts: number[]`)

**4.4** Update `frontend/src/engine/index.ts` to export `runSimulation` and all needed functions through the adapter, matching the API that `useSimulation.ts` expects.

**4.5** Update import paths in the copied engine files:

- Change all `../../types` imports to `@/types/engine-types` or relative paths within the frontend tree
- Ensure no imports reference `../src/` patterns that don't exist in the frontend

---

### Phase 5 — Create root workspace package.json

**5.1** Create a new root `package.json` at `/cancer/package.json`:

```json
{
  "name": "oncsim-workspace",
  "version": "1.0.0",
  "private": true,
  "workspaces": ["backend", "frontend"],
  "scripts": {
    "dev": "cd frontend && npm run dev",
    "test:backend": "cd backend && npm test",
    "test:frontend": "cd frontend && npm test",
    "typecheck": "cd backend && npm run typecheck && cd ../frontend && npm run typecheck"
  }
}
```

---

### Phase 6 — Update CLAUDE.md

**6.1** Update `frontend/CLAUDE.md` to reflect the new folder structure:

- Change zone map paths from `/src/engine/**` to `backend/src/engine/**`
- Document that the backend folder contains the engine source of truth
- Update the "Zone 1 — Engine" section to point to `backend/`

---

## Verification Plan

### Automated Tests

**Test 1 — Backend engine tests still pass:**

```bash
cd ./backend && npm test
```

Expected: All 4 test files pass (solver, gompertz, treatment, tier3).

**Test 2 — Backend typecheck passes:**

```bash
cd ./backend && npx tsc --noEmit
```

Expected: No type errors.

**Test 3 — Frontend typecheck passes:**

```bash
cd ./frontend && npx tsc --noEmit
```

Expected: No type errors.

**Test 4 — Frontend builds successfully:**

```bash
cd ./frontend && npm run build
```

Expected: Next.js production build completes without errors.

**Test 5 — Frontend dev server starts:**

```bash
cd ./frontend && npm run dev
```

Expected: Server starts on localhost:3000 without errors.

### Manual Verification

After all automated tests pass, open `http://localhost:3000/simulator` in a browser and verify:

1. The simulator page loads without errors
2. You can select different cancer presets
3. You can toggle between growth models
4. The 3D tumor visualization renders
5. The growth curve chart displays data
6. Play/pause/reset controls work

---

## Files Modified Summary

| Action | File                             | Description        |
| ------ | -------------------------------- | ------------------ |
| MOVE   | `src/` → `backend/src/`          | Engine source code |
| MOVE   | `tests/` → `backend/tests/`      | Engine test files  |
| MOVE   | `vitest.config.ts` → `backend/`  | Test config        |
| MOVE   | `tsconfig.json` → `backend/`     | TS config          |
| MOVE   | `package.json` → `backend/`      | Backend deps       |
| RENAME | `oncsim/` → `frontend/`          | Next.js app        |
| DELETE | `frontend/src/engine/*` (stubs)  | Remove empty stubs |
| NEW    | `frontend/src/engine/*` (real)   | Copy from backend  |
| NEW    | `frontend/src/engine/adapter.ts` | Type bridge        |
| NEW    | Root `package.json`              | Workspace config   |
| MODIFY | `frontend/CLAUDE.md`             | Update paths       |

---

> [!CAUTION]
> Before implementing, make sure to commit current state to git so the move operations are reversible.

# OncSim

Educational simulation with a Next.js frontend and a TypeScript model library.
Use synthetic examples only. This project is for education and has not been
validated for clinical decisions.

## Repository layout

- `backend/` — Pure TypeScript tumor growth engine (RK4 ODE solver; Exponential, Logistic, and Gompertz growth; chemotherapy, radiation LQ, immunotherapy, combination therapy, drug resistance, and tumor heterogeneity models) and Vitest unit tests.
- `frontend/` — Next.js App Router web application with interactive 3D tumor visualization, Recharts growth curves, parameter controls, and a browser-adapted engine entry point (`frontend/src/engine/`).

## Local development

Use Node.js 22.x (22.13+) or 24 and later. Run all commands at the repository root. The npm
workspaces share one lockfile.

```sh
npm ci
npm test
npm run typecheck
npm run lint
npm run build
```

Use `npm run dev` for the frontend development server. Fonts come from npm
and are bundled locally. Changing dependencies in either workspace should also
update the root `package-lock.json`. Keep generated folders and local settings
out of Git.

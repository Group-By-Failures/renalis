---
trigger: model_decision
description: Rules for RENALIS React frontend components, JavaScript/JSX conventions, Vite, React Router, TanStack Query, React Hook Form, Zod, Tailwind CSS, and oxlint.
---

# RENALIS Frontend Rules

Follow `AGENTS.md` for frontend boundaries and use the `react-development` skill for the UI implementation workflow.

## Language and Stack Alignment

- Write frontend code in **JavaScript** (`.js`/`.jsx`), not TypeScript.
- Match the repository's configured stack in `package.json` and `vite.config.js`: React, Vite, React Router, TanStack Query, React Hook Form, Zod, Tailwind CSS, and `oxlint` (`npm run lint`). Use Recharts for clinical charts when visualization is required.
- Route backend requests through `/api` (proxied to `http://localhost:8000` in development) and do not invent unimplemented endpoints.

## State, Forms, and Boundaries

- Use TanStack Query for server state and caching; avoid duplicating server data in ad-hoc local state.
- Use React Hook Form with Zod resolvers for form state and client-side input validation.
- Keep `src/lib/auth.jsx` and `ProtectedRoute` aligned with backend JWT auth and roles (`NURSE`, `NEPHROLOGIST`, `ADMIN`); do not rely on mock data (`src/data/mock.js`) once live endpoints are integrated, and never treat client-side checks as authoritative security.
- Never move database constraints or authoritative clinical rules into React components.

## UI Quality and Verification

- Reuse existing components under `src/components/` (`Layout.jsx`, `BayCard.jsx`, `StatusBadge.jsx`, `ConfirmDialog.jsx`) and maintain the Tailwind CSS design system.
- Handle loading, error, empty, and success states explicitly in every data-driven view.
- Run `npm run lint` and `npm run build` after frontend changes to catch `oxlint` and Vite issues.

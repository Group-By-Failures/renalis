# RENALIS Frontend — Sprint 1

React + Vite + Tailwind CSS frontend for the **Patient & Dialysis Session Management** system.

Matches the wireframes and design decisions in *Renalis Sprint 1 System Design* (28 Nov 2026).

## Stack

| Area | Choice |
|------|--------|
| Framework | React 18 + Vite |
| Routing | React Router 7 |
| Data | TanStack Query (ready for API) |
| Forms | React Hook Form + Zod (schemas ready to wire) |
| Styling | Tailwind CSS 4 |
| Icons | Lucide React |

## Screens implemented (exact wireframe fidelity)

| Route | Screen | Wireframe |
|-------|--------|-----------|
| `/login` | Demo login (pick staff identity) | — |
| `/dashboard` | Ward overview, KPIs, bay board, today's schedule | W1 |
| `/patients` | Patient list with fuzzy search + filters | W2 |
| `/patients/:id` | Profile, comorbidities, session history | W3 |
| `/sessions/schedule` | Schedule with machine recommendation panel | W4 |
| `/sessions/:id/start` | 3-step start wizard + pre-dialysis checklist | W5 |
| `/sessions/:id` | Session detail + close / emergency stop | W6 |
| `/machines` | Machine board + sterilization / maintenance actions | — |
| `/staff` | Staff table (ADMIN) | — |

## Quick start

```bash
cd renalis-frontend
npm install
npm run dev
```

Open http://localhost:5173

### Demo login

Pick any staff identity:

- **A. Rahman** (NURSE) — full clinical flows
- **Dr. S. Chowdhury** (NEPHROLOGIST) — patient edit + schedule
- **M. Islam** (ADMIN) — staff + machine maintenance

No backend is required for the demo; all data is mocked to match the design document seed. When the FastAPI backend is available, point the Vite proxy (`vite.config.js`) at it and swap the mock hooks for real `fetch` / TanStack Query calls against `/api/v1`.

## Design rules honoured

- Status communicated by **text + colour + shape** (never colour alone)
- Confirmation dialogs for start / close / emergency stop (patient name + bay repeated)
- Computed values (target UF, recommended duration, recommended machine) are read-only and come from the “server” (mock functions mirroring DB logic)
- Role-based menu and route guards (NURSE / NEPHROLOGIST / ADMIN)
- Times displayed in a fixed demo date (Asia/Dhaka context)
- Error codes RN001–RN009 mapped to human messages (ready for API error envelope)

## Project layout

```
src/
  api/          # (placeholder for real client)
  components/   # StatusBadge, BayCard, Layout, ConfirmDialog
  data/mock.js  # Seed data matching design doc
  hooks/        # (placeholder)
  lib/          # auth, utils, error messages
  pages/        # All screens
  App.jsx
  main.jsx
  index.css     # Tailwind + theme tokens
```

## Next steps (when backend lands)

1. Replace mock imports with TanStack Query hooks that call `/api/v1/...`
2. Wire React Hook Form + Zod schemas to the Pydantic models
3. Enable 10 s polling on `useWardOverview` (already structured for it)
4. Swap demo login for real JWT from `POST /auth/demo-login`

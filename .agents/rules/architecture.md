---
trigger: always_on
---

# RENALIS Architecture Rules

`AGENTS.md` at the repository root is the central instruction source for RENALIS. Follow it alongside these workspace-level architectural boundaries.

## Clinical System Identity

- RENALIS is a real-time dialysis patient monitoring and early complication warning system, not a generic CRUD app.
- Never invent clinical thresholds, treatment recommendations, or medical rules.
- Never use real patient data in code, fixtures, mocks, or tests.
- Never hardcode credentials, JWT secrets, or database passwords.

## Three-Tier Separation of Responsibilities

Maintain strict boundaries across all three layers:

1. **Database (PostgreSQL 16 + Alembic)**
   - Owns persistent data, referential integrity, constraints, triggers, functions, and stored procedures for database-controlled lifecycle operations.
   - Authoritative source of clinical/business data integrity.
2. **Backend (Python 3.12 + FastAPI + Pydantic + Psycopg 3)**
   - Owns HTTP/WebSocket endpoints, JWT authentication, role-based authorization (`NURSE`, `NEPHROLOGIST`, `ADMIN`), Pydantic validation, service coordination, and Complex Event Processing (CEP).
   - Maps database errors to documented API error contracts (`RN001`–`RN009`) without duplicating database safety rules or leaking raw DB exceptions.
3. **Frontend (React + JavaScript + Vite)**
   - Owns presentation, routing, form UX, and user interaction only.
   - Communicates with the backend via `/api` (proxied to `http://localhost:8000` in `vite.config.js`) and WebSockets.
   - Must not implement authoritative clinical rules, database logic, or bypass backend authorization.

## Real-Time Monitoring and CEP

- Preserve temporal ordering and window semantics for incoming clinical events; account for delayed, duplicate, and out-of-order events.
- Keep CEP thresholds configurable rather than scattering magic numbers.
- Keep async handlers non-blocking and ensure WebSocket connections handle disconnects and errors safely.

## Repository Scope and Change Discipline

- Inspect existing files before assuming an endpoint, table, or module exists (for example, the frontend scaffold currently lives at the repo root while backend and Alembic directories are added as sprints progress).
- Keep changes focused on the requested sprint scope, avoid modifying unrelated files, and never introduce new dependencies without justifying them.
- For detailed code review criteria, use the `code-review` skill.

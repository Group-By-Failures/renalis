---
trigger: model_decision
description: Rules for RENALIS testing and verification with Pytest, HTTPX, PostgreSQL constraint/rollback checks, WebSocket/CEP tests, and frontend/API verification.
---

# RENALIS Testing Rules

Follow `AGENTS.md` Section 9 for verification requirements and use the `testing-workflow` skill for the backend/database testing procedure.

## Test Frameworks and Isolation

- Use **Pytest** and **HTTPX** for backend API, authentication, error-contract, and integration tests.
- Isolate test database state (dedicated test DB/transactions/rollbacks) so tests are repeatable and never touch production.
- Use synthetic clinical/patient data only; never use real patient records.

## What Must Be Verified

- **Validation & Contracts**: Cover both valid and invalid inputs, `RN001`–`RN009` error mappings, and HTTP status codes.
- **Database Integrity**: Verify PostgreSQL constraints, triggers, foreign keys, stored procedures, and transaction rollbacks.
- **Auth & Roles**: Test unauthenticated access and role-restricted endpoints (`NURSE`, `NEPHROLOGIST`, `ADMIN`).
- **Real-Time & CEP**: Test WebSocket lifecycle/disconnect handling and CEP behavior under synthetic delayed, duplicate, and out-of-order event sequences.
- **Frontend**: Run `npm run lint` and `npm run build` (and any configured frontend test suite) when UI code changes.

## Honest Reporting

- Run relevant checks after your final edits and report the exact commands executed, scope, passed/failed counts, and any skipped or unrun checks.
- Never report unexecuted tests as passing.

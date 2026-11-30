---
trigger: model_decision
description: Rules for RENALIS Python 3.12 FastAPI backend endpoints, Pydantic schemas, JWT auth, psycopg 3 data access, RN001-RN009 error mapping, WebSockets, and CEP.
---

# RENALIS Backend Rules

Follow `AGENTS.md` for backend standards and use the `fastapi-development` skill for the endpoint implementation workflow.

## Layering and Data Access

- Keep FastAPI routers thin: separate HTTP/WebSocket transport, Pydantic request/response schemas, service/CEP coordination, and `psycopg` 3 database access.
- Call the designated PostgreSQL stored procedures/functions for database-controlled lifecycle operations; do not duplicate database integrity rules in Python.
- Do not invent undocumented API response shapes or endpoints.

## Error Contracts and Security

- Preserve the documented `RN001`–`RN009` error contracts by catching specific database/domain errors and translating them into consistent HTTP status codes and payloads.
- Never expose raw database tracebacks, SQL statements, or internal exception messages to API clients.
- Enforce JWT authentication and role-based authorization (`NURSE`, `NEPHROLOGIST`, `ADMIN`) consistently on protected routes.
- Read secrets, JWT keys, and database credentials from environment/configuration only.

## Async, WebSockets, and CEP

- Avoid blocking calls inside `async` FastAPI routes, WebSocket handlers, or CEP pipelines.
- Handle WebSocket client disconnects, reconnects, and send failures gracefully.
- Keep CEP event-processing thresholds configurable and preserve timestamp/window handling for out-of-order or duplicate events.

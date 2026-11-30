---
trigger: model_decision
description: Rules for RENALIS PostgreSQL 16 schemas, constraints, triggers, stored procedures, psycopg 3 SQL patterns, and Alembic migrations.
---

# RENALIS Database Rules

Follow `AGENTS.md` for core database principles and use the `database-development` skill for the step-by-step schema and migration workflow.

## Schema and Integrity

- Inspect existing schemas and Alembic migration history before adding or altering tables, constraints, triggers, functions, or stored procedures.
- Enforce referential integrity, domain checks, and clinical/business data rules in PostgreSQL 16 rather than reimplementing them in Python or React.
- Keep database-controlled lifecycle transitions in stored procedures/functions where designed so callers cannot bypass invariants.

## Query and Transaction Safety

- Use parameterized SQL exclusively via `psycopg` 3; never build queries with string concatenation or f-strings.
- Wrap multi-step state changes in explicit transactions so related writes succeed or roll back together.
- Never silently drop tables, columns, or existing data, and consider backward compatibility when evolving schemas.

## Migrations and Environments

- Represent every schema change as a new Alembic migration; never edit or rewrite already-applied migrations.
- Review generated or hand-written migration SQL (upgrade and downgrade paths) before running it.
- Never connect to production databases, run destructive SQL without explicit approval, or seed real patient data.

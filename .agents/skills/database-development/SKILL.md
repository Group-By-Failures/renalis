---
name: database-development
description: Develops and reviews RENALIS PostgreSQL schemas, constraints, triggers, functions, stored procedures, and Alembic migrations. Use when implementing or modifying database functionality.
---

# RENALIS Database Development

## Technology

- PostgreSQL 16
- psycopg 3
- Alembic

## Workflow

1. Inspect the existing schema and migrations.
2. Understand existing relationships and dependencies.
3. Read the relevant Sprint 1 requirements.
4. Identify the correct database objects required.
5. Implement constraints, triggers, functions or procedures
   according to the approved design.
6. Create an Alembic migration when appropriate.
7. Review the migration SQL.
8. Test valid and invalid scenarios.
9. Verify transaction integrity and rollback behavior.
10. Report all changes.

## Mandatory Rules

- PostgreSQL owns authoritative clinical/business rules.
- Preserve foreign keys and referential integrity.
- Never silently modify applied migrations.
- Never drop existing data or schema objects without approval.
- Never use real patient information.
- Never connect to production.
- Do not execute destructive SQL without explicit approval.

## Expected Output

Explain:

- Database objects created or modified.
- Relationships affected.
- Migration details.
- Constraints and validation behavior.
- Tests performed and results.

---
name: fastapi-development
description: Develops RENALIS FastAPI endpoints, Pydantic schemas, JWT authentication, database integration, and API error mapping. Use when implementing backend functionality.
---

# RENALIS FastAPI Development

## Workflow

1. Inspect the existing backend structure.
2. Read the corresponding API requirements.
3. Identify request and response schemas.
4. Implement Pydantic validation.
5. Implement the endpoint using FastAPI.
6. Use psycopg 3 for database access.
7. Call the appropriate stored procedures
   for database-controlled lifecycle operations.
8. Map database errors to documented API errors.
9. Apply authentication and authorization.
10. Write relevant Pytest and HTTPX tests.

## Mandatory Rules

- Follow the approved three-tier architecture.
- Never duplicate database safety rules in Python.
- Preserve RN001-RN009 error contracts.
- Never expose internal database exceptions.
- Never hardcode credentials or secrets.
- Do not invent API response formats.
- Follow existing project conventions.

## Expected Output

Explain endpoint behavior, schemas, database
interactions, authentication requirements,
error mapping, and test results.

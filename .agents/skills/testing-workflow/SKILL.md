---
name: testing-workflow
description: Tests RENALIS backend APIs, database behavior, validation, authentication, and integration using Pytest and HTTPX. Use when writing or running tests.
---

# RENALIS Testing Workflow

## Testing Process

1. Identify the functionality being tested.
2. Review its acceptance criteria.
3. Prepare synthetic test data.
4. Test valid input scenarios.
5. Test invalid input scenarios.
6. Test database constraints and triggers.
7. Test API response and error contracts.
8. Test authentication and authorization.
9. Test transaction rollback where relevant.
10. Run relevant regression tests.

## Mandatory Rules

- Use Pytest and HTTPX.
- Never use real patient data.
- Never run tests against production.
- Isolate test database changes.
- Do not report unexecuted tests as successful.
- Preserve existing test conventions.

## Expected Output

Report test cases, commands executed,
passed tests, failed tests, and remaining issues.

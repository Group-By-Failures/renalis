---
name: code-review
description: Reviews RENALIS code changes for correctness, architecture, security, database integrity, maintainability, and Sprint 1 compliance. Use when reviewing code or pull requests.
---

# RENALIS Code Review

Review changes in this order:

1. Requirement compliance.
2. Sprint scope compliance.
3. Architectural separation.
4. Database integrity and safety rules.
5. API response and error contracts.
6. Authentication and authorization.
7. Patient data privacy.
8. Error handling.
9. Code quality and maintainability.
10. Test coverage.

## Important

- Identify actual bugs, not subjective preferences.
- Do not modify files during a review unless requested.
- Classify findings by severity.
- Identify the affected file and relevant code.
- Suggest concrete corrections.

## Expected Output

Provide:

- Critical findings.
- High-priority findings.
- Medium-priority findings.
- Low-priority suggestions.
- Missing tests.
- Overall review conclusion.

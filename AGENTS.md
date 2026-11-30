# RENALIS — Project Instructions for AI Agents

## 1. Project Identity

RENALIS is a real-time dialysis patient monitoring and early complication warning system.

The project is developed by a six-member university team across seven development sprints.

The AI agent must understand that this is a clinical monitoring application, not a generic CRUD application.

## 2. Technology Stack

### Backend

- Python 3.12
- FastAPI
- Pydantic
- Psycopg 3
- JWT authentication
- Pytest and HTTPX

### Frontend

- React 19
- JavaScript
- Vite
- TanStack Query
- React Hook Form
- Zod
- Tailwind CSS
- Recharts

### Database

- PostgreSQL 16
- Alembic migrations

### Infrastructure and Development

- Docker Compose
- Git and GitHub
- Postman
- WebSockets
- Custom Python Complex Event Processing (CEP)

## 3. Core Architecture

Maintain strict separation of responsibilities.

### Frontend

- Responsible for presentation and user interaction.
- Communicates with the backend through APIs and WebSockets.
- Must not independently implement authoritative clinical or business rules.
- Uses TanStack Query for server state.

### Backend

- Responsible for API endpoints, authentication, authorization, business logic coordination and error handling.
- Uses FastAPI and Pydantic.
- Handles real-time communication through WebSockets.
- Coordinates database operations and CEP processing.

### Database

- PostgreSQL is the authoritative source of persistent data and data integrity.
- Enforce appropriate constraints, relationships and transactional integrity.
- Use Alembic for schema migrations.
- Never bypass existing database integrity rules.

## 4. Critical Development Rules

1. Always inspect the existing project structure before implementing anything.
2. Never assume a file, function, table or API endpoint exists without checking.
3. Follow the existing architecture and naming conventions.
4. Do not unnecessarily rewrite existing code.
5. Do not introduce new dependencies without explaining their necessity.
6. Keep frontend, backend and database responsibilities separate.
7. Avoid duplicating authoritative validation logic across frontend and backend.
8. Never hardcode credentials, JWT secrets or database passwords.
9. Never use real patient information in development or testing.
10. Do not invent clinical thresholds, treatment recommendations or medical rules.
11. Preserve existing functionality unless the requested change explicitly requires modification.
12. Avoid modifying unrelated files.

## 5. Database Development Rules

- Inspect the existing schema before modifying database structures.
- Use PostgreSQL constraints for data integrity.
- Use transactions where multiple related operations must succeed together.
- Use parameterized SQL queries.
- Never construct SQL queries through unsafe string concatenation.
- Use Alembic migrations for schema modifications.
- Never silently drop tables, columns or existing data.
- Consider backward compatibility when changing existing schemas.

## 6. Backend Development Rules

- Follow existing FastAPI router and service organization.
- Use appropriate Pydantic schemas for request and response validation.
- Keep database access separate from API routing.
- Implement proper exception handling and meaningful HTTP status codes.
- Apply authentication and authorization consistently.
- Handle asynchronous operations correctly.
- Ensure WebSocket connections handle disconnections and failures safely.

## 7. Frontend Development Rules

- Follow the existing React component structure.
- Use reusable components where appropriate.
- Use TanStack Query for server-state management.
- Use React Hook Form and Zod according to existing form conventions.
- Maintain a consistent Tailwind CSS design system.
- Handle loading, error and empty states.
- Do not put database operations or authoritative clinical logic in React components.

## 8. Real-Time Monitoring and CEP

- Preserve the existing event-processing architecture.
- Handle timestamp ordering and temporal windows carefully.
- Make event-processing thresholds configurable rather than scattering hardcoded values.
- Consider delayed, duplicate and out-of-order events.
- Avoid blocking asynchronous operations.
- Ensure WebSocket updates are reliable and appropriately handled.
- Test CEP behavior with synthetic data and controlled scenarios.

## 9. Testing and Verification

- Backend: Pytest and HTTPX.
- Frontend: use the existing frontend test framework if configured.
- API testing: Postman.
- Database: verify constraints, relationships and transactions.
- Real-time features: test WebSocket connections and event sequences.

Before declaring any task complete:

1. Run the relevant tests.
2. Check for linting and formatting errors.
3. Inspect the modified files.
4. Verify that existing functionality has not been unnecessarily broken.
5. Report what was changed and what was tested.
6. Explicitly disclose any tests that could not be executed.

## 10. Tool and Extension Selection

Use the appropriate installed development tools whenever relevant.

- Python/BasedPyright/Ruff: Python development, diagnostics, imports and linting.
- Oxc (Oxlint)/Prettier: React and JavaScript development, linting and formatting.
- PostgreSQL extension: SQL exploration and database development where configured.
- Docker extension: container and Docker Compose development.
- GitLens/GitHub tools: inspect repository history, branches and changes.
- Thunder Client/Postman: API testing.
- WebSocket tools: real-time communication testing.

Do not assume that an extension is available or operational merely because it is mentioned here.

Inspect available tools and extensions before using them.

If an extension provides relevant diagnostics, inspect those diagnostics after making changes.

Use the integrated terminal to run project commands, tests, migrations and verification scripts when appropriate.

Never claim that a tool, extension, test or command was used unless it was actually used.

## 11. Team Development Rules

- Respect the existing Git branching and collaboration workflow.
- Never overwrite another team member's unrelated work.
- Inspect Git status before making substantial modifications.
- Avoid destructive Git commands.
- Do not commit or push changes without explicit authorization.
- Keep changes focused and reviewable.

## 12. Task Execution Protocol

For every substantial development task:

1. Understand the requested functionality.
2. Inspect relevant existing files and architecture.
3. Identify dependencies and affected components.
4. Prepare an implementation plan.
5. Implement the smallest appropriate change.
6. Run relevant tests and diagnostics.
7. Review the resulting changes.
8. Summarize implementation, verification and remaining issues.

Prioritize correctness, maintainability, security and architectural consistency over unnecessary complexity.

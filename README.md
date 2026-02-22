# Task Workflow API

A backend service for task state management implementing Clean Architecture, Idempotency, Optimistic Locking, and the Transactional Outbox Pattern.

## 1. How to Run

**Prerequisites:** Node.js (v18+) and Docker.

1. Clone the repository and install dependencies:

   ```bash
   npm install
   ```

2. Set up environment variables:
   Create a copy of the `.env.example` file, name it `.env`, and fill in the following values:

   ```env
   APP_PORT=3000

   DB_HOST=localhost
   DB_PORT=5432
   DB_USER=postgres
   DB_PASSWORD=password
   DB_NAME=task_db

   TEST_DB_HOST=localhost
   TEST_DB_PORT=5433
   TEST_DB_USER=postgres
   TEST_DB_PASSWORD=password
   TEST_DB_NAME=task_test_db
   ```

3. Start the database instances (`postgres` and `postgres-test`) using Docker Compose:

   ```bash
   docker compose up -d
   ```

4. Run the application (this automatically executes the main database migrations):

   ```bash
   npm run dev
   ```

5. How to Test

The application uses Jest for E2E Testing .

1. Ensure the test database container (`postgres-test`) is running via Docker Compose.
2. Execute the test command (this automatically runs migrations on the test database before testing):

   ```bash
   npm run test
   ```

## 2. Sample cURL Commands

1. Create Task (Idempotent)

   ```bash
   curl -X POST http://localhost:3000/v1/workspaces/ws_1/tasks \
   -H "Content-Type: application/json" \
   -H "X-Tenant-Id: t_1" \
   -H "X-Role: manager" \
   -H "Idempotency-Key: req-123" \
   -d '{"title": "Follow up customer", "priority": "HIGH"}'
   ```

2. Assign Task (Optimistic Locking)

   ```bash
   curl -X POST http://localhost:3000/v1/workspaces/ws_1/tasks/<TASK_ID>/assign \
   -H "Content-Type: application/json" \
   -H "X-Tenant-Id: t_1" \
   -H "X-Role: manager" \
   -H "If-Match-Version: 1" \
   -d '{"assignee_id": "u_123"}'
   ```

3. Transition Task

   ```bash
   curl -X POST http://localhost:3000/v1/workspaces/ws_1/tasks/<TASK_ID>/transition \
   -H "Content-Type: application/json" \
   -H "X-Tenant-Id: t_1" \
   -H "X-Role: agent" \
   -H "X-User-Id: u_123" \
   -H "If-Match-Version: 2" \
   -d '{"to_state": "IN_PROGRESS"}'
   ```

4. Detail Task

   ```bash
   curl -X GET http://localhost:3000/v1/workspaces/ws_1/tasks/<TASK_ID> \
   -H "Content-Type: application/json" \
   -H "X-Tenant-Id: t_1" \
   -H "X-Role: agent" \
   -H "X-User-Id: u_123"
   ```

5. List of Task

   ```bash
   curl -X GET http://localhost:3000/v1/workspaces/ws_1/tasks?state=&assignee_id=&limit=10&cursor= \
   -H "Content-Type: application/json" \
   -H "X-Tenant-Id: t_1" \
   -H "X-Role: agent" \
   -H "X-User-Id: u_123"
   ```

6. Get Outbox Events

   ```bash
   curl -X GET "http://localhost:3000/v1/events?limit=10" \
   -H "Content-Type: application/json" \
   -H "X-Tenant-Id: t_1" \
   -H "X-Role: manager" \
   -H "X-User-Id: m_123"
   ```

## 3. Brief Notes

State Machine & Authorization

State machine logic (NEW -> IN_PROGRESS -> DONE) and role-based authorization are fully isolated within the Domain layer . Validation occurs in-memory prior to any database interaction. Invalid transitions or unauthorized role access immediately trigger an `UnauthorizedError` or `InvalidTransitionError`, which are returned as HTTP 403 or 409.

Idempotency & Optimistic Locking

- **Idempotency:** Managed using the `idempotency_keys` table. Checking for this key prevents duplicate task creation.

- **Optimistic Locking:** Implemented at the PostgreSQL repository level using the query `UPDATE ... WHERE id = $1 AND version = $2`. If `rowCount === 0` due to a concurrent update, the system rejects the operation with an HTTP 409 Conflict.

Outbox Events

Implements the Transactional Outbox pattern on PostgreSQL . Every mutation operation inserts an event record (e.g., `TaskStateChanged`) into the `task_events` table within the exact same `BEGIN` and `COMMIT` transaction block as the main table updates . This guarantees absolute data integrity.

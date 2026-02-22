import { Pool } from "pg";
import { Task, TaskState } from "../../../domain/Task";
import { EventRecord, ITaskRepository } from "../../../usecases/ports";
import { randomUUID } from "node:crypto";
import { ValidationError, VersionConflictError } from "../../../domain/errors";
import { isBase64 } from "../../../util/base64";

function mapToDomain(row: any): Task {
  return new Task({
    taskId: row.task_id,
    tenantId: row.tenant_id,
    workspaceId: row.workspace_id,
    title: row.title,
    priority: row.priority,
    state: row.state,
    assigneeId: row.assignee_id,
    version: row.version,
  });
}

export class PostgresTaskRepository implements ITaskRepository {
  constructor(private dbPool: Pool) {}

  async findById(
    workspaceId: string,
    tenantId: string,
    taskId: string
  ): Promise<Task | null> {
    const result = await this.dbPool.query(
      `SELECT
        *
      FROM tasks
      WHERE
        workspace_id = $1
        AND tenant_id = $2
        AND task_id = $3`,
      [workspaceId, tenantId, taskId]
    );
    if (result.rows.length === 0) return null;
    return mapToDomain(result.rows[0]);
  }

  async findByIdempotencyKey(
    workspaceId: string,
    tenantId: string,
    key: string
  ): Promise<Task | null> {
    const result = await this.dbPool.query(
      `SELECT
        *
      FROM tasks
      LEFT JOIN idempotency_keys ON idempotency_keys.task_id = tasks.task_id
      WHERE
        tasks.workspace_id = $1
        AND tasks.tenant_id = $2
        AND idempotency_keys.key = $3`,
      [workspaceId, tenantId, key]
    );
    if (result.rows.length === 0) return null;
    return mapToDomain(result.rows[0]);
  }

  async save(
    task: Task,
    event: EventRecord,
    idempotencyKey?: string,
    expectedVersion?: number
  ): Promise<void> {
    const client = await this.dbPool.connect();
    try {
      await client.query("BEGIN");
      if (expectedVersion) {
        // update task
        const result = await client.query(
          `
          UPDATE tasks
          SET
            state = $1,
            assignee_id = $2,
            version = version + 1,
            updated_at = NOW()
          WHERE
            task_id = $3
            AND version = $4
        `,
          [task.state, task.assigneeId, task.taskId, expectedVersion]
        );
        if (result.rowCount === 0) {
          throw new VersionConflictError("Version mismatch");
        }
      } else {
        // create tasks
        await client.query(
          `
          INSERT INTO tasks (task_id, tenant_id, workspace_id, title, priority, state, version)
          VALUES ($1, $2, $3, $4, $5, $6, $7)  
        `,
          [
            task.taskId,
            task.tenantId,
            task.workspaceId,
            task.title,
            task.priority,
            task.state,
            task.version,
          ]
        );

        if (idempotencyKey) {
          await client.query(
            `
            INSERT INTO idempotency_keys (key, task_id)
            VALUES ($1, $2)  
          `,
            [idempotencyKey, task.taskId]
          );
        }
      }

      await client.query(
        `
        INSERT INTO task_events (task_event_id, task_id, event_type, payload)
        VALUES ($1, $2, $3, $4)  
      `,
        [
          randomUUID(),
          task.taskId,
          event.eventType,
          JSON.stringify(event.payload),
        ]
      );

      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }

  async fetchWithFilter(
    workspaceId: string,
    tenantId: string,
    state?: TaskState,
    assigneeId?: string,
    limit?: number,
    cursor?: string
  ): Promise<Task[]> {
    let query = `
      SELECT
        *
      FROM tasks
      WHERE
        workspace_id = $1
        AND tenant_id = $2
    `;

    let binds = [workspaceId, tenantId];
    let n = 3;

    if (state) {
      query += `AND state = \$${n}\n`;
      binds.push(state);
      n++;
    }

    if (assigneeId) {
      query += `AND assignee_id = \$${n}\n`;
      binds.push(assigneeId);
      n++;
    }

    if (cursor) {
      if (!isBase64(cursor)) {
        throw new ValidationError("Invalid base64 cursor");
      }

      const decodedCursor = Buffer.from(cursor, "base64").toString("ascii");
      query += ` AND task_id > \$${n}\n`;
      binds.push(decodedCursor);
      n++;
    }

    query += "ORDER BY created_at ASC\n";

    if (limit && limit > 0) {
      query += `LIMIT \$${n}\n`;
      binds.push(limit.toString());
      n++;
    }

    let result = await this.dbPool.query(query, binds);
    return result.rows.map((row) => mapToDomain(row));
  }
}

import { Pool } from "pg";
import { TaskEvent } from "../../../domain/TaskEvent";
import { ITaskEventRepository } from "../../../usecases/ports";

function mapToDomain(row: any): TaskEvent {
  return new TaskEvent({
    taskEventId: row.task_event_id,
    taskId: row.task_id,
    eventType: row.event_type,
    payload: row.payload,
  });
}

export class PostgresTaskEventRepository implements ITaskEventRepository {
  constructor(private dbPool: Pool) {}

  async fetchAll(limit?: number): Promise<TaskEvent[]> {
    let result;
    if (limit && limit > 0) {
      result = await this.dbPool.query(
        `
        SELECT
          *
        FROM task_events
        LIMIT $1
      `,
        [limit]
      );
    } else {
      result = await this.dbPool.query(
        `
        SELECT
          *
        FROM task_events
      `,
        []
      );
    }

    return result.rows.map((row) => mapToDomain(row));
  }

  async fetchByTaskId(taskId: string, limit?: number): Promise<TaskEvent[]> {
    let query = `
      SELECT
        *
      FROM task_events
      WHERE task_id = $1
    `;
    let binds = [taskId];

    if (limit && limit > 0) {
      query += `LIMIT $2\n`;
      binds.push(limit.toString());
    }

    const result = await this.dbPool.query(query, binds);
    return result.rows.map((row) => mapToDomain(row));
  }
}

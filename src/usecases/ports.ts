import { Task, TaskState } from "../domain/Task";
import { EventType, TaskEvent } from "../domain/TaskEvent";

export interface EventRecord {
  eventType: EventType.CREATED | EventType.ASSIGNED | EventType.STATE_CHANGED;
  payload: any;
}

export interface ITaskRepository {
  findById(
    workspaceId: string,
    tenantId: string,
    taskId: string
  ): Promise<Task | null>;

  findByIdempotencyKey(
    workspaceId: string,
    tenantId: string,
    key: string
  ): Promise<Task | null>;

  save(
    task: Task,
    event: EventRecord,
    idempotencyKey?: string,
    expectedVersion?: number
  ): Promise<void>;

  fetchWithFilter(
    workspaceId: string,
    tenantId: string,
    state?: TaskState,
    assigneeId?: string,
    limit?: number,
    cursor?: string
  ): Promise<Task[]>;
}

export interface ITaskEventRepository {
  fetchAll(limit?: number): Promise<TaskEvent[]>;
  fetchByTaskId(taskId: string, limit?: number): Promise<TaskEvent[]>;
}

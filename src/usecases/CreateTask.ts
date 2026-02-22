import { randomUUID } from "node:crypto";
import { Task, TaskPriority, TaskState } from "../domain/Task";
import { ITaskRepository } from "./ports";
import { EventType } from "../domain/TaskEvent";

export interface CreateTaskCommand {
  tenantId: string;
  workspaceId: string;
  idempotencyKey?: string;
  title: string;
  priority: TaskPriority;
}

export class CreateTask {
  constructor(private repo: ITaskRepository) {}

  async execute(cmd: CreateTaskCommand): Promise<Task> {
    if (cmd.idempotencyKey) {
      const existingTask = await this.repo.findByIdempotencyKey(
        cmd.workspaceId,
        cmd.tenantId,
        cmd.idempotencyKey
      );
      if (existingTask) return existingTask;
    }

    const task = new Task({
      taskId: randomUUID(),
      tenantId: cmd.tenantId,
      workspaceId: cmd.workspaceId,
      title: cmd.title,
      priority: cmd.priority || TaskPriority.MEDIUM,
      state: TaskState.NEW,
      assigneeId: null,
      version: 1,
    });

    const event = {
      eventType: EventType.CREATED,
      payload: {
        taskId: task.taskId,
        title: task.title,
        state: task.state,
      },
    };

    await this.repo.save(task, event, cmd.idempotencyKey);
    return task;
  }
}

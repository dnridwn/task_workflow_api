import { DomainError } from "../domain/errors";
import { TaskRole, TaskState } from "../domain/Task";
import { EventType } from "../domain/TaskEvent";
import { ITaskRepository } from "./ports";

export interface TransitionTaskCommand {
  workspaceId: string;
  tenantId: string;
  taskId: string;
  toState: TaskState;
  userId: string;
  role: TaskRole;
  expectedVersion: number;
}

export class TransitionTask {
  constructor(private repo: ITaskRepository) {}

  async execute(cmd: TransitionTaskCommand): Promise<void> {
    const task = await this.repo.findById(
      cmd.workspaceId,
      cmd.tenantId,
      cmd.taskId
    );
    if (!task) {
      throw new DomainError("Task not found");
    }

    task.transition(cmd.toState, cmd.role, cmd.userId);

    const event = {
      eventType: EventType.STATE_CHANGED,
      payload: { taskId: task.taskId, newState: cmd.toState },
    };

    await this.repo.save(task, event, undefined, cmd.expectedVersion);
  }
}

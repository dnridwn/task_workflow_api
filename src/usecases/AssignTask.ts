import { DomainError } from "../domain/errors";
import { TaskRole } from "../domain/Task";
import { EventType } from "../domain/TaskEvent";
import { ITaskRepository } from "./ports";

export interface AssignTaskCommand {
  workspaceId: string;
  tenantId: string;
  taskId: string;
  assigneeId: string;
  role: TaskRole;
  expectedVersion: number;
}

export class AssignTask {
  constructor(private repo: ITaskRepository) {}

  async execute(cmd: AssignTaskCommand): Promise<void> {
    const task = await this.repo.findById(
      cmd.workspaceId,
      cmd.tenantId,
      cmd.taskId
    );
    if (!task) {
      throw new DomainError("Task not found");
    }

    task.assign(cmd.role, cmd.assigneeId);

    const event = {
      eventType: EventType.ASSIGNED,
      payload: {
        taskId: task.taskId,
        assigneeId: cmd.assigneeId,
        assignedAt: new Date().toISOString(),
      },
    };

    await this.repo.save(task, event, undefined, cmd.expectedVersion);
  }
}

import { DomainError } from "../domain/errors";
import { Task } from "../domain/Task";
import { ITaskEventRepository, ITaskRepository } from "./ports";

export interface GetTaskCommand {
  workspaceId: string;
  tenantId: string;
  taskId: string;
}

export class GetTask {
  constructor(
    private taskRepo: ITaskRepository,
    private taskEventRepo: ITaskEventRepository
  ) {}

  async execute(cmd: GetTaskCommand): Promise<Task> {
    const task = await this.taskRepo.findById(
      cmd.workspaceId,
      cmd.tenantId,
      cmd.taskId
    );
    if (!task) {
      throw new DomainError("Task not found");
    }

    const taskEvents = await this.taskEventRepo.fetchByTaskId(task.taskId, 20);
    task.events = taskEvents;

    return task;
  }
}

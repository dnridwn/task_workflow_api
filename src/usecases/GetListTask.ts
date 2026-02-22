import { Task, TaskState } from "../domain/Task";
import { ITaskRepository } from "./ports";

export interface GetListTaskCommand {
  workspaceId: string;
  tenantId: string;
  state?: TaskState;
  assigneeId?: string;
  limit?: number;
  cursor?: string;
}

export class GetListTask {
  constructor(private repo: ITaskRepository) {}

  async execute(cmd: GetListTaskCommand): Promise<Task[]> {
    const tasks = await this.repo.fetchWithFilter(
      cmd.workspaceId,
      cmd.tenantId,
      cmd.state,
      cmd.assigneeId,
      cmd.limit,
      cmd.cursor
    );

    return tasks;
  }
}

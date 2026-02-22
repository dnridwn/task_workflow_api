import { TaskEvent } from "../domain/TaskEvent";
import { ITaskEventRepository } from "./ports";

export interface GetListTaskEventCommand {
  limit?: number;
}

export class GetListTaskEvent {
  constructor(private repo: ITaskEventRepository) {}

  async execute(cmd: GetListTaskEventCommand): Promise<TaskEvent[]> {
    const tasksEvents = await this.repo.fetchAll(cmd.limit);
    return tasksEvents;
  }
}

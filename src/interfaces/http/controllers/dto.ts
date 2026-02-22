import { Task } from "../../../domain/Task";
import { TaskEvent } from "../../../domain/TaskEvent";

export function mapTaskToReturnableJson(task: Task) {
  return {
    task_id: task.taskId,
    tenant_id: task.tenantId,
    workspace_id: task.workspaceId,
    title: task.title,
    priority: task.priority,
    state: task.state,
    assignee_id: task.assigneeId,
    version: task.version,
    events: task.events.map((event) => mapTaskEventToReturnableJson(event)),
  };
}

export function mapTaskEventToReturnableJson(taskEvent: TaskEvent) {
  return {
    task_event_id: taskEvent.taskEventId,
    task_id: taskEvent.taskId,
    event_type: taskEvent.eventType,
    payload: taskEvent.payload,
  };
}

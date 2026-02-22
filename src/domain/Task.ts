import {
  InvalidTransitionError,
  UnauthorizedError,
  ValidationError,
} from "./errors";
import { TaskEvent } from "./TaskEvent";

export enum TaskRole {
  AGENT = "agent",
  MANAGER = "manager",
}

export enum TaskPriority {
  LOW = "LOW",
  MEDIUM = "MEDIUM",
  HIGH = "HIGH",
}

export enum TaskState {
  NEW = "NEW",
  IN_PROGRESS = "IN_PROGRESS",
  DONE = "DONE",
  CANCELLED = "CANCELLED",
}

export interface TaskProps {
  taskId: string;
  tenantId: string;
  workspaceId: string;
  title: string;
  priority: TaskPriority;
  state: TaskState;
  assigneeId: string | null;
  version: number;
}

export class Task {
  private props: TaskProps;
  private taskEvents: TaskEvent[];

  constructor(props: TaskProps) {
    this.validate(props);
    this.props = props;
    this.taskEvents = [];
  }

  get taskId() {
    return this.props.taskId;
  }

  get tenantId() {
    return this.props.tenantId;
  }

  get workspaceId() {
    return this.props.workspaceId;
  }

  get title() {
    return this.props.title;
  }

  get priority() {
    return this.props.priority;
  }

  get state() {
    return this.props.state;
  }

  get assigneeId() {
    return this.props.assigneeId;
  }

  get version() {
    return this.props.version;
  }

  set events(events: TaskEvent[]) {
    this.taskEvents = events;
  }

  get events() {
    return this.taskEvents;
  }

  private validate(props: TaskProps) {
    if (!props || props.title.length === 0) {
      throw new ValidationError("Title is required");
    }
    if (props.title.length > 120) {
      throw new ValidationError("Title max 120 characters");
    }
    if (
      ![TaskPriority.LOW, TaskPriority.MEDIUM, TaskPriority.HIGH].includes(
        props.priority
      )
    ) {
      throw new ValidationError("Priority invalid");
    }
  }

  public assign(role: TaskRole, assigneeId: string) {
    if (role !== TaskRole.MANAGER) {
      throw new UnauthorizedError("Only manager can assign");
    }

    if (!assigneeId) {
      throw new ValidationError("Assignee ID is empty");
    }

    if (
      this.props.state !== TaskState.NEW &&
      this.props.state !== TaskState.IN_PROGRESS
    ) {
      throw new InvalidTransitionError(
        "Only 'New' or 'In Progress' task can be assigned"
      );
    }

    this.props.assigneeId = assigneeId;
  }

  public transition(toState: TaskState, role: TaskRole, userId: string) {
    if (
      ![
        TaskState.NEW,
        TaskState.IN_PROGRESS,
        TaskState.DONE,
        TaskState.CANCELLED,
      ].includes(toState)
    ) {
      throw new ValidationError("Invalid state");
    }

    const currentState = this.props.state;
    const validTransitions: Record<TaskState, TaskState[]> = {
      [TaskState.NEW]: [TaskState.IN_PROGRESS, TaskState.CANCELLED],
      [TaskState.IN_PROGRESS]: [TaskState.DONE, TaskState.CANCELLED],
      [TaskState.DONE]: [],
      [TaskState.CANCELLED]: [],
    };

    if (!validTransitions[currentState].includes(toState)) {
      throw new InvalidTransitionError(
        `Cannot transition from ${currentState} to ${toState}`
      );
    }

    if (role === TaskRole.AGENT) {
      if (
        toState === TaskState.IN_PROGRESS &&
        this.props.assigneeId !== userId
      ) {
        throw new UnauthorizedError(
          "Agent can only start task assigned to them"
        );
      }
      if (toState === TaskState.DONE && this.props.assigneeId !== userId) {
        throw new UnauthorizedError(
          "Agent can only complete task assigned to them"
        );
      }
      if (toState === TaskState.CANCELLED) {
        throw new UnauthorizedError("Agent cannot cancel tasks");
      }
    } else if (role === TaskRole.MANAGER) {
      if (toState === TaskState.DONE) {
        throw new UnauthorizedError("Manager cannot complete tasks");
      }
    }

    this.props.state = toState;
  }
}

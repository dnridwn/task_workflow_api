export enum EventType {
  CREATED = "TaskCreated",
  ASSIGNED = "TaskAssigned",
  STATE_CHANGED = "TaskStateChanged",
}

export interface TaskEventProps {
  taskEventId: string;
  taskId: string;
  eventType: string;
  payload: string;
}

export class TaskEvent {
  private props: TaskEventProps;

  constructor(props: TaskEventProps) {
    this.props = props;
  }

  get taskEventId() {
    return this.props.taskEventId;
  }

  get taskId() {
    return this.props.taskId;
  }

  get eventType() {
    return this.props.eventType;
  }

  get payload() {
    return this.props.payload;
  }
}

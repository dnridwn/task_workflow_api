import { Request, Response } from "express";
import { TaskState } from "../../../domain/Task";
import { handleError } from "./handle_error";
import { CreateTask } from "../../../usecases/CreateTask";
import { AssignTask } from "../../../usecases/AssignTask";
import { TransitionTask } from "../../../usecases/TransitionTask";
import { GetTask } from "../../../usecases/GetTask";
import { GetListTask } from "../../../usecases/GetListTask";
import { mapTaskToReturnableJson } from "./dto";
import { handleResponse } from "./handle_response";

export class TaskController {
  constructor(
    private createTaskUC: CreateTask,
    private assignTaskUC: AssignTask,
    private transitionTaskUC: TransitionTask,
    private getTaskUC: GetTask,
    private getListTaskUC: GetListTask
  ) {}

  createTask = async (req: Request, res: Response) => {
    try {
      const command = {
        workspaceId: req.params.workspaceId as string,
        tenantId: req.user.tenantId,
        idempotencyKey: req.header("Idempotency-Key"),
        title: req.body.title,
        priority: req.body.priority,
      };

      const task = await this.createTaskUC.execute(command);

      handleResponse(res, 201, "Task created", {
        task_id: task.taskId,
        state: task.state,
        version: task.version,
      });
    } catch (error) {
      handleError(error, res);
    }
  };

  assignTask = async (req: Request, res: Response) => {
    try {
      const command = {
        workspaceId: req.params.workspaceId as string,
        tenantId: req.user.tenantId,
        taskId: req.params.taskId as string,
        expectedVersion: req.version,
        role: req.user.role,
        assigneeId: req.body.assignee_id,
      };

      await this.assignTaskUC.execute(command);

      handleResponse(res, 200, "Task assigned", null);
    } catch (error) {
      handleError(error, res);
    }
  };

  transitionTask = async (req: Request, res: Response) => {
    try {
      const command = {
        workspaceId: req.params.workspaceId as string,
        tenantId: req.user.tenantId,
        taskId: req.params.taskId as string,
        userId: req.user.userId,
        role: req.user.role,
        expectedVersion: req.version,
        toState: req.body.to_state as TaskState,
      };

      await this.transitionTaskUC.execute(command);

      handleResponse(res, 200, "Task's state changed", null);
    } catch (error) {
      handleError(error, res);
    }
  };

  getTask = async (req: Request, res: Response) => {
    try {
      const command = {
        workspaceId: req.params.workspaceId as string,
        tenantId: req.user.tenantId,
        taskId: req.params.taskId as string,
      };

      const task = await this.getTaskUC.execute(command);
      handleResponse(res, 200, "", mapTaskToReturnableJson(task));
    } catch (error) {
      handleError(error, res);
    }
  };

  listTask = async (req: Request, res: Response) => {
    try {
      const command = {
        workspaceId: req.params.workspaceId as string,
        tenantId: req.user.tenantId,
        state: req.query.state as TaskState,
        assigneeId: req.query.assignee_id as string,
        limit: parseInt((req.query.limit as string) || "-1", 10) as number,
        cursor: req.query.cursor as string,
      };

      const tasks = await this.getListTaskUC.execute(command);
      handleResponse(
        res,
        200,
        "",
        tasks.map((task) => mapTaskToReturnableJson(task))
      );
    } catch (error) {
      handleError(error, res);
    }
  };
}

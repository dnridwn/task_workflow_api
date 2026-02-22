import { Router } from "express";
import { Pool } from "pg";
import { PostgresTaskRepository } from "../../infrastructure/database/repositories/PostgresTaskRepository";
import { requireAuth } from "./middleware/auth";
import { requireVersion } from "./middleware/version";
import { TaskController } from "./controllers/TaskController";
import { CreateTask } from "../../usecases/CreateTask";
import { AssignTask } from "../../usecases/AssignTask";
import { TransitionTask } from "../../usecases/TransitionTask";
import { GetTask } from "../../usecases/GetTask";
import { GetListTask } from "../../usecases/GetListTask";
import { TaskEventController } from "./controllers/TaskEventController";
import { GetListTaskEvent } from "../../usecases/GetListTaskEvent";
import { PostgresTaskEventRepository } from "../../infrastructure/database/repositories/PostgresTaskEventRepository";

export function setupRoutes(dbPool: Pool): Router {
  const router = Router();

  const taskRepository = new PostgresTaskRepository(dbPool);
  const taskEventRepository = new PostgresTaskEventRepository(dbPool);

  const createTaskUC = new CreateTask(taskRepository);
  const assignTaskUC = new AssignTask(taskRepository);
  const transitionTaskUC = new TransitionTask(taskRepository);
  const getTaskUC = new GetTask(taskRepository, taskEventRepository);
  const getListTaskUC = new GetListTask(taskRepository);
  const getListTaskEventUC = new GetListTaskEvent(taskEventRepository);

  const taskController = new TaskController(
    createTaskUC,
    assignTaskUC,
    transitionTaskUC,
    getTaskUC,
    getListTaskUC
  );
  const taskEventController = new TaskEventController(getListTaskEventUC);

  router.get(
    "/v1/workspaces/:workspaceId/tasks",
    requireAuth,
    taskController.listTask
  );

  router.post(
    "/v1/workspaces/:workspaceId/tasks",
    requireAuth,
    taskController.createTask
  );

  router.get(
    "/v1/workspaces/:workspaceId/tasks/:taskId",
    requireAuth,
    taskController.getTask
  );

  router.post(
    "/v1/workspaces/:workspaceId/tasks/:taskId/assign",
    requireAuth,
    requireVersion,
    taskController.assignTask
  );

  router.post(
    "/v1/workspaces/:workspaceId/tasks/:taskId/transition",
    requireAuth,
    requireVersion,
    taskController.transitionTask
  );

  router.get("/v1/events", requireAuth, taskEventController.listTaskEvent);

  return router;
}

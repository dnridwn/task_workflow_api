import { Request, Response } from "express";
import { GetListTaskEvent } from "../../../usecases/GetListTaskEvent";
import { handleError } from "./handle_error";
import { mapTaskEventToReturnableJson } from "./dto";
import { handleResponse } from "./handle_response";

export class TaskEventController {
  constructor(private getListTaskEventUC: GetListTaskEvent) {}

  listTaskEvent = async (req: Request, res: Response) => {
    try {
      const command = {
        limit: parseInt((req.query.limit as string) || "-1", 10) as number,
      };

      const taskEvents = await this.getListTaskEventUC.execute(command);
      handleResponse(
        res,
        200,
        "",
        taskEvents.map((taskEvent) => mapTaskEventToReturnableJson(taskEvent))
      );
    } catch (error) {
      handleError(error, res);
    }
  };
}

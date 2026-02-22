import { Response } from "express";
import {
  DomainError,
  InvalidTransitionError,
  UnauthorizedError,
  VersionConflictError,
} from "../../../domain/errors";
import { handleResponse } from "./handle_response";

export function handleError(error: any, res: Response) {
  if (
    error instanceof VersionConflictError ||
    error instanceof InvalidTransitionError
  ) {
    return handleResponse(res, 409, error.message, null);
  }

  if (error instanceof UnauthorizedError) {
    return handleResponse(res, 403, error.message, null);
  }

  if (error instanceof DomainError) {
    return handleResponse(res, 400, error.message, null);
  }

  return handleResponse(res, 500, "Internal Server Error", null);
}

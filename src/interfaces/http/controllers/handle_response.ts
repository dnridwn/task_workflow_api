import { Response } from "express";

export function handleResponse(
  res: Response,
  status: number,
  message: string,
  data: any
) {
  res.status(status).json({
    status: status >= 200 && status < 300 ? "OK" : "NOT_OK",
    message,
    data,
  });
}

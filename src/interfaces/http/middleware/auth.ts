import { Request, Response, NextFunction } from "express";
import { TaskRole } from "../../../domain/Task";

export const requireAuth = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const tenantId = req.header("X-Tenant-Id");
  const role = req.header("X-Role") as TaskRole;
  const userId = req.header("X-User-Id") || "";

  if (!tenantId) {
    return res.status(400).json({ error: "Missing X-Tenant-Id header" });
  }

  if (!role || (role !== TaskRole.AGENT && role !== TaskRole.MANAGER)) {
    return res.status(400).json({ error: "Invalid or missing X-Role header" });
  }

  req.user = {
    userId,
    role,
    tenantId,
  };

  next();
};

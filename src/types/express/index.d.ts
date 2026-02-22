import { TaskRole } from "../../domain/types";

declare global {
  namespace Express {
    export interface Request {
      user: {
        userId: string;
        role: TaskRole;
        tenantId: string;
      };
      version: number;
    }
  }
}

import express from "express";
import { Pool } from "pg";
import { setupRoutes } from "./interfaces/http/routes";

export function createApp(dbPool: Pool) {
  const app = express();
  app.use(express.json());

  const apiRoutes = setupRoutes(dbPool);
  app.use("/", apiRoutes);

  app.use(
    (
      err: any,
      req: express.Request,
      res: express.Response,
      next: express.NextFunction
    ) => {
      res.status(500).json({ error: "Internal Server Error" });
    }
  );

  return app;
}

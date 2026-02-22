import { createApp } from "./app";
import { pool } from "./infrastructure/database/db";
import config from "./config/config";

const app = createApp(pool);
const server = app.listen(config.APP_PORT, () => {
  console.log(`Task Workflow API is running on port ${config.APP_PORT}`);
});

const shutdown = async () => {
  console.log("Shutting down gracefully...");
  server.close(async () => {
    await pool.end();
    console.log("Closed out remaining connections and DB pool.");
    process.exit(0);
  });
};
process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);

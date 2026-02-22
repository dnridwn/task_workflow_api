import dotenv from "dotenv";
dotenv.config();

export = {
  // App configuration
  APP_PORT: process.env.APP_PORT || 3000,

  // Database configuration
  DB_HOST: process.env.DB_HOST || "localhost",
  DB_PORT: parseInt(process.env.DB_PORT || "5432", 10),
  DB_USER: process.env.DB_USER || "task_workflow_user",
  DB_PASSWORD: process.env.DB_PASSWORD || "task_workflow_password",
  DB_NAME: process.env.DB_NAME || "task_workflow",

  // Database configuration for e2e testing
  TEST_DB_HOST: process.env.TEST_DB_HOST || "localhost",
  TEST_DB_PORT: parseInt(process.env.TEST_DB_PORT || "5433", 10),
  TEST_DB_USER: process.env.TEST_DB_USER || "task_workflow_user_test",
  TEST_DB_PASSWORD:
    process.env.TEST_DB_PASSWORD || "task_workflow_password_test",
  TEST_DB_NAME: process.env.TEST_DB_NAME || "task_workflow_test",
};

import { Pool } from "pg";
import config from "../../config/config";

const pool = new Pool({
  host: config.DB_HOST,
  port: config.DB_PORT,
  user: config.DB_USER,
  password: config.DB_PASSWORD,
  database: config.DB_NAME,
});

const poolTest = new Pool({
  host: config.TEST_DB_HOST,
  port: config.TEST_DB_PORT,
  user: config.TEST_DB_USER,
  password: config.TEST_DB_PASSWORD,
  database: config.TEST_DB_NAME,
});

export { pool, poolTest };

import fs from "fs";
import path from "path";
import { pool } from "../db";

async function runMigrations() {
  const client = await pool.connect();
  try {
    const sqlPath = path.join(__dirname, "init.sql");
    const sql = fs.readFileSync(sqlPath, "utf8");

    console.log("Migrating database...");
    await client.query(sql);
    console.log("Migrate successful.");
  } catch (error) {
    console.error("Failed to migrate:", error);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

runMigrations();

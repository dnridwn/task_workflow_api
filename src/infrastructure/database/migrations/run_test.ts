import fs from "fs";
import path from "path";
import { poolTest } from "../db";

async function runMigrationsTest() {
  const client = await poolTest.connect();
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
    await poolTest.end();
  }
}

runMigrationsTest();

import { execSync } from "child_process";
import { PGlite } from "@electric-sql/pglite";
import path from "path";
async function init() {
  const client = new PGlite(path.join(process.cwd(), "prisma", "pglite"));
  console.log("Generating sql...");
  const sql = execSync(
    "npx prisma migrate diff --from-empty --to-schema prisma/schema.prisma --script",
    { encoding: "utf8" }
  );
  const cleanSql = sql.substring(sql.indexOf("-- CreateSchema"));
  console.log("Applying sql...");
  await client.exec(cleanSql);
  console.log("Database initialized successfully");
}
init().catch(console.error);

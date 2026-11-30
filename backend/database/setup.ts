/**
 * Menjalankan database/schema.sql memakai konfigurasi di .env
 * Pakai: npm run db:setup
 */
import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import mysql from "mysql2/promise";

async function main() {
  const dbName = process.env.DB_NAME || "monee_db";
  if (!/^[A-Za-z0-9_]+$/.test(dbName)) {
    throw new Error("DB_NAME hanya boleh berisi huruf, angka, dan underscore");
  }

  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || "localhost",
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    multipleStatements: true,
  });

  try {
    const schemaPath = path.join(__dirname, "schema.sql");
    const sql = fs.readFileSync(schemaPath, "utf8").replace(/monee_db/g, dbName);
    await connection.query(sql);
    console.log(`✅ Database "${dbName}" dan semua tabel siap dipakai.`);
  } finally {
    await connection.end();
  }
}

main().catch((error) => {
  console.error("❌ Gagal menjalankan schema:", error instanceof Error ? error.message : error);
  process.exit(1);
});

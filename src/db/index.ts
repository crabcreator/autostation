import { drizzle, MySql2Database } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import * as schema from "./schema";

// 1. Створюємо точний тип нашої бази даних
// Це каже TypeScript: "Це база MySQL, яка використовує саме нашу схему"
type DrizzleDB = MySql2Database<typeof schema>;

declare global {
  // 2. Використовуємо цей явний тип або undefined
  var _db: DrizzleDB | undefined;
}

let db: DrizzleDB;

const poolConnection = mysql.createPool({
  uri: process.env.DATABASE_URL,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

if (process.env.NODE_ENV === "production") {
  db = drizzle(poolConnection, { schema, mode: "default" });
} else {
  if (!global._db) {
    // Явно вказуємо режим (mode)
    global._db = drizzle(poolConnection, { schema, mode: "default" });
  }
  db = global._db;
}

export { db };
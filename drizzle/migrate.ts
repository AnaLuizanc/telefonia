import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";

const url = process.env["DATABASE_URL"] ?? "postgres://telefonia:telefonia@localhost:5433/telefonia";
const sql = postgres(url, { max: 1 });
const db = drizzle(sql);

console.log("Aplicando migrações em:", url.replace(/:[^:@]+@/, ":***@"));
await migrate(db, { migrationsFolder: "./drizzle/migrations" });
console.log("Migrações concluídas com sucesso!");
await sql.end();
process.exit(0);

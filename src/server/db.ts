import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "../../drizzle/schema";

const url = process.env["DATABASE_URL"] ?? "postgres://telefonia:telefonia@localhost:5433/telefonia";

// Server-only: import this from server functions, never from client code.
export const db = drizzle(postgres(url), { schema, casing: "snake_case" });

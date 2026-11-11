import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "../../drizzle/schema";

const url = process.env["DATABASE_URL"] ?? "postgres://telefonia:telefonia@localhost:5433/telefonia";

// Server-only: import this from server functions, never from client code.
// prepare:false é necessário para o pooler do Supabase (modo transaction, porta 6543) usado na Vercel.
export const db = drizzle(postgres(url, { prepare: false, max: 1 }), { schema, casing: "snake_case" });

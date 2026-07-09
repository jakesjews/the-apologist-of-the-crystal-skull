import "server-only";

import { Pool } from "pg";

declare global {
  var __pgPool: Pool | undefined;
}

export function db(): Pool {
  globalThis.__pgPool ??= new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 3,
  });
  return globalThis.__pgPool;
}

export type SignupStatus = "pending" | "approved" | "rejected";

export interface Signup {
  id: number;
  name: string;
  email: string;
  status: SignupStatus;
  created_at: Date;
  decided_at: Date | null;
}

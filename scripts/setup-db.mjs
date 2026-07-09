// Creates the signups table. Run with:
//   node --env-file=.env.local scripts/setup-db.mjs
import pg from "pg";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is not set");
  process.exit(1);
}

const client = new pg.Client({ connectionString: url });
await client.connect();
await client.query(`
  CREATE TABLE IF NOT EXISTS signups (
    id serial PRIMARY KEY,
    name text NOT NULL,
    email text NOT NULL UNIQUE,
    status text NOT NULL DEFAULT 'pending'
      CHECK (status IN ('pending', 'approved', 'rejected')),
    created_at timestamptz NOT NULL DEFAULT now(),
    decided_at timestamptz
  );
`);

// The editor is always on his own list.
await client.query(`
  INSERT INTO signups (name, email, status, decided_at)
  VALUES ('Jacob Jewell', 'jakesjews@gmail.com', 'approved', now())
  ON CONFLICT (email) DO UPDATE SET status = 'approved'
`);

await client.end();
console.log("signups table ready");

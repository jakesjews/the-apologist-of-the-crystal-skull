import type { Metadata } from "next";
import { revalidatePath } from "next/cache";

import { db, type Signup } from "@/lib/db";
import { sendEmail } from "@/lib/email";
import { requestOrigin } from "@/lib/origin";

export const metadata: Metadata = {
  title: "Admissions Desk — The Apologist",
};

export const dynamic = "force-dynamic";

async function decide(formData: FormData) {
  "use server";
  const id = Number(formData.get("id"));
  const status = formData.get("status");
  if (!Number.isInteger(id) || (status !== "approved" && status !== "rejected")) {
    return;
  }
  const { rows } = await db().query<{ email: string }>(
    `UPDATE signups SET status = $1, decided_at = now()
     WHERE id = $2 AND status <> $1
     RETURNING email`,
    [status, id],
  );

  if (status === "approved" && rows[0]) {
    await sendEmail({
      to: rows[0].email,
      subject: "Your petition is granted",
      text: [
        "The editor has reviewed your petition and found you worthy.",
        "You may now enter The Apologist and defend the pictures you love.",
        "",
        `Sign in at ${await requestOrigin()}/login`,
      ].join("\n"),
    });
  }

  revalidatePath("/admin");
}

const STATUS_STYLES: Record<Signup["status"], string> = {
  pending: "text-[color:var(--ink-soft)]",
  approved: "text-[color:var(--ink)]",
  rejected: "text-[color:var(--atomic-red)] line-through",
};

export default async function AdminPage() {
  const { rows } = await db().query<Signup>(
    `SELECT id, name, email, status, created_at, decided_at
     FROM signups
     ORDER BY status = 'pending' DESC, created_at DESC`,
  );

  return (
    <main className="relative z-10 flex-1 w-full mx-auto max-w-3xl px-6 pt-8 pb-24">
      <div className="flex items-end justify-between border-b-2 border-[color:var(--ink)] pb-2 terminal text-[color:var(--ink)]">
        <span className="flex items-center gap-2">
          <span className="inline-block w-3 h-3 bg-[color:var(--atomic-red)] border border-[color:var(--ink)]" />
          Admissions Desk
        </span>
        <span>
          {rows.filter((r) => r.status === "pending").length} awaiting review
        </span>
      </div>

      <section className="mt-4 border-2 border-[color:var(--ink)] bg-[color:var(--paper)] shadow-[6px_6px_0_var(--ink)] p-6 sm:p-10">
        <h1 className="display text-[1.4rem] tracking-[0.12em] text-[color:var(--ink)]">
          The Approve List
        </h1>

        {rows.length === 0 ? (
          <p className="serif text-[1.05rem] mt-6">
            The docket is empty. No one has petitioned for entry.
          </p>
        ) : (
          <ol className="mt-6 flex flex-col">
            {rows.map((s) => (
              <li
                key={s.id}
                className="grid grid-cols-[1fr_auto] items-center gap-3 border-t border-dashed border-[color:var(--ink)] py-3"
              >
                <span className="min-w-0">
                  <span
                    className={`display text-[0.95rem] tracking-[0.06em] uppercase block leading-tight ${STATUS_STYLES[s.status]}`}
                  >
                    {s.name}
                  </span>
                  <span className="terminal text-[0.9rem] text-[color:var(--ink-soft)] block mt-0.5">
                    {s.email} · {s.status} ·{" "}
                    {new Date(s.created_at).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </span>
                </span>

                {s.status === "pending" && (
                  <span className="flex gap-2">
                    <form action={decide}>
                      <input type="hidden" name="id" value={s.id} />
                      <input type="hidden" name="status" value="approved" />
                      <button type="submit" className="btn-gold !py-1 !px-3">
                        Approve
                      </button>
                    </form>
                    <form action={decide}>
                      <input type="hidden" name="id" value={s.id} />
                      <input type="hidden" name="status" value="rejected" />
                      <button
                        type="submit"
                        className="terminal text-[0.85rem] uppercase tracking-[0.12em] border-2 border-[color:var(--ink)] px-3 py-1 text-[color:var(--atomic-red)] hover:bg-[color:var(--atomic-red)]/10"
                      >
                        Reject
                      </button>
                    </form>
                  </span>
                )}
              </li>
            ))}
          </ol>
        )}
      </section>
    </main>
  );
}

import type { Metadata } from "next";
import Link from "next/link";

import { LoginForm } from "@/components/login-form";

export const metadata: Metadata = {
  title: "Sign In — The Apologist",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const siteKey = process.env.TURNSTILE_SITE_KEY;
  const { error } = await searchParams;

  return (
    <main className="relative z-10 flex-1 w-full mx-auto max-w-xl px-6 pt-8 pb-24">
      <div className="flex items-end justify-between border-b-2 border-[color:var(--ink)] pb-2 terminal text-[color:var(--ink)]">
        <span className="flex items-center gap-2">
          <span className="inline-block w-3 h-3 bg-[color:var(--atomic-red)] border border-[color:var(--ink)]" />
          Members&rsquo; Entrance
        </span>
        <span>Show your card</span>
      </div>

      <section className="relative mt-4 border-2 border-[color:var(--ink)] bg-[color:var(--paper)] shadow-[6px_6px_0_var(--ink)]">
        <div className="p-6 sm:p-10">
          <h1
            className="display-outline leading-[0.9] text-[color:var(--atomic-red)]"
            style={{
              textShadow:
                "-1px -1px 0 var(--ink), 1px 1px 0 var(--ink), 3px 3px 0 var(--ink)",
              fontSize: "clamp(2rem, 7vw, 3.2rem)",
            }}
          >
            Sign In
          </h1>
          <div className="mt-3 border-t-2 border-b-2 border-[color:var(--ink)] py-1.5 display text-[0.95rem] text-[color:var(--ink)] tracking-[0.2em]">
            Approved Advocates Only
          </div>

          {error === "expired" && (
            <p className="terminal text-[0.95rem] text-[color:var(--atomic-red)] mt-4">
              That sign-in link has expired or is invalid. Request a
              fresh one below.
            </p>
          )}

          <p className="serif text-[1.08rem] leading-[1.55] mt-6 max-w-[44ch]">
            State the address on your membership card and a sign-in
            link will be dispatched by wire.
          </p>

          <div className="mt-8 border-t-2 border-[color:var(--ink)] pt-5">
            {siteKey ? (
              <LoginForm siteKey={siteKey} />
            ) : (
              <p className="terminal text-[0.95rem] text-[color:var(--atomic-red)]">
                The entrance is closed: the captcha is not configured.
              </p>
            )}
          </div>

          <p className="terminal text-[0.9rem] text-[color:var(--ink-soft)] mt-6">
            Not a member?{" "}
            <Link
              href="/signup"
              className="underline hover:text-[color:var(--atomic-red)]"
            >
              Petition for entry
            </Link>
            .
          </p>
        </div>
      </section>
    </main>
  );
}

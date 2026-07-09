import type { Metadata } from "next";

import { SignupForm } from "@/components/signup-form";

export const metadata: Metadata = {
  title: "Request Access — The Apologist",
};

export default function SignupPage() {
  const siteKey = process.env.TURNSTILE_SITE_KEY;

  return (
    <main className="relative z-10 flex-1 w-full mx-auto max-w-xl px-6 pt-8 pb-24">
      <div className="flex items-end justify-between border-b-2 border-[color:var(--ink)] pb-2 terminal text-[color:var(--ink)]">
        <span className="flex items-center gap-2">
          <span className="inline-block w-3 h-3 bg-[color:var(--atomic-red)] border border-[color:var(--ink)]" />
          Classifieds — Applications
        </span>
        <span>No fee</span>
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
            Request Access
          </h1>
          <div className="mt-3 border-t-2 border-b-2 border-[color:var(--ink)] py-1.5 display text-[0.95rem] text-[color:var(--ink)] tracking-[0.2em]">
            Advocates Wanted — Inquire Within
          </div>

          <p className="serif text-[1.08rem] leading-[1.55] mt-6 max-w-[44ch]">
            The courtroom is not open to the general public. State your
            name and where word may reach you. The editor reviews every
            petition personally.
          </p>

          <div className="mt-8 border-t-2 border-[color:var(--ink)] pt-5">
            {siteKey ? (
              <SignupForm siteKey={siteKey} />
            ) : (
              <p className="terminal text-[0.95rem] text-[color:var(--atomic-red)]">
                Applications are closed: the captcha is not configured.
              </p>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}

import "server-only";

const DEFAULT_FROM = "The Apologist <onboarding@resend.dev>";

export async function sendEmail({
  to,
  subject,
  text,
}: {
  to: string;
  subject: string;
  text: string;
}): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;

  if (!key) {
    // Fallback so the flow can run without a Resend account (local dev).
    console.error(
      `[email fallback — RESEND_API_KEY not set]\nTo: ${to}\nSubject: ${subject}\n${text}`,
    );
    return true;
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        authorization: `Bearer ${key}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM ?? DEFAULT_FROM,
        to: [to],
        subject,
        text,
      }),
    });
    if (!res.ok) {
      console.error("email send failed", res.status, await res.text());
      return false;
    }
    return true;
  } catch (error) {
    console.error("email send failed", error);
    return false;
  }
}

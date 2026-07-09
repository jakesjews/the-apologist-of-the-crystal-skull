// HMAC-signed tokens for magic links and sessions. Web Crypto only, so the
// same code runs in the proxy (edge) and in route handlers (node).

export const SESSION_COOKIE = "apologist_session";

const LOGIN_LINK_TTL_MS = 60 * 60 * 1000; // 1 hour
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

type Purpose = "login" | "session";

interface TokenPayload {
  email: string;
  purpose: Purpose;
  exp: number;
}

const encoder = new TextEncoder();

function b64url(bytes: Uint8Array): string {
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}

function b64urlDecode(text: string): Uint8Array | null {
  try {
    const binary = atob(text.replaceAll("-", "+").replaceAll("_", "/"));
    return Uint8Array.from(binary, (c) => c.charCodeAt(0));
  } catch {
    return null;
  }
}

async function hmacKey(): Promise<CryptoKey> {
  const secret = process.env.SESSION_SECRET;
  if (!secret) throw new Error("SESSION_SECRET is not set");
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
}

async function sign(payload: TokenPayload): Promise<string> {
  const data = b64url(encoder.encode(JSON.stringify(payload)));
  const sig = await crypto.subtle.sign("HMAC", await hmacKey(), encoder.encode(data));
  return `${data}.${b64url(new Uint8Array(sig))}`;
}

export async function verifyToken(
  token: string,
  purpose: Purpose,
): Promise<{ email: string } | null> {
  const [data, sig] = token.split(".");
  if (!data || !sig) return null;

  const sigBytes = b64urlDecode(sig);
  const dataBytes = b64urlDecode(data);
  if (!sigBytes || !dataBytes) return null;

  const valid = await crypto.subtle.verify(
    "HMAC",
    await hmacKey(),
    sigBytes as BufferSource,
    encoder.encode(data),
  );
  if (!valid) return null;

  let payload: TokenPayload;
  try {
    payload = JSON.parse(new TextDecoder().decode(dataBytes));
  } catch {
    return null;
  }

  if (payload.purpose !== purpose) return null;
  if (typeof payload.email !== "string" || !payload.email) return null;
  if (typeof payload.exp !== "number" || Date.now() > payload.exp) return null;

  return { email: payload.email };
}

export function signLoginToken(email: string): Promise<string> {
  return sign({ email, purpose: "login", exp: Date.now() + LOGIN_LINK_TTL_MS });
}

export function signSessionToken(email: string): Promise<string> {
  return sign({ email, purpose: "session", exp: Date.now() + SESSION_TTL_MS });
}

export const SESSION_MAX_AGE_SECONDS = SESSION_TTL_MS / 1000;

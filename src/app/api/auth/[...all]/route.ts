import { toNextJsHandler } from "better-auth/next-js";
import { auth } from "@/kern/auth/auth";

/**
 * Alleen wat de schermen gebruiken is van buiten bereikbaar. De rest van Better Auth (naam wijzigen,
 * inloggen met e-mail, wachtwoord resetten) loopt via onze eigen acties met rechtencontrole.
 */
const TOEGESTAAN = new Set([
  "sign-in/username",
  "sign-out",
  "two-factor/enable",
  "two-factor/verify-totp",
  ...(process.env.NODE_ENV !== "production" ? ["testfase/inloggen"] : []),
]);
const handler = toNextJsHandler(auth);

export async function POST(request: Request) {
  const pad = new URL(request.url).pathname.replace(/^\/api\/auth\//, "");
  return TOEGESTAAN.has(pad) ? handler.POST(request) : new Response(null, { status: 404 });
}

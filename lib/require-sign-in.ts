// Server guard for private screens. MAYA_AUTH_OFF skips it in local development only.
import { auth } from "@clerk/nextjs/server";

export async function requireSignIn() {
  if (process.env.MAYA_AUTH_OFF && process.env.NODE_ENV !== "production") return;
  await auth.protect();
}

// Lets server components read the Clerk session; published apps under /p stay outside it.
import { clerkMiddleware } from "@clerk/nextjs/server";

export default clerkMiddleware();

export const config = {
  matcher: ["/((?!_next|p/|.*\\.(?:ico|png|jpg|jpeg|svg|webp|css|js|wasm|woff2?)$).*)"],
};

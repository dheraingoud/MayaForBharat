// Which sign-in tokens Convex accepts: Clerk's, from the issuer set on each deployment.
import type { AuthConfig } from "convex/server";

export default {
  providers: [{ domain: process.env.CLERK_JWT_ISSUER_DOMAIN!, applicationID: "convex" }],
} satisfies AuthConfig;

// Where a deployment serves its public data API, worked out from its main address.
export const convexSite = (url: string, local?: string) => (url.endsWith(".convex.cloud") ? url.replace(/\.convex\.cloud$/, ".convex.site") : local!);

export const CONVEX_SITE = convexSite(process.env.NEXT_PUBLIC_CONVEX_URL ?? "", process.env.NEXT_PUBLIC_CONVEX_SITE_URL);

// Saved data of one app.
import { AppData } from "@/components/maya/app-data";
import type { Id } from "@/convex/_generated/dataModel";

export default async function Page({ params }: { params: Promise<{ appId: string }> }) {
  const { appId } = await params;
  return <AppData appId={appId as Id<"apps">} />;
}

// Builder route for one app.
import type { Id } from "@/convex/_generated/dataModel";
import { Workbench } from "@/components/builder/workbench";

export default async function Page({ params }: { params: Promise<{ appId: string }> }) {
  const { appId } = await params;
  return <Workbench appId={appId as Id<"apps">} />;
}

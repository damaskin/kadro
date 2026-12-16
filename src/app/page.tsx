import { Suspense } from "react";
import { StudioLoader } from "@/components/studio/StudioLoader";
import { StudioSkeleton } from "@/components/studio/StudioSkeleton";
import { hasSession } from "@/server/session";

export default function Page() {
  return (
    <Suspense fallback={<StudioSkeleton />}>
      <Entry />
    </Suspense>
  );
}

async function Entry() {
  return <StudioLoader live={await hasSession()} />;
}

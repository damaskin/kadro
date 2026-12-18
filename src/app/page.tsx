import { redirect } from "next/navigation";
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

/** Без входа в студии нечего показать: всё в ней приходит из API. */
async function Entry() {
  if (!(await hasSession())) redirect("/login");
  return <StudioLoader />;
}

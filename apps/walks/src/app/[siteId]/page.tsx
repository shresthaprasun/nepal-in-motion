import { Suspense } from "react";
import { SiteWalkPage } from "../../views/SiteWalkPage";

export default async function SiteRoutePage({
  params
}: {
  params: Promise<{ siteId: string }>;
}) {
  const { siteId } = await params;
  return (
    <Suspense fallback={null}>
      <SiteWalkPage siteId={siteId} />
    </Suspense>
  );
}

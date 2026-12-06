import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

async function RedirectToPlots({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();
  if (searchParams) {
    await searchParams;
  }
  return redirect("/projects/plots");
}

export default function LegacyPlotsAndVillasRedirect({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <Suspense fallback={null}>
      <RedirectToPlots searchParams={searchParams} />
    </Suspense>
  );
}

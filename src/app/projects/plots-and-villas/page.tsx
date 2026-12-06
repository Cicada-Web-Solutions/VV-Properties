import { redirect } from "next/navigation";

export default function LegacyPlotsAndVillasRedirect({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  void searchParams;
  redirect("/projects/plots");
}

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ADMIN_COOKIE, isValidAdminSession } from "@/lib/admin-session";
import { listAgencies } from "@/lib/partners";
import { AdminShell } from "../AdminShell";
import { AgenciesTable } from "./AgenciesTable";

export default async function AgenciesPage() {
  if (!isValidAdminSession((await cookies()).get(ADMIN_COOKIE)?.value)) redirect("/admin");

  const agencies = await listAgencies().catch((e) => {
    console.error("Agency list failed:", e);
    return null;
  });
  const dubaiDate = (days: number) =>
    new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dubai" }).format(new Date().getTime() + days * 86_400_000);

  return (
    <AdminShell page="Agencies" description="Companies that offer Edua to their clients on their own page.">
        {agencies ? (
          <AgenciesTable agencies={agencies} today={dubaiDate(0)} defaultTrialEnd={dubaiDate(100)} />
        ) : (
          <p className="text-sm text-red-600">
            The agency list could not be loaded. Make sure you have run supabase/agencies.sql in Supabase.
          </p>
        )}
    </AdminShell>
  );
}

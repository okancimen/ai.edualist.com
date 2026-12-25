import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ADMIN_COOKIE, isValidAdminSession } from "@/lib/admin-session";
import { listSchools } from "@/lib/schools";
import { AdminShell } from "../AdminShell";
import { SchoolsTable } from "./SchoolsTable";

export default async function SchoolsPage() {
  if (!isValidAdminSession((await cookies()).get(ADMIN_COOKIE)?.value)) redirect("/admin");

  const schools = await listSchools().catch((e) => {
    console.error("School list failed:", e);
    return null;
  });

  return (
    <AdminShell page="Schools" description="The school details Edua uses when she answers families.">
        {schools ? (
          <SchoolsTable schools={schools} />
        ) : (
          <p className="text-sm text-red-600">
            The school list could not be loaded. Make sure you have run supabase/schools.sql in Supabase.
          </p>
        )}
    </AdminShell>
  );
}

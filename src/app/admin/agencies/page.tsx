import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ADMIN_COOKIE, isValidAdminSession } from "@/lib/admin-session";
import { listAgencies } from "@/lib/partners";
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
    <div className="min-h-screen bg-gray-50">
      <header className="flex items-center justify-between px-6 py-4 border-b border-gray-200 bg-white">
        <span className="text-lg font-semibold text-gray-900">Edua Admin: Acenteler</span>
        <Link href="/admin" className="text-sm text-gray-500 hover:text-gray-800">
          Sohbetler
        </Link>
      </header>
      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
        {agencies ? (
          <AgenciesTable agencies={agencies} today={dubaiDate(0)} defaultTrialEnd={dubaiDate(100)} />
        ) : (
          <p className="text-sm text-red-600">
            Acente listesi yüklenemedi. Supabase&apos;de supabase/agencies.sql dosyasını çalıştırdığınızdan emin olun.
          </p>
        )}
      </main>
    </div>
  );
}

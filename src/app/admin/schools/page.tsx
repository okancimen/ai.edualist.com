import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ADMIN_COOKIE, isValidAdminSession } from "@/lib/admin-session";
import { listSchools } from "@/lib/schools";
import { SchoolsTable } from "./SchoolsTable";

export default async function SchoolsPage() {
  if (!isValidAdminSession((await cookies()).get(ADMIN_COOKIE)?.value)) redirect("/admin");

  const schools = await listSchools().catch((e) => {
    console.error("School list failed:", e);
    return null;
  });

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="flex items-center justify-between px-6 py-4 border-b border-gray-200 bg-white">
        <span className="text-lg font-semibold text-gray-900">Edua Admin: Okullar</span>
        <Link href="/admin" className="text-sm text-gray-500 hover:text-gray-800">
          Sohbetler
        </Link>
      </header>
      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
        {schools ? (
          <SchoolsTable schools={schools} />
        ) : (
          <p className="text-sm text-red-600">
            Okul listesi yüklenemedi. Supabase&apos;de supabase/schools.sql dosyasını çalıştırdığınızdan emin olun.
          </p>
        )}
      </main>
    </div>
  );
}

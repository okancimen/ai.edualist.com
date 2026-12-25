import Link from "next/link";
import { cookies } from "next/headers";
import { ADMIN_COOKIE, isValidAdminSession } from "@/lib/admin-session";
import { listAgencies } from "@/lib/partners";
import { getSupabase } from "@/lib/supabase";
import { LoginForm } from "./LoginForm";
import { logout } from "./actions";
import { LeadsTable } from "./LeadsTable";

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const cookieStore = await cookies();
  const { error } = await searchParams;

  if (!isValidAdminSession(cookieStore.get(ADMIN_COOKIE)?.value)) {
    return <LoginForm error={error} />;
  }

  const { data: leads } = await getSupabase()
    .from("sessions")
    .select("*") // the agency columns exist only after supabase/partners.sql has been run
    .not("user_email", "is", null)
    .order("created_at", { ascending: false });

  const { count: totalSessions } = await getSupabase()
    .from("sessions")
    .select("*", { count: "exact", head: true });

  const { data: agencyChats } = await getSupabase()
    .from("sessions")
    .select("partner, partner_agent, summary_shared_at")
    .not("partner", "is", null);

  const partners = new Map(
    (
      await listAgencies().catch((e) => {
        console.error("Agency list failed:", e);
        return [];
      })
    ).map((a) => [a.slug, a])
  );

  const agencies = new Map<string, { agency: string; agent: string; chats: number; shared: number }>();
  for (const chat of agencyChats ?? []) {
    const partner = partners.get(chat.partner);
    const key = `${chat.partner}/${chat.partner_agent ?? ""}`;
    const row = agencies.get(key) ?? {
      agency: partner?.name ?? chat.partner,
      agent: partner?.agents[chat.partner_agent]?.name ?? chat.partner_agent ?? "—",
      chats: 0,
      shared: 0,
    };
    row.chats += 1;
    if (chat.summary_shared_at) row.shared += 1;
    agencies.set(key, row);
  }

  const rows = (leads ?? []) as Parameters<typeof LeadsTable>[0]["rows"];

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="flex items-center justify-between px-6 py-4 border-b border-gray-200 bg-white">
        <span className="text-lg font-semibold text-gray-900">Edua Admin</span>
        <div className="flex items-center gap-5">
          <Link href="/admin/agencies" className="text-sm text-gray-500 hover:text-gray-800">
            Agencies
          </Link>
          <Link href="/admin/schools" className="text-sm text-gray-500 hover:text-gray-800">
            Schools
          </Link>
          <form action={logout}>
            <button
              type="submit"
              className="text-sm text-gray-500 hover:text-gray-800"
            >
              Log out
            </button>
          </form>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-8 flex flex-col gap-8">
        {/* Stats */}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          <StatCard label="Total chats" value={totalSessions ?? 0} />
          <StatCard label="Gave an email" value={rows.length} />
          <StatCard
            label="Conversion rate"
            value={
              totalSessions
                ? `${Math.round((rows.length / totalSessions) * 100)}%`
                : "—"
            }
          />
        </div>

        {/* Agencies */}
        {agencies.size > 0 && (
          <div>
            <h2 className="text-sm font-semibold text-gray-700 mb-3">Agencies</h2>
            <div className="bg-white border border-gray-200 rounded-2xl overflow-x-auto shadow-sm">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-100 text-left text-xs text-gray-500 uppercase tracking-wide">
                    <th className="px-4 py-3 font-medium">Agency</th>
                    <th className="px-4 py-3 font-medium">Agent</th>
                    <th className="px-4 py-3 font-medium text-right">Chats</th>
                    <th className="px-4 py-3 font-medium text-right">Summaries shared</th>
                  </tr>
                </thead>
                <tbody>
                  {[...agencies].map(([key, a]) => (
                    <tr key={key} className="border-b border-gray-50 last:border-0 text-gray-700">
                      <td className="px-4 py-3">{a.agency}</td>
                      <td className="px-4 py-3">{a.agent}</td>
                      <td className="px-4 py-3 text-right">{a.chats}</td>
                      <td className="px-4 py-3 text-right">{a.shared}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Leads table */}
        <div>
          <h2 className="text-sm font-semibold text-gray-700 mb-3">
            Leads: visitors who gave an email
          </h2>
          {rows.length === 0 ? (
            <p className="text-sm text-gray-400">No leads yet.</p>
          ) : (
            <LeadsTable rows={rows} />
          )}
        </div>
      </main>
    </div>
  );
}

function StatCard({
  label,
  value,
}: {
  label: string;
  value: number | string;
}) {
  return (
    <div className="bg-white border border-gray-200 rounded-2xl px-5 py-4 shadow-sm">
      <p className="text-xs text-gray-500 mb-1">{label}</p>
      <p className="text-2xl font-semibold text-gray-900">{value}</p>
    </div>
  );
}

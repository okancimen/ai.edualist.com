import { cookies } from "next/headers";
import { ADMIN_COOKIE, isValidAdminSession } from "@/lib/admin-session";
import { parseRange, rangeTimes } from "@/lib/date-range";
import { listAgencies } from "@/lib/partners";
import { getSupabase } from "@/lib/supabase";
import { LoginForm } from "./LoginForm";
import { AdminShell } from "./AdminShell";
import { DateFilter } from "./DateFilter";
import { CARD, HEAD_ROW, ROW, TH } from "./ui";
import { LeadsTable } from "./LeadsTable";

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; from?: string | string[]; to?: string | string[] }>;
}) {
  const cookieStore = await cookies();
  const { error, from, to } = await searchParams;

  if (!isValidAdminSession(cookieStore.get(ADMIN_COOKIE)?.value)) {
    return <LoginForm error={error} />;
  }

  const now = new Date().getTime();
  const range = parseRange(from, to);
  const { since = "-infinity", until = "infinity" } = rangeTimes(range);

  const [{ data: leads }, { count: totalSessions }, { data: agencyChats }] = await Promise.all([
    getSupabase()
      .from("sessions")
      .select("id, user_name, user_email, message_count, created_at, messages, utm_source, partner")
      .not("user_email", "is", null)
      .gte("created_at", since)
      .lt("created_at", until)
      .order("created_at", { ascending: false }),
    getSupabase()
      .from("sessions")
      .select("*", { count: "exact", head: true })
      .gte("created_at", since)
      .lt("created_at", until),
    getSupabase()
      .from("sessions")
      .select("partner, partner_agent, summary_shared_at")
      .not("partner", "is", null)
      .gte("created_at", since)
      .lt("created_at", until),
  ]);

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
    <AdminShell page="Chats" description="How families use Edua, and who left their email.">
      <div className="flex flex-col gap-10">
        <DateFilter range={range} now={now} />

        {/* Stats */}
        <div className="grid gap-4 sm:grid-cols-3">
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
            <h2 className="mb-3 text-base font-semibold tracking-tight text-slate-900">Agencies</h2>
            <div className={`${CARD} overflow-x-auto`}>
              <table className="w-full text-sm">
                <thead>
                  <tr className={HEAD_ROW}>
                    <th className={TH}>Agency</th>
                    <th className={TH}>Agent</th>
                    <th className={`${TH} text-right`}>Chats</th>
                    <th className={`${TH} text-right`}>Summaries shared</th>
                  </tr>
                </thead>
                <tbody>
                  {[...agencies].map(([key, a]) => (
                    <tr key={key} className={ROW}>
                      <td className="px-4 py-3 font-medium text-slate-900">{a.agency}</td>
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
          <h2 className="mb-3 text-base font-semibold tracking-tight text-slate-900">
            Leads: visitors who gave an email
          </h2>
          {rows.length === 0 ? (
            <p className={`${CARD} px-4 py-10 text-center text-sm text-slate-500`}>{range.from || range.to ? "No leads in this period." : "No leads yet."}</p>
          ) : (
            <LeadsTable rows={rows} />
          )}
        </div>
      </div>
    </AdminShell>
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
    <div className={`${CARD} px-5 py-5`}>
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-1 text-3xl font-semibold tracking-tight tabular-nums text-slate-900">{value}</p>
    </div>
  );
}

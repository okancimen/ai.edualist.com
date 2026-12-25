"use client";

import { useState } from "react";
import { Badge, CARD, CloseButton, FIELD, HEAD_ROW, Initial, ROW, TH } from "./ui";

type Message = { role: "user" | "assistant"; content: string };

type Session = {
  user_name: string | null;
  user_email: string | null;
  message_count: number;
  created_at: string;
  messages: Message[] | null;
  utm_source: string | null;
  partner?: string | null;
};

function formatDate(iso: string) {
  return new Date(iso).toLocaleString("en-GB", {
    timeZone: "Europe/Istanbul",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function LeadsTable({ rows }: { rows: Session[] }) {
  const [selected, setSelected] = useState<Session | null>(null);
  const [agency, setAgency] = useState("");

  const agencies = [...new Set(rows.flatMap((r) => r.partner ?? []))].sort();
  const visible = rows.filter((r) => !agency || (agency === "-" ? !r.partner : r.partner === agency));

  return (
    <>
      {agencies.length > 0 && (
        <select
          aria-label="Filter by agency"
          value={agency}
          onChange={(e) => setAgency(e.target.value)}
          className={`${FIELD} mb-3 sm:max-w-52`}
        >
          <option value="">All</option>
          <option value="-">Main site</option>
          {agencies.map((a) => (
            <option key={a} value={a}>
              {a}
            </option>
          ))}
        </select>
      )}
      <div className={`${CARD} overflow-x-auto`}>
        <table className="w-full text-sm">
          <thead>
            <tr className={HEAD_ROW}>
              <th className={TH}>Name</th>
              <th className={TH}>Email</th>
              <th className={TH}>Source</th>
              <th className={`${TH} text-right`}>Messages</th>
              <th className={`${TH} text-right`}>Date</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((s, i) => (
              <tr
                key={i}
                className={ROW}
              >
                <td className="px-4 py-3">
                  <button
                    onClick={() => setSelected(s)}
                    className="flex items-center gap-3 text-left font-medium whitespace-nowrap text-slate-900 hover:text-brand"
                  >
                    <Initial name={s.user_name ?? ""} />
                    {s.user_name ?? "—"}
                  </button>
                </td>
                <td className="px-4 py-3">
                  {s.user_email ? (
                    <a
                      href={`mailto:${s.user_email}`}
                      className="text-slate-700 hover:underline"
                    >
                      {s.user_email}
                    </a>
                  ) : (
                    <span className="text-slate-400">—</span>
                  )}
                </td>
                <td className="px-4 py-3">
                  {s.partner ? (
                    <Badge tone="purple">{s.partner}</Badge>
                  ) : s.utm_source ? (
                    <Badge tone="gray">{s.utm_source}</Badge>
                  ) : (
                    <span className="text-slate-300">—</span>
                  )}
                </td>
                <td className="px-4 py-3 text-right text-slate-600">
                  {s.message_count}
                </td>
                <td className="px-4 py-3 text-right whitespace-nowrap text-slate-500 tabular-nums">
                  {formatDate(s.created_at)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Conversation modal */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs"
          onClick={() => setSelected(null)}
        >
          <div
            className="bg-white rounded-2xl w-full max-w-2xl max-h-[80vh] flex flex-col shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <div>
                <p className="font-semibold text-slate-900">
                  {selected.user_name ?? "—"}
                </p>
                {selected.user_email && (
                  <p className="text-sm text-slate-500">{selected.user_email}</p>
                )}
              </div>
              <CloseButton onClick={() => setSelected(null)} />
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-4 flex flex-col gap-3">
              {!selected.messages?.length ? (
                <p className="text-sm text-slate-400 text-center py-8">
                  No chat history was saved for this visit.
                </p>
              ) : (
                selected.messages.map((m, i) => (
                  <div
                    key={i}
                    className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`rounded-2xl px-4 py-2.5 text-sm leading-relaxed max-w-[85%] whitespace-pre-wrap ${
                        m.role === "user"
                          ? "bg-brand text-white rounded-br-sm"
                          : "bg-slate-100 text-slate-800 rounded-bl-sm"
                      }`}
                    >
                      {m.content}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

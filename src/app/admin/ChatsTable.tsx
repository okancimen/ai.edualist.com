"use client";

import { useRef, useState } from "react";
import { type ChatResult, deleteChats, loadChat } from "./actions";
import { formatLocation } from "@/lib/location";
import { Badge, CARD, CloseButton, DANGER, FIELD, HEAD_ROW, Initial, ROW, SECONDARY, TH } from "./ui";

type Session = {
  id: string | number;
  user_name: string | null;
  user_email: string | null;
  message_count: number;
  created_at: string;
  utm_source: string | null;
  partner?: string | null;
  city: string | null;
  country: string | null;
};

function formatDate(iso: string) {
  return new Date(iso).toLocaleString("en-GB", {
    timeZone: "Asia/Dubai",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

const EMAIL_FILTERS = [
  { value: "all", label: "All" },
  { value: "yes", label: "Gave an email" },
  { value: "no", label: "No email" },
] as const;

export function ChatsTable({ rows }: { rows: Session[] }) {
  const [selected, setSelected] = useState<Session | null>(null);
  const opened = useRef<Session["id"] | null>(null);
  const [chat, setChat] = useState<ChatResult | null>(null);
  const [email, setEmail] = useState<(typeof EMAIL_FILTERS)[number]["value"]>("all");
  const [agency, setAgency] = useState("");
  const [ticked, setTicked] = useState<Session["id"][]>([]);
  const [confirming, setConfirming] = useState(false);

  const agencies = [...new Set(rows.flatMap((r) => r.partner ?? []))].sort();
  // The chosen agency can drop out of the list when the period changes
  const shown = agency === "-" || agencies.includes(agency) ? agency : "";
  const visible = rows.filter(
    (r) =>
      (email === "all" || (email === "yes") === !!r.user_email) &&
      (!shown || (shown === "-" ? !r.partner : r.partner === shown))
  );
  // Only chats that are on screen can be deleted, whatever was ticked before the list changed
  const chosen = visible.filter((r) => ticked.includes(r.id));
  const chatCount = `${chosen.length} ${chosen.length === 1 ? "chat" : "chats"}`;

  async function open(row: Session) {
    opened.current = row.id;
    setSelected(row);
    setChat(null);
    const result = await loadChat(row.id).catch(
      (): ChatResult => ({ ok: false, error: "Could not load this chat. Please try again." })
    );
    // Another chat may have been opened while this one was loading
    if (opened.current === row.id) setChat(result);
  }

  return (
    <>
      <div className="mb-3 flex min-h-9.5 flex-wrap items-center gap-3">
        <div role="group" aria-label="Filter by email" className="flex gap-1 rounded-lg bg-slate-200/60 p-1">
          {EMAIL_FILTERS.map((f) => (
            <button
              key={f.value}
              onClick={() => setEmail(f.value)}
              aria-pressed={email === f.value}
              className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
                email === f.value ? "bg-white text-slate-900 shadow-xs" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
        {agencies.length > 0 && (
          <select
            aria-label="Filter by agency"
            value={shown}
            onChange={(e) => setAgency(e.target.value)}
            className={`${FIELD} sm:max-w-52`}
          >
            <option value="">All sites</option>
            <option value="-">Main site</option>
            {agencies.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
        )}
        {chosen.length > 0 && (
          <div className="flex items-center gap-3 sm:ml-auto">
            <span className="text-sm text-slate-500">{chatCount} selected</span>
            <button onClick={() => setTicked([])} className={SECONDARY}>
              Clear
            </button>
            <button onClick={() => setConfirming(true)} className={DANGER}>
              Delete
            </button>
          </div>
        )}
      </div>
      <div className={`${CARD} overflow-x-auto`}>
        <table className="w-full text-sm">
          <thead>
            <tr className={HEAD_ROW}>
              <th className="w-0 py-3 pl-4">
                <input
                  type="checkbox"
                  aria-label="Select all"
                  checked={chosen.length > 0 && chosen.length === visible.length}
                  onChange={(e) => setTicked(e.target.checked ? visible.map((r) => r.id) : [])}
                  className="block size-4 accent-brand"
                />
              </th>
              <th className={TH}>Name</th>
              <th className={TH}>Email</th>
              <th className={TH}>Location (approx.)</th>
              <th className={TH}>Source</th>
              <th className={`${TH} text-right`}>Messages</th>
              <th className={`${TH} text-right`}>Date</th>
            </tr>
          </thead>
          <tbody>
            {visible.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center text-slate-500">
                  No chats match these filters.
                </td>
              </tr>
            )}
            {visible.map((s) => (
              <tr key={s.id} className={ROW}>
                <td className="py-3 pl-4">
                  <input
                    type="checkbox"
                    aria-label={`Select ${s.user_name ?? s.user_email ?? "chat"}`}
                    checked={ticked.includes(s.id)}
                    onChange={(e) =>
                      setTicked(e.target.checked ? [...ticked, s.id] : ticked.filter((id) => id !== s.id))
                    }
                    className="block size-4 accent-brand"
                  />
                </td>
                <td className="px-4 py-3">
                  <button
                    onClick={() => open(s)}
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
                    <span className="text-slate-400">No email</span>
                  )}
                </td>
                <td className="px-4 py-3">
                  {formatLocation(s) ?? <span className="text-slate-300">—</span>}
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

      {confirming && chosen.length > 0 && (
        <ConfirmDelete chats={chosen} title={`Delete ${chatCount}?`} onClose={() => setConfirming(false)} />
      )}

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
                {formatLocation(selected) && (
                  <p className="text-sm text-slate-500">Approximate location: {formatLocation(selected)}</p>
                )}
              </div>
              <CloseButton onClick={() => setSelected(null)} />
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-4 flex flex-col gap-3">
              {!chat ? (
                <p className="text-sm text-slate-400 text-center py-8">Loading...</p>
              ) : !chat.ok ? (
                <p role="alert" className="text-sm text-red-600 text-center py-8">
                  {chat.error}
                </p>
              ) : !chat.messages.length ? (
                <p className="text-sm text-slate-400 text-center py-8">
                  No chat history was saved for this visit.
                </p>
              ) : (
                chat.messages.map((m, i) => (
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

function ConfirmDelete({ chats, title, onClose }: { chats: Session[]; title: string; onClose: () => void }) {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");
  const names = chats.slice(0, 5).map((c) => c.user_name ?? c.user_email ?? "No name");

  async function confirm() {
    setDeleting(true);
    setError("");
    try {
      const result = await deleteChats(chats.map((c) => c.id));
      if (result.ok) return onClose();
      setError(result.error);
    } catch {
      setError("Could not delete. Please try again.");
    }
    setDeleting(false);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs">
      <div role="alertdialog" aria-modal="true" aria-label={title} className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
        <h2 className="text-lg font-semibold tracking-tight text-slate-900">{title}</h2>
        <p className="mt-2 text-sm font-medium break-words text-slate-700">
          {names.join(", ")}
          {chats.length > names.length && ` and ${chats.length - names.length} more`}
        </p>
        <p className="mt-2 text-sm text-slate-600">
          This permanently deletes the name, any email and the full chat, and removes it from the totals. It can&apos;t be
          undone. Emails already in your inbox stay there.
        </p>
        {error && (
          <p role="alert" className="mt-3 text-sm text-red-600">
            {error}
          </p>
        )}
        <div className="mt-6 flex justify-end gap-3">
          <button autoFocus onClick={onClose} disabled={deleting} className={SECONDARY}>
            Cancel
          </button>
          <button onClick={confirm} disabled={deleting} className={DANGER}>
            {deleting ? "Deleting..." : "Delete permanently"}
          </button>
        </div>
      </div>
    </div>
  );
}

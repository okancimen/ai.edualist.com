// Shared look of the admin pages.
import type { FormEventHandler, ReactNode } from "react";

export const FIELD =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-xs outline-none transition placeholder:text-slate-400 hover:border-slate-400 focus:border-brand focus:ring-3 focus:ring-brand/15";
export const PRIMARY =
  "inline-flex items-center justify-center rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white shadow-xs transition hover:bg-brand-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-50";
export const SECONDARY =
  "inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-xs transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-50";
export const DANGER =
  "inline-flex items-center justify-center rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white shadow-xs transition hover:bg-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 disabled:opacity-50";
export const CARD = "rounded-xl border border-slate-200 bg-white shadow-xs";
export const HEAD_ROW = "border-b border-slate-200 bg-slate-50 text-left text-xs text-slate-500";
export const TH = "px-4 py-3 font-medium whitespace-nowrap";
export const ROW = "border-b border-slate-100 text-slate-600 transition-colors last:border-0 hover:bg-slate-50";

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5 text-sm font-medium text-slate-700 *:font-normal">
      {label}
      {children}
    </label>
  );
}

const TONES = {
  green: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  blue: "bg-sky-50 text-sky-700 ring-sky-600/20",
  amber: "bg-amber-50 text-amber-800 ring-amber-600/25",
  red: "bg-red-50 text-red-700 ring-red-600/20",
  purple: "bg-brand/8 text-brand ring-brand/20",
  gray: "bg-slate-100 text-slate-600 ring-slate-500/20",
};
export type Tone = keyof typeof TONES;

export function Badge({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset ${TONES[tone]}`}
    >
      {children}
    </span>
  );
}

export function Initial({ name }: { name: string }) {
  return (
    <span
      aria-hidden
      className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand/10 text-sm font-semibold text-brand"
    >
      {name.trim().charAt(0).toLocaleUpperCase("en") || "?"}
    </span>
  );
}

/** A form in a panel that slides in from the right. */
export function FormPanel({
  title,
  saving,
  error,
  onSubmit,
  onClose,
  children,
}: {
  title: string;
  saving: boolean;
  error: string;
  onSubmit: FormEventHandler<HTMLFormElement>;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 opacity-100 backdrop-blur-xs transition-opacity duration-200 starting:opacity-0">
      <form
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onSubmit={onSubmit}
        className="flex h-full w-full max-w-2xl translate-x-0 flex-col bg-white shadow-2xl transition-transform duration-200 motion-reduce:transition-none starting:translate-x-full"
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h2 className="text-lg font-semibold tracking-tight text-slate-900">{title}</h2>
          <CloseButton onClick={onClose} disabled={saving} />
        </div>
        <div className="grid flex-1 content-start gap-5 overflow-y-auto px-6 py-6 sm:grid-cols-2">{children}</div>
        <div className="flex flex-wrap items-center gap-3 border-t border-slate-200 bg-slate-50 px-6 py-4">
          <button type="submit" disabled={saving} className={PRIMARY}>
            {saving ? "Saving..." : "Save"}
          </button>
          <button type="button" onClick={onClose} disabled={saving} className={SECONDARY}>
            Cancel
          </button>
          {error && (
            <p role="alert" className="text-sm text-red-600">
              {error}
            </p>
          )}
        </div>
      </form>
    </div>
  );
}

export function CloseButton({ onClick, disabled }: { onClick: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      aria-label="Close"
      onClick={onClick}
      disabled={disabled}
      className="-mr-2 rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
    >
      <svg viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round">
        <path d="m5 5 10 10M15 5 5 15" />
      </svg>
    </button>
  );
}

import Form from "next/form";
import Link from "next/link";
import { type DateRange, lastDays } from "@/lib/date-range";
import { FIELD, SECONDARY } from "./ui";

/** Chooses the days shown on the Chats page. The choice is kept in the page address. */
export function DateFilter({ range, now }: { range: DateRange; now: number }) {
  const presets: { label: string; range: DateRange }[] = [
    { label: "All time", range: {} },
    { label: "Today", range: lastDays(1, now) },
    { label: "Last 7 days", range: lastDays(7, now) },
    { label: "Last 30 days", range: lastDays(30, now) },
  ];

  return (
    <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
      <nav aria-label="Period" className="flex flex-wrap gap-1 self-start rounded-lg bg-slate-200/60 p-1">
        {presets.map(({ label, range: preset }) => {
          const active = preset.from === range.from && preset.to === range.to;
          return (
            <Link
              key={label}
              href={preset.from ? `/admin?from=${preset.from}&to=${preset.to}` : "/admin"}
              aria-current={active ? "true" : undefined}
              className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
                active ? "bg-white text-slate-900 shadow-xs" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {label}
            </Link>
          );
        })}
      </nav>
      {/* The key resets the fields when a preset is chosen */}
      <Form action="/admin" key={`${range.from}/${range.to}`} className="flex flex-wrap items-end gap-2">
        {(["from", "to"] as const).map((name) => (
          <label key={name} className="flex flex-col gap-1.5 text-sm font-medium text-slate-700">
            {name === "from" ? "From" : "To"}
            <input type="date" name={name} defaultValue={range[name]} className={`${FIELD} font-normal`} />
          </label>
        ))}
        <button type="submit" className={SECONDARY}>
          Apply
        </button>
      </Form>
    </div>
  );
}

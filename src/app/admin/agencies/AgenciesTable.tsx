"use client";

import Image from "next/image";
import { ChangeEvent, FormEvent, useState } from "react";
import {
  type Agency,
  AGENCY_KINDS,
  brandStyle,
  DEFAULT_COLOR,
  MAX_DAILY_MESSAGES,
  MAX_LOGO_CHARS,
  MAX_SLUG_CHARS,
  slugify,
} from "@/lib/agency-types";
import { saveAgency } from "./actions";

const SITE = "https://ai.edualist.com/p/";

const KIND_LABELS = {
  agency: "Real estate agency",
  relocation: "Relocation company",
  publication: "Property publication",
} satisfies Record<(typeof AGENCY_KINDS)[number], string>;

const FIELD =
  "w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-[#4241db] focus:ring-2 focus:ring-[#4241db]/20";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1 text-xs text-gray-600">
      {label}
      {children}
    </label>
  );
}

function CopyLink({ url, label }: { url: string; label: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      title={url}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(url);
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        } catch {
          // The address is in the title and behind the open link
        }
      }}
      className="rounded-lg border border-gray-300 px-2 py-1 text-xs text-gray-700 hover:bg-gray-100"
    >
      {copied ? "Copied" : label}
    </button>
  );
}

export function AgenciesTable({
  agencies,
  today,
  defaultTrialEnd,
}: {
  agencies: Agency[];
  today: string;
  defaultTrialEnd: string;
}) {
  const [editing, setEditing] = useState<Agency | "new" | null>(null);

  return (
    <>
      <div className="mb-4 flex items-center justify-between">
        <p className="text-sm text-gray-500">{agencies.length} {agencies.length === 1 ? "agency" : "agencies"}</p>
        <button
          onClick={() => setEditing("new")}
          className="rounded-xl bg-[#4241db] px-4 py-2 text-sm font-medium text-white hover:bg-[#3736b8]"
        >
          Add agency
        </button>
      </div>

      <div className="bg-white border border-gray-200 rounded-2xl overflow-x-auto shadow-sm">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-100 text-left text-xs text-gray-500 uppercase tracking-wide">
              <th className="px-4 py-3 font-medium">Agency</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Trial ends</th>
              <th className="px-4 py-3 font-medium">Daily messages</th>
              <th className="px-4 py-3 font-medium">Links</th>
            </tr>
          </thead>
          <tbody>
            {agencies.map((a) => (
              <tr key={a.slug} className="border-b border-gray-50 last:border-0 text-gray-600">
                <td className="px-4 py-3">
                  <button
                    onClick={() => setEditing(a)}
                    className="text-left font-medium text-[#4241db] hover:underline"
                  >
                    {a.name}
                  </button>
                </td>
                <td className="px-4 py-3">{!a.active ? "Paused" : a.signed ? "Signed" : "Preview"}</td>
                <td className={`px-4 py-3 whitespace-nowrap ${a.trial_ends && a.trial_ends < today ? "text-red-600" : ""}`}>
                  {a.trial_ends ?? "—"}
                  {a.trial_ends && a.trial_ends < today && " (ended)"}
                </td>
                <td className="px-4 py-3">{a.daily_messages}</td>
                <td className="px-4 py-3">
                  {a.active ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <a
                        href={`/p/${a.slug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-[#4241db] hover:underline"
                      >
                        Open
                      </a>
                      <CopyLink url={SITE + a.slug} label="Copy link" />
                      {a.signed &&
                        Object.entries(a.agents).map(([id, agent]) => (
                          <CopyLink key={id} url={`${SITE}${a.slug}?agent=${id}`} label={agent.name} />
                        ))}
                    </div>
                  ) : (
                    "—"
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!agencies.length && <p className="px-4 py-6 text-center text-sm text-gray-400">No agencies yet.</p>}
      </div>

      {editing && (
        <AgencyForm
          agency={editing === "new" ? null : editing}
          defaultTrialEnd={defaultTrialEnd}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}

/** Redraws the chosen image small enough to store. This also removes any code an SVG may contain. */
async function shrinkLogo(file: File): Promise<string | null> {
  const url = URL.createObjectURL(file);
  try {
    const image = new window.Image();
    image.src = url;
    await image.decode();
    const { naturalWidth: width, naturalHeight: height } = image;
    if (!width || !height) return null;
    // Shown at most 128 x 36 pixels, stored larger for sharp screens
    const scale = Math.min(384 / width, 108 / height);
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    const context = canvas.getContext("2d");
    if (!context) return null;
    context.imageSmoothingQuality = "high";
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const data = canvas.toDataURL("image/png");
    return data.length <= MAX_LOGO_CHARS ? data : null;
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(url);
  }
}

function AgencyForm({
  agency,
  defaultTrialEnd,
  onClose,
}: {
  agency: Agency | null;
  defaultTrialEnd: string;
  onClose: () => void;
}) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [name, setName] = useState(agency?.name ?? "");
  // Follows the name until it is edited by hand
  const [typedSlug, setTypedSlug] = useState<string | null>(null);
  const slug = agency?.slug ?? typedSlug ?? slugify(name);
  const [color, setColor] = useState(agency?.color ?? DEFAULT_COLOR);
  const [logo, setLogo] = useState(agency?.logo ?? "");
  const [signed, setSigned] = useState(agency?.signed ?? false);

  async function chooseLogo(e: ChangeEvent<HTMLInputElement>) {
    const input = e.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    const data = await shrinkLogo(file);
    input.value = "";
    setError(data ? "" : "The logo could not be read. Please try a PNG or JPG image.");
    if (data) setLogo(data);
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    // Not a form action: React would clear the fields after a failed save
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const result = await saveAgency(agency?.slug ?? null, new FormData(e.currentTarget));
      if (result.ok) return onClose();
      setError(result.error);
    } catch {
      setError("Could not save. Please try again.");
    }
    setSaving(false);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <form
        role="dialog"
        aria-modal="true"
        aria-label={agency?.name ?? "New agency"}
        onSubmit={submit}
        className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-2xl bg-white shadow-xl"
      >
        <h2 className="border-b border-gray-100 px-6 py-4 font-semibold text-gray-900">
          {agency?.name ?? "New agency"}
        </h2>
        <div className="grid gap-4 overflow-y-auto px-6 py-4 sm:grid-cols-2">
          <Field label="Agency name *">
            <input
              name="name"
              required
              maxLength={60}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={FIELD}
            />
          </Field>
          <Field label={agency ? "Link name (can't be changed)" : "Link name * (can't be changed later)"}>
            <input
              name="slug"
              required
              maxLength={MAX_SLUG_CHARS}
              pattern="[a-z0-9]+(-[a-z0-9]+)*"
              title="Lowercase letters, numbers and hyphens"
              value={slug}
              onChange={(e) => setTypedSlug(e.target.value)}
              disabled={!!agency}
              className={`${FIELD} disabled:bg-gray-100`}
            />
          </Field>
          <p className="-mt-2 break-all text-xs text-gray-500 sm:col-span-2">
            {SITE}
            {slug}
          </p>

          <Field label="Logo (PNG or JPG)">
            <input type="file" accept="image/*" onChange={chooseLogo} className="text-sm text-gray-700" />
          </Field>
          <Field label="Brand colour">
            <input
              type="color"
              name="color"
              value={color}
              onChange={(e) => setColor(e.target.value)}
              className="h-9 w-20 rounded-lg border border-gray-300 bg-white p-1"
            />
          </Field>
          <input type="hidden" name="logo" value={logo} />

          <div className="sm:col-span-2" style={brandStyle(color)}>
            <p className="mb-1 text-xs text-gray-600">How the page will look</p>
            <div className="overflow-hidden rounded-xl border border-gray-200">
              <div className="flex items-center gap-2 border-b border-gray-200 px-4 py-3">
                {logo && (
                  <Image src={logo} alt="" width={36} height={36} unoptimized className="h-9 w-auto max-w-32 object-contain" />
                )}
                <span className="font-semibold text-gray-900">Edua by {name || "…"}</span>
                {logo && (
                  <button
                    type="button"
                    onClick={() => setLogo("")}
                    className="ml-auto text-xs text-gray-500 hover:text-gray-800"
                  >
                    Remove logo
                  </button>
                )}
              </div>
              <div className="flex justify-end bg-gray-50 px-4 py-3">
                <span className="rounded-2xl rounded-br-sm bg-brand px-4 py-2 text-sm text-brand-text">
                  Which schools are good for Year 4?
                </span>
              </div>
            </div>
          </div>

          <Field label="Status">
            <select
              name="signed"
              value={signed ? "yes" : "no"}
              onChange={(e) => setSigned(e.target.value === "yes")}
              className={FIELD}
            >
              <option value="no">Preview: no agreement yet</option>
              <option value="yes">Signed</option>
            </select>
          </Field>
          <Field label="Company type">
            <select name="kind" defaultValue={agency?.kind ?? "agency"} className={FIELD}>
              {AGENCY_KINDS.map((k) => (
                <option key={k} value={k}>
                  {KIND_LABELS[k]}
                </option>
              ))}
            </select>
          </Field>
          <p className="-mt-2 text-xs text-gray-500 sm:col-span-2">
            {signed
              ? "Summaries approved by families go to the agency. Edua says that the agency offers her to its clients."
              : "Summaries come only to Edualist. Edua does not claim a partnership."}
          </p>

          <Field label={`Email that receives summaries${signed ? " *" : ""}`}>
            <input
              name="email"
              type="email"
              required={signed}
              maxLength={254}
              defaultValue={agency?.email ?? ""}
              className={FIELD}
            />
          </Field>
          <Field label={`Daily message limit (at most ${MAX_DAILY_MESSAGES})`}>
            <input
              name="daily_messages"
              type="number"
              required
              min={1}
              max={MAX_DAILY_MESSAGES}
              defaultValue={agency?.daily_messages ?? 100}
              className={FIELD}
            />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Agents (optional, one per line). Each gets their own link, which changes if their name changes.">
              <textarea
                name="agents"
                rows={3}
                maxLength={5000}
                placeholder={"Sara Ali, sara@agency.com\nOmar Khan, omar@agency.com"}
                defaultValue={Object.values(agency?.agents ?? {})
                  .map((a) => `${a.name}, ${a.email}`)
                  .join("\n")}
                className={FIELD}
              />
            </Field>
          </div>
          <Field label="Trial end date (a reminder only, the page stays open)">
            <input
              name="trial_ends"
              type="date"
              defaultValue={agency ? (agency.trial_ends ?? "") : defaultTrialEnd}
              className={FIELD}
            />
          </Field>
          <Field label="Page">
            <select name="active" defaultValue={agency?.active === false ? "no" : "yes"} className={FIELD}>
              <option value="yes">Open</option>
              <option value="no">Paused</option>
            </select>
          </Field>
        </div>
        <div className="flex items-center gap-3 border-t border-gray-100 px-6 py-4">
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-[#4241db] px-4 py-2 text-sm font-medium text-white hover:bg-[#3736b8] disabled:opacity-40"
          >
            {saving ? "Saving..." : "Save"}
          </button>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-xl px-4 py-2 text-sm text-gray-600 hover:bg-gray-100"
          >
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

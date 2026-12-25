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
import { Badge, CARD, Field, FIELD, FormPanel, HEAD_ROW, Initial, PRIMARY, ROW, TH } from "../ui";
import { saveAgency } from "./actions";

const SITE = "https://ai.edualist.com/p/";

const KIND_LABELS = {
  agency: "Real estate agency",
  relocation: "Relocation company",
  publication: "Property publication",
} satisfies Record<(typeof AGENCY_KINDS)[number], string>;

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
      className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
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
        <p className="text-sm text-slate-500">{agencies.length} {agencies.length === 1 ? "agency" : "agencies"}</p>
        <button
          onClick={() => setEditing("new")}
          className={PRIMARY}
        >
          Add agency
        </button>
      </div>

      <div className={`${CARD} overflow-x-auto`}>
        <table className="w-full text-sm">
          <thead>
            <tr className={HEAD_ROW}>
              <th className={TH}>Agency</th>
              <th className={TH}>Status</th>
              <th className={TH}>Trial ends</th>
              <th className={TH}>Daily messages</th>
              <th className={TH}>Links</th>
            </tr>
          </thead>
          <tbody>
            {agencies.map((a) => (
              <tr key={a.slug} className={ROW}>
                <td className="px-4 py-3">
                  <button onClick={() => setEditing(a)} className="group flex items-center gap-3 text-left">
                    <Initial name={a.name} />
                    <span className="whitespace-nowrap">
                      <span className="block font-medium text-slate-900 group-hover:text-brand">{a.name}</span>
                      <span className="block text-xs text-slate-500">/p/{a.slug}</span>
                    </span>
                  </button>
                </td>
                <td className="px-4 py-3">
                  <Badge tone={!a.active ? "gray" : a.signed ? "green" : "blue"}>
                    {!a.active ? "Paused" : a.signed ? "Signed" : "Preview"}
                  </Badge>
                </td>
                <td className={`px-4 py-3 whitespace-nowrap ${a.trial_ends && a.trial_ends < today ? "text-red-600" : ""}`}>
                  {a.trial_ends ?? "—"}
                  {a.trial_ends && a.trial_ends < today && " (ended)"}
                </td>
                <td className="px-4 py-3">{a.daily_messages}</td>
                <td className="px-4 py-3">
                  {a.active ? (
                    <div className="flex min-w-60 flex-wrap items-center gap-2">
                      <a
                        href={`/p/${a.slug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-md px-2 py-1 text-xs font-medium text-brand hover:bg-brand/10"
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
        {!agencies.length && <p className="px-4 py-6 text-center text-sm text-slate-400">No agencies yet.</p>}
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
    <FormPanel title={agency?.name ?? "New agency"} saving={saving} error={error} onSubmit={submit} onClose={onClose}>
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
              className={`${FIELD} disabled:bg-slate-100`}
            />
          </Field>
          <p className="-mt-3 break-all text-xs text-slate-500 sm:col-span-2">
            {SITE}
            {slug}
          </p>

          <Field label="Logo (PNG or JPG)">
            <input type="file" accept="image/*" onChange={chooseLogo} className="text-sm text-slate-500 file:mr-3 file:rounded-lg file:border file:border-solid file:border-slate-300 file:bg-white file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-slate-700 hover:file:bg-slate-50" />
          </Field>
          <Field label="Brand colour">
            <input
              type="color"
              name="color"
              value={color}
              onChange={(e) => setColor(e.target.value)}
              className="h-9 w-20 rounded-lg border border-slate-300 bg-white p-1"
            />
          </Field>
          <input type="hidden" name="logo" value={logo} />

          <div className="sm:col-span-2" style={brandStyle(color)}>
            <p className="mb-1.5 text-sm font-medium text-slate-700">How the page will look</p>
            <div className="overflow-hidden rounded-lg border border-slate-200">
              <div className="flex items-center gap-2 border-b border-slate-200 px-4 py-3">
                {logo && (
                  <Image src={logo} alt="" width={36} height={36} unoptimized className="h-9 w-auto max-w-32 object-contain" />
                )}
                <span className="font-semibold text-slate-900">Edua by {name || "…"}</span>
                {logo && (
                  <button
                    type="button"
                    onClick={() => setLogo("")}
                    className="ml-auto text-xs text-slate-500 hover:text-slate-800"
                  >
                    Remove logo
                  </button>
                )}
              </div>
              <div className="flex justify-end bg-slate-50 px-4 py-3">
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
          <p className="-mt-3 text-xs text-slate-500 sm:col-span-2">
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
    </FormPanel>
  );
}

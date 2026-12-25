"use client";

import { FormEvent, useState } from "react";
import { AUTHORITIES, CURRICULA, EMIRATES, type Emirate, RATINGS, type School } from "@/lib/school-types";
import { saveSchool } from "./actions";

const RATING_LABELS: Record<string, string> = {
  outstanding: "Outstanding",
  "very-good": "Very Good",
  good: "Good",
  acceptable: "Acceptable",
  weak: "Weak",
  "very-weak": "Very Weak",
  "not-inspected-yet": "Not inspected yet",
};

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

export function SchoolsTable({ schools }: { schools: School[] }) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [emirate, setEmirate] = useState("");
  const [editing, setEditing] = useState<School | "new" | null>(null);

  const query = search.trim().toLocaleLowerCase("en");
  const visible = schools.filter(
    (s) =>
      `${s.name} ${s.area ?? ""}`.toLocaleLowerCase("en").includes(query) &&
      (!emirate || s.emirate === emirate) &&
      (!status || (status === "checked") === !!s.checked_at)
  );
  const checked = schools.filter((s) => s.checked_at).length;

  return (
    <>
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center">
        <input
          type="search"
          aria-label="Search schools"
          placeholder="Search by school or area"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className={`${FIELD} sm:max-w-xs`}
        />
        <select
          aria-label="Emirate"
          value={emirate}
          onChange={(e) => setEmirate(e.target.value)}
          className={`${FIELD} sm:w-44`}
        >
          <option value="">All emirates</option>
          {EMIRATES.map((e) => (
            <option key={e} value={e}>
              {e}
            </option>
          ))}
        </select>
        <select
          aria-label="Approval status"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className={`${FIELD} sm:w-44`}
        >
          <option value="">All</option>
          <option value="checked">Approved</option>
          <option value="unchecked">Awaiting approval</option>
        </select>
        <p className="text-sm text-gray-500 sm:ml-auto">
          {checked} / {schools.length} approved
        </p>
        <button
          onClick={() => setEditing("new")}
          className="rounded-xl bg-[#4241db] px-4 py-2 text-sm font-medium text-white hover:bg-[#3736b8]"
        >
          Add school
        </button>
      </div>

      <div className="bg-white border border-gray-200 rounded-2xl overflow-x-auto shadow-sm">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-100 text-left text-xs text-gray-500 uppercase tracking-wide">
              <th className="px-4 py-3 font-medium">School</th>
              <th className="px-4 py-3 font-medium">Emirate / Area</th>
              <th className="px-4 py-3 font-medium">Rating</th>
              <th className="px-4 py-3 font-medium">Curriculum</th>
              <th className="px-4 py-3 font-medium">Fees</th>
              <th className="px-4 py-3 font-medium">Approved</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((s) => (
              <tr key={s.id} className="border-b border-gray-50 last:border-0 hover:bg-gray-50 text-gray-600">
                <td className="px-4 py-3">
                  <button
                    onClick={() => setEditing(s)}
                    className="text-left font-medium text-[#4241db] hover:underline"
                  >
                    {s.name}
                  </button>
                </td>
                <td className="px-4 py-3">
                  {s.emirate}
                  {s.area && <span className="text-gray-400"> / {s.area}</span>}
                </td>
                <td className="px-4 py-3">
                  {s.rating ? `${AUTHORITIES[s.emirate]}: ${RATING_LABELS[s.rating]}` : "—"}
                  {s.rating_year && <span className="text-gray-400"> ({s.rating_year})</span>}
                </td>
                <td className="px-4 py-3">{s.curricula.join(", ") || "—"}</td>
                <td className="px-4 py-3">{s.fees.length ? "Yes" : "—"}</td>
                <td className="px-4 py-3 whitespace-nowrap">{s.checked_at ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!visible.length && <p className="px-4 py-6 text-center text-sm text-gray-400">No schools found.</p>}
      </div>

      {editing && <SchoolForm school={editing === "new" ? null : editing} onClose={() => setEditing(null)} />}
    </>
  );
}

function SchoolForm({ school, onClose }: { school: School | null; onClose: () => void }) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [emirate, setEmirate] = useState<Emirate>(school?.emirate ?? "Dubai");

  async function submit(e: FormEvent<HTMLFormElement>) {
    // Not a form action: React would clear the fields after a failed save
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const result = await saveSchool(school?.id ?? null, new FormData(e.currentTarget));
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
        aria-label={school?.name ?? "New school"}
        onSubmit={submit}
        className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-2xl bg-white shadow-xl"
      >
        <h2 className="border-b border-gray-100 px-6 py-4 font-semibold text-gray-900">{school?.name ?? "New school"}</h2>
        <div className="grid gap-4 overflow-y-auto px-6 py-4 sm:grid-cols-2">
          <Field label="School name *">
            <input name="name" required maxLength={200} defaultValue={school?.name} className={FIELD} />
          </Field>
          <Field label="Emirate">
            <select
              name="emirate"
              value={emirate}
              onChange={(e) => setEmirate(e.target.value as Emirate)}
              className={FIELD}
            >
              {EMIRATES.map((e) => (
                <option key={e} value={e}>
                  {e}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Area or city">
            <input name="area" maxLength={100} defaultValue={school?.area ?? ""} className={FIELD} />
          </Field>
          <Field label={`${AUTHORITIES[emirate]} rating`}>
            <select name="rating" defaultValue={school?.rating ?? ""} className={FIELD}>
              <option value="">Unknown</option>
              {RATINGS.map((r) => (
                <option key={r} value={r}>
                  {RATING_LABELS[r]}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Rating year (example: 2023-24)">
            <input name="rating_year" maxLength={20} defaultValue={school?.rating_year ?? ""} className={FIELD} />
          </Field>
          <fieldset className="sm:col-span-2">
            <legend className="mb-1 text-xs text-gray-600">Curriculum</legend>
            <div className="flex flex-wrap gap-x-4 gap-y-2">
              {CURRICULA.map((c) => (
                <label key={c} className="flex items-center gap-1.5 text-sm text-gray-700">
                  <input type="checkbox" name="curricula" value={c} defaultChecked={school?.curricula.includes(c)} />
                  {c}
                </label>
              ))}
            </div>
          </fieldset>
          <Field label="Year groups (example: FS1 to Year 13)">
            <input name="grades" maxLength={100} defaultValue={school?.grades ?? ""} className={FIELD} />
          </Field>
          <Field label="Fees year (example: 2026-27)">
            <input name="fees_year" maxLength={20} defaultValue={school?.fees_year ?? ""} className={FIELD} />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Yearly fees, AED (one year group per line)">
              <textarea
                name="fees"
                rows={5}
                maxLength={5000}
                placeholder={"Year 5: 62000\nYear 6: 65000"}
                defaultValue={school?.fees.map((f) => `${f.grade}: ${f.aed}`).join("\n")}
                className={FIELD}
              />
            </Field>
          </div>
          <Field label="Website">
            <input name="website" type="url" maxLength={300} defaultValue={school?.website ?? ""} className={FIELD} />
          </Field>
          <Field label="Location: latitude, longitude (from Google Maps)">
            <input
              name="location"
              maxLength={60}
              placeholder="25.1124, 55.2004"
              defaultValue={
                school?.latitude != null && school.longitude != null ? `${school.latitude}, ${school.longitude}` : ""
              }
              className={FIELD}
            />
          </Field>
          <Field label="Turkish support (leave empty if unknown, write None if there is none)">
            <textarea
              name="turkish_support"
              rows={2}
              maxLength={500}
              placeholder="Turkish lessons twice a week"
              defaultValue={school?.turkish_support ?? ""}
              className={FIELD}
            />
          </Field>
          <Field label="Special needs support (leave empty if unknown, write None if there is none)">
            <textarea
              name="special_needs_support"
              rows={2}
              maxLength={500}
              placeholder="Inclusion team, in-class support"
              defaultValue={school?.special_needs_support ?? ""}
              className={FIELD}
            />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Edualist experience: a school we worked with, visited or placed a student at (Edua may share this with families, so don't write student or family names)">
              <textarea
                name="edualist_experience"
                rows={3}
                maxLength={1000}
                placeholder="We visited the school in 2025. We placed a student in Year 4."
                defaultValue={school?.edualist_experience ?? ""}
                className={FIELD}
              />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Field label="Notes (Edua may share these with families)">
              <textarea name="notes" rows={3} maxLength={1000} defaultValue={school?.notes ?? ""} className={FIELD} />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Field label="Source (only admins see this)">
              <input name="source" maxLength={300} defaultValue={school?.source ?? ""} className={FIELD} />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Field label="Approval">
              <select name="approval" defaultValue={school?.checked_at ? "keep" : "none"} className={FIELD}>
                {school?.checked_at && <option value="keep">Approved ({school.checked_at}), keep the date</option>}
                <option value="today">I checked this against the school&apos;s own sources today and approve it</option>
                <option value="none">Not approved</option>
              </select>
            </Field>
          </div>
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

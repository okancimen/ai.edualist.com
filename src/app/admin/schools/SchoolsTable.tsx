"use client";

import { FormEvent, useState } from "react";
import { AUTHORITIES, CURRICULA, EMIRATES, type Emirate, RATINGS, type School } from "@/lib/school-types";
import { Badge, CARD, Field, FIELD, FormPanel, HEAD_ROW, PRIMARY, ROW, TH, type Tone } from "../ui";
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

const RATING_TONES: Record<string, Tone> = {
  outstanding: "green",
  "very-good": "green",
  good: "blue",
  acceptable: "amber",
  weak: "red",
  "very-weak": "red",
};

/** What each column sorts by. Empty values (null) always go to the bottom. */
const COLUMNS: { label: string; value: (s: School) => string | number | null }[] = [
  { label: "School", value: (s) => s.name },
  { label: "Experience", value: (s) => (s.edualist_experience ? 0 : 1) },
  { label: "Emirate / Area", value: (s) => `${s.emirate} ${s.area ?? "\uffff"}` },
  { label: "Rating", value: (s) => (s.rating ? (RATINGS as readonly string[]).indexOf(s.rating) : null) },
  { label: "Curriculum", value: (s) => s.curricula.join(", ") || null },
  { label: "Fees", value: (s) => (s.fees.length ? 0 : 1) },
  { label: "Approved", value: (s) => s.checked_at },
];

const compare = (a: string | number, b: string | number) =>
  typeof a === "number" && typeof b === "number" ? a - b : String(a).localeCompare(String(b), "en", { numeric: true });

function sortSchools(schools: School[], column: number, descending: boolean): School[] {
  const { value } = COLUMNS[column];
  return [...schools].sort((a, b) => {
    const [x, y] = [value(a), value(b)];
    const order =
      x === null || y === null ? Number(x === null) - Number(y === null) : compare(x, y) * (descending ? -1 : 1);
    return order || compare(a.name, b.name);
  });
}

export function SchoolsTable({ schools }: { schools: School[] }) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [emirate, setEmirate] = useState("");
  const [rating, setRating] = useState("");
  const [experience, setExperience] = useState("");
  const [sort, setSort] = useState({ column: 0, descending: false });
  const [editing, setEditing] = useState<School | "new" | null>(null);

  const query = search.trim().toLocaleLowerCase("en");
  const matching = schools.filter(
    (s) =>
      `${s.name} ${s.area ?? ""}`.toLocaleLowerCase("en").includes(query) &&
      (!emirate || s.emirate === emirate) &&
      (!rating || (s.rating ?? "none") === rating) &&
      (!experience || (experience === "yes") === !!s.edualist_experience) &&
      (!status || (status === "checked") === !!s.checked_at)
  );
  const visible = sortSchools(matching, sort.column, sort.descending);
  const checked = schools.filter((s) => s.checked_at).length;

  return (
    <>
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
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
          aria-label="KHDA or ADEK rating"
          value={rating}
          onChange={(e) => setRating(e.target.value)}
          className={`${FIELD} sm:w-52`}
        >
          <option value="">All KHDA/ADEK ratings</option>
          {RATINGS.map((r) => (
            <option key={r} value={r}>
              {RATING_LABELS[r]}
            </option>
          ))}
          <option value="none">No rating</option>
        </select>
        <select
          aria-label="Edualist experience"
          value={experience}
          onChange={(e) => setExperience(e.target.value)}
          className={`${FIELD} sm:w-52`}
        >
          <option value="">All experience</option>
          <option value="yes">With Edualist experience</option>
          <option value="no">Without experience</option>
        </select>
        <select
          aria-label="Approval status"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className={`${FIELD} sm:w-44`}
        >
          <option value="">All approvals</option>
          <option value="checked">Approved</option>
          <option value="unchecked">Awaiting approval</option>
        </select>
        <p className="text-sm text-slate-500 sm:ml-auto">
          {visible.length} shown · {checked} / {schools.length} approved
        </p>
        <button
          onClick={() => setEditing("new")}
          className={PRIMARY}
        >
          Add school
        </button>
      </div>

      <div className={`${CARD} overflow-x-auto`}>
        <table className="w-full text-sm">
          <thead>
            <tr className={HEAD_ROW}>
              {COLUMNS.map(({ label }, i) => {
                const active = sort.column === i;
                return (
                  <th
                    key={label}
                    aria-sort={active ? (sort.descending ? "descending" : "ascending") : undefined}
                    className={TH}
                  >
                    <button
                      onClick={() => setSort({ column: i, descending: active && !sort.descending })}
                      className={`inline-flex items-center gap-1 whitespace-nowrap hover:text-brand ${active ? "text-slate-900" : ""}`}
                    >
                      {label}
                      <span aria-hidden className={active ? "" : "text-slate-300"}>
                        {active ? (sort.descending ? "↓" : "↑") : "↕"}
                      </span>
                    </button>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {visible.map((s) => (
              <tr key={s.id} className={ROW}>
                <td className="px-4 py-3">
                  <button
                    onClick={() => setEditing(s)}
                    className="text-left font-medium text-slate-900 hover:text-brand"
                  >
                    {s.name}
                  </button>
                </td>
                <td className="px-4 py-3">{s.edualist_experience ? <Badge tone="purple">Edualist</Badge> : "—"}</td>
                <td className="px-4 py-3">
                  {s.emirate}
                  {s.area && <span className="block text-xs text-slate-500">{s.area}</span>}
                </td>
                <td className="px-4 py-3">
                  {s.rating ? (
                    <Badge tone={RATING_TONES[s.rating] ?? "gray"}>
                      {AUTHORITIES[s.emirate]}: {RATING_LABELS[s.rating]}
                    </Badge>
                  ) : (
                    "—"
                  )}
                  {s.rating_year && <span className="ml-1.5 text-xs whitespace-nowrap text-slate-500">{s.rating_year}</span>}
                </td>
                <td className="px-4 py-3">{s.curricula.join(", ") || "—"}</td>
                <td className="px-4 py-3">{s.fees.length ? "Yes" : "—"}</td>
                <td className="px-4 py-3 whitespace-nowrap">{s.checked_at ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!visible.length && <p className="px-4 py-6 text-center text-sm text-slate-500">No schools found.</p>}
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
    <FormPanel title={school?.name ?? "New school"} saving={saving} error={error} onSubmit={submit} onClose={onClose}>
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
            <legend className="mb-1.5 text-sm font-medium text-slate-700">Curriculum</legend>
            <div className="flex flex-wrap gap-x-4 gap-y-2">
              {CURRICULA.map((c) => (
                <label key={c} className="flex items-center gap-1.5 text-sm text-slate-700">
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
                placeholder="We visited the school in 2025. We have placed students here."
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
          <fieldset className="grid gap-4 rounded-xl border border-slate-200 p-4 sm:col-span-2 sm:grid-cols-2">
            <legend className="px-1 text-sm font-semibold text-slate-900">Outside review</legend>
            <p className="text-xs text-slate-500 sm:col-span-2">
              Edua may share this with families, with its date but not its source. She uses it only when the source, link
              and date are filled in. Write it in your own words and don&apos;t include people&apos;s names.
            </p>
            <div className="sm:col-span-2">
              <Field label="Review summary (2-3 lines)">
                <textarea
                  name="review_summary"
                  rows={3}
                  maxLength={600}
                  defaultValue={school?.review_summary ?? ""}
                  className={FIELD}
                />
              </Field>
            </div>
            <div className="sm:col-span-2">
              <Field label="What parents say (1-2 lines)">
                <textarea
                  name="parent_views"
                  rows={2}
                  maxLength={400}
                  defaultValue={school?.parent_views ?? ""}
                  className={FIELD}
                />
              </Field>
            </div>
            <Field label={`Review rating (the reviewer's own, not ${AUTHORITIES[emirate]})`}>
              <input
                name="review_rating"
                maxLength={60}
                placeholder="4.2 out of 5"
                defaultValue={school?.review_rating ?? ""}
                className={FIELD}
              />
            </Field>
            <Field label="Review date">
              <input name="review_date" type="date" defaultValue={school?.review_date ?? ""} className={FIELD} />
            </Field>
            <Field label="Review source (who wrote it)">
              <input
                name="review_source"
                maxLength={100}
                defaultValue={school?.review_source ?? ""}
                className={FIELD}
              />
            </Field>
            <Field label="Review link">
              <input
                name="review_link"
                type="url"
                maxLength={500}
                placeholder="https://"
                defaultValue={school?.review_link ?? ""}
                className={FIELD}
              />
            </Field>
          </fieldset>
          <div className="sm:col-span-2">
            <Field label="Details source (only admins see this)">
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
    </FormPanel>
  );
}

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
  "not-inspected-yet": "Henüz denetlenmedi",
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
          aria-label="Okul ara"
          placeholder="Okul veya bölge ara"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className={`${FIELD} sm:max-w-xs`}
        />
        <select
          aria-label="Emirlik"
          value={emirate}
          onChange={(e) => setEmirate(e.target.value)}
          className={`${FIELD} sm:w-44`}
        >
          <option value="">Tüm emirlikler</option>
          {EMIRATES.map((e) => (
            <option key={e} value={e}>
              {e}
            </option>
          ))}
        </select>
        <select
          aria-label="Onay durumu"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className={`${FIELD} sm:w-44`}
        >
          <option value="">Tümü</option>
          <option value="checked">Onaylı</option>
          <option value="unchecked">Onay bekleyen</option>
        </select>
        <p className="text-sm text-gray-500 sm:ml-auto">
          {checked} / {schools.length} onaylı
        </p>
        <button
          onClick={() => setEditing("new")}
          className="rounded-xl bg-[#4241db] px-4 py-2 text-sm font-medium text-white hover:bg-[#3736b8]"
        >
          Okul ekle
        </button>
      </div>

      <div className="bg-white border border-gray-200 rounded-2xl overflow-x-auto shadow-sm">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-100 text-left text-xs text-gray-500 uppercase tracking-wide">
              <th className="px-4 py-3 font-medium">Okul</th>
              <th className="px-4 py-3 font-medium">Emirlik / Bölge</th>
              <th className="px-4 py-3 font-medium">Denetim notu</th>
              <th className="px-4 py-3 font-medium">Müfredat</th>
              <th className="px-4 py-3 font-medium">Ücret</th>
              <th className="px-4 py-3 font-medium">Onay</th>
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
                <td className="px-4 py-3">{s.fees.length ? "Var" : "—"}</td>
                <td className="px-4 py-3 whitespace-nowrap">{s.checked_at ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!visible.length && <p className="px-4 py-6 text-center text-sm text-gray-400">Okul bulunamadı.</p>}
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
      setError("Kaydedilemedi. Tekrar deneyin.");
    }
    setSaving(false);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <form
        role="dialog"
        aria-modal="true"
        aria-label={school?.name ?? "Yeni okul"}
        onSubmit={submit}
        className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-2xl bg-white shadow-xl"
      >
        <h2 className="border-b border-gray-100 px-6 py-4 font-semibold text-gray-900">{school?.name ?? "Yeni okul"}</h2>
        <div className="grid gap-4 overflow-y-auto px-6 py-4 sm:grid-cols-2">
          <Field label="Okul adı *">
            <input name="name" required maxLength={200} defaultValue={school?.name} className={FIELD} />
          </Field>
          <Field label="Emirlik">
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
          <Field label="Bölge veya şehir">
            <input name="area" maxLength={100} defaultValue={school?.area ?? ""} className={FIELD} />
          </Field>
          <Field label={`${AUTHORITIES[emirate]} notu`}>
            <select name="rating" defaultValue={school?.rating ?? ""} className={FIELD}>
              <option value="">Bilinmiyor</option>
              {RATINGS.map((r) => (
                <option key={r} value={r}>
                  {RATING_LABELS[r]}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Notun ait olduğu yıl (örnek: 2023-24)">
            <input name="rating_year" maxLength={20} defaultValue={school?.rating_year ?? ""} className={FIELD} />
          </Field>
          <fieldset className="sm:col-span-2">
            <legend className="mb-1 text-xs text-gray-600">Müfredat</legend>
            <div className="flex flex-wrap gap-x-4 gap-y-2">
              {CURRICULA.map((c) => (
                <label key={c} className="flex items-center gap-1.5 text-sm text-gray-700">
                  <input type="checkbox" name="curricula" value={c} defaultChecked={school?.curricula.includes(c)} />
                  {c}
                </label>
              ))}
            </div>
          </fieldset>
          <Field label="Sınıflar (örnek: FS1 to Year 13)">
            <input name="grades" maxLength={100} defaultValue={school?.grades ?? ""} className={FIELD} />
          </Field>
          <Field label="Ücretlerin yılı (örnek: 2026-27)">
            <input name="fees_year" maxLength={20} defaultValue={school?.fees_year ?? ""} className={FIELD} />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Yıllık ücretler, AED (her satıra bir sınıf)">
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
          <Field label="Web sitesi">
            <input name="website" type="url" maxLength={300} defaultValue={school?.website ?? ""} className={FIELD} />
          </Field>
          <Field label="Konum: enlem, boylam (Google Haritalar'dan)">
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
          <Field label="Türkçe desteği (bilinmiyorsa boş bırakın, yoksa None yazın)">
            <textarea
              name="turkish_support"
              rows={2}
              maxLength={500}
              placeholder="Turkish lessons twice a week"
              defaultValue={school?.turkish_support ?? ""}
              className={FIELD}
            />
          </Field>
          <Field label="Özel eğitim desteği (bilinmiyorsa boş bırakın, yoksa None yazın)">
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
            <Field label="Edualist deneyimi: çalıştığımız, incelediğimiz veya kabul aldığımız okul (Edua ailelerle paylaşabilir, öğrenci veya aile adı yazmayın)">
              <textarea
                name="edualist_experience"
                rows={3}
                maxLength={1000}
                placeholder="2025'te okulu ziyaret ettik. Year 4 için kabul aldık."
                defaultValue={school?.edualist_experience ?? ""}
                className={FIELD}
              />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Field label="Notlar (Edua ailelerle paylaşabilir)">
              <textarea name="notes" rows={3} maxLength={1000} defaultValue={school?.notes ?? ""} className={FIELD} />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Field label="Kaynak (yalnızca yönetim görür)">
              <input name="source" maxLength={300} defaultValue={school?.source ?? ""} className={FIELD} />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Field label="Onay">
              <select name="approval" defaultValue={school?.checked_at ? "keep" : "none"} className={FIELD}>
                {school?.checked_at && <option value="keep">Onaylı ({school.checked_at}), tarihi değiştirme</option>}
                <option value="today">Bugün okulun kaynaklarından kontrol ettim, onaylıyorum</option>
                <option value="none">Onaylı değil</option>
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
            {saving ? "Kaydediliyor..." : "Kaydet"}
          </button>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-xl px-4 py-2 text-sm text-gray-600 hover:bg-gray-100"
          >
            Vazgeç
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

"use client";

import { FormEvent, RefObject, useEffect, useRef, useState } from "react";
import { track } from "@/lib/analytics";
import type { ChatMessage } from "@/lib/chat-messages";
import { textDirection, type GreetingLanguage } from "@/lib/greeting";
import type { PublicPartner } from "@/lib/partners";
import { isContact, MAX_SUMMARY_CHARS } from "@/lib/summary";
import { UI_TEXT } from "@/lib/ui-text";

type Props = {
  language: GreetingLanguage;
  partner: PublicPartner;
  sessionId: RefObject<string>;
  messages: ChatMessage[];
  userName: string;
  userEmail: string;
  /** True while Edua is replying. */
  busy: boolean;
};

const FIELD =
  "w-full rounded-xl border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 outline-none focus:border-[#4241db] focus:ring-2 focus:ring-[#4241db]/20";
const PRIMARY =
  "rounded-xl bg-[#4241db] px-4 py-2 text-sm font-medium text-white hover:bg-[#3736b8] disabled:opacity-40 disabled:cursor-not-allowed";

async function post(path: string, body: unknown): Promise<{ summary?: string; error?: string }> {
  try {
    const res = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = (await res.json()) as { summary?: string; error?: string };
    return res.ok ? data : { error: data.error ?? "failed" };
  } catch {
    return { error: "failed" };
  }
}

export function ShareSummary({ language, partner, sessionId, messages, userName, userEmail, busy }: Props) {
  const text = UI_TEXT[language];
  const dir = textDirection(language);
  const receiver = partner.readerDemo ? "Edualist" : partner.name;
  const [step, setStep] = useState<"closed" | "review" | "sent">("closed");
  const [summary, setSummary] = useState("");
  const [contact, setContact] = useState(userEmail);
  const [consent, setConsent] = useState(false);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState("");

  const formRef = useRef<HTMLFormElement>(null);

  // The panel opens at the bottom of the chat, mostly below the visible area
  useEffect(() => {
    if (step === "review") formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [step]);

  function errorText(code = "") {
    return code === "empty" ? text.errorEmpty : code === "limit" ? text.errorLimit : text.errorOther;
  }

  async function draft() {
    setWorking(true);
    setError("");
    const result = await post("/api/partner/summary", { partner: partner.slug, messages });
    setWorking(false);
    if (!result.summary) return setError(errorText(result.error));
    setSummary(result.summary);
    setConsent(false);
    setStep("review");
  }

  async function share(e: FormEvent) {
    e.preventDefault();
    if (!isContact(contact.trim())) return setError(text.errorContact);
    setWorking(true);
    setError("");
    const result = await post("/api/partner/share", {
      partner: partner.slug,
      agent: partner.agentId,
      sessionId: sessionId.current,
      name: userName,
      contact,
      summary,
      consent,
    });
    setWorking(false);
    if (result.error) return setError(errorText(result.error));
    track("summary_shared");
    setStep("sent");
  }

  if (step === "sent") {
    return (
      <p role="status" dir={dir} className="rounded-2xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
        {text.sent(receiver)}
      </p>
    );
  }

  const errorMessage = error && (
    <p role="alert" className="text-sm text-red-600">
      {error}
    </p>
  );

  if (step === "closed") {
    return (
      <div dir={dir} className="flex flex-col items-start gap-2 ps-1">
        <button
          type="button"
          onClick={draft}
          disabled={busy || working}
          className="rounded-xl border border-[#4241db] bg-white px-4 py-2 text-sm font-medium text-[#4241db] hover:bg-[#4241db]/10 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {working ? text.preparing : partner.readerDemo ? text.shareWithEdualist : text.shareWithAgent}
        </button>
        <p className="text-xs text-gray-500">{text.reviewFirst}</p>
        {errorMessage}
      </div>
    );
  }

  return (
    <form ref={formRef} dir={dir} onSubmit={share} className="flex flex-col gap-3 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
      <h2 className="text-sm font-semibold text-gray-900">{text.reviewTitle(receiver)}</h2>
      <label className="flex flex-col gap-1 text-xs text-gray-600">
        {text.summary}
        <textarea
          required
          rows={8}
          maxLength={MAX_SUMMARY_CHARS}
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
          className={`${FIELD} leading-relaxed`}
        />
      </label>
      <label className="flex flex-col gap-1 text-xs text-gray-600">
        {text.contact}
        <input
          type="text"
          required
          maxLength={254}
          value={contact}
          onChange={(e) => setContact(e.target.value)}
          className={FIELD}
        />
      </label>
      <label className="flex items-start gap-2 text-sm text-gray-700">
        <input
          type="checkbox"
          required
          checked={consent}
          onChange={(e) => setConsent(e.target.checked)}
          className="mt-1"
        />
        <span>
          {partner.readerDemo ? text.agreeEdualist(userName) : text.agreeAgent(userName, partner.name)}
        </span>
      </label>
      {errorMessage}
      <div className="flex gap-2">
        <button type="submit" disabled={working || !consent} className={PRIMARY}>
          {working ? text.sending : text.send}
        </button>
        <button
          type="button"
          onClick={() => {
            setStep("closed");
            setError("");
          }}
          disabled={working}
          className="rounded-xl px-4 py-2 text-sm text-gray-600 hover:bg-gray-100"
        >
          {text.cancel}
        </button>
      </div>
    </form>
  );
}

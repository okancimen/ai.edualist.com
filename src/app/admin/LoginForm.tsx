"use client";

import { login } from "./actions";
import { FIELD, PRIMARY } from "./ui";

export function LoginForm({ error }: { error?: string }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 font-sans">
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-8 shadow-lg shadow-slate-900/5">
        <span className="flex size-10 items-center justify-center rounded-xl bg-brand font-bold text-white">E</span>
        <h1 className="mt-5 text-xl font-semibold tracking-tight text-slate-900">Edua Admin</h1>
        <p className="mt-1 mb-6 text-sm text-slate-500">Enter your password to continue.</p>
        <form action={login} className="flex flex-col gap-3">
          <input
            type="password"
            name="password"
            placeholder="Password"
            autoFocus
            required
            aria-label="Password"
            className={FIELD}
          />
          {error && (
            <p className="text-sm text-red-600">
              {error === "limit"
                ? "Login isn't available right now. Please try again in 15 minutes."
                : "Wrong password."}
            </p>
          )}
          <button
            type="submit"
            className={PRIMARY}
          >
            Log in
          </button>
        </form>
      </div>
    </div>
  );
}

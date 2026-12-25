import Link from "next/link";
import type { ReactNode } from "react";
import { logout } from "./actions";

const PAGES = [
  { href: "/admin", label: "Chats" },
  { href: "/admin/agencies", label: "Agencies" },
  { href: "/admin/schools", label: "Schools" },
] as const;

/** Top bar, page title and content area shared by the admin pages. */
export function AdminShell({
  page,
  description,
  children,
}: {
  page: (typeof PAGES)[number]["label"];
  description: string;
  children: ReactNode;
}) {
  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 px-4 sm:px-6">
          <Link href="/admin" className="flex items-center gap-2.5 py-3">
            <span className="flex size-8 items-center justify-center rounded-lg bg-brand text-sm font-bold text-white">E</span>
            <span className="font-semibold tracking-tight">Edua Admin</span>
          </Link>
          <nav aria-label="Admin" className="order-last flex w-full gap-1 sm:order-none sm:w-auto">
            {PAGES.map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                aria-current={label === page ? "page" : undefined}
                className={`border-b-2 px-3 py-3 text-sm font-medium transition-colors sm:py-4.5 ${
                  label === page
                    ? "border-brand text-brand"
                    : "border-transparent text-slate-500 hover:text-slate-900"
                }`}
              >
                {label}
              </Link>
            ))}
          </nav>
          <form action={logout} className="ml-auto">
            <button
              type="submit"
              className="rounded-lg px-3 py-1.5 text-sm font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
            >
              Log out
            </button>
          </form>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        <h1 className="text-2xl font-semibold tracking-tight">{page}</h1>
        <p className="mt-1 mb-8 text-sm text-slate-500">{description}</p>
        {children}
      </main>
    </div>
  );
}

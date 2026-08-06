"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

const LINKS = [
  { href: "/", label: "Dashboard" },
  { href: "/pipeline", label: "Pipeline" },
  { href: "/loans", label: "Loans" },
  { href: "/clients", label: "Clients" },
  { href: "/tasks", label: "Tasks" },
  { href: "/partners", label: "Partners" },
];

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

export function Nav({ user }: { user: { name: string; email: string } | null }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  // The login screen stands alone — no app chrome around it.
  if (!user) return null;

  return (
    <header className="no-print sticky top-0 z-30 border-b border-base-700/80 bg-base-900/90 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent-500 text-sm font-bold text-white">
            M
          </span>
          <span className="text-sm font-semibold tracking-tight text-base-50">
            Mortgage CRM
          </span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                isActive(pathname, link.href)
                  ? "bg-accent-500/15 text-accent-300"
                  : "text-base-300 hover:bg-base-800 hover:text-base-50"
              }`}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          <Link href="/loans/new" className="btn-primary">
            New Loan
          </Link>
          <Link
            href="/account"
            title={user.email}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-base-800 text-xs font-semibold text-base-300 transition hover:bg-base-800"
          >
            {user.name
              .split(" ")
              .map((part) => part.charAt(0))
              .slice(0, 2)
              .join("")
              .toUpperCase()}
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          className="btn-secondary md:hidden"
          aria-expanded={open}
          aria-label="Toggle navigation"
        >
          Menu
        </button>
      </div>

      {open ? (
        <nav className="border-t border-base-700/80 bg-base-850 px-4 py-2 md:hidden">
          {LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setOpen(false)}
              className={`block rounded-lg px-3 py-2 text-sm font-medium ${
                isActive(pathname, link.href)
                  ? "bg-accent-500/15 text-accent-300"
                  : "text-base-300 hover:bg-base-800"
              }`}
            >
              {link.label}
            </Link>
          ))}
          <Link
            href="/account"
            onClick={() => setOpen(false)}
            className="block rounded-lg px-3 py-2 text-sm font-medium text-base-300 hover:bg-base-800"
          >
            Account — {user.name}
          </Link>
          <Link
            href="/loans/new"
            onClick={() => setOpen(false)}
            className="mt-2 block rounded-lg bg-accent-500 px-3 py-2 text-center text-sm font-medium text-white"
          >
            New Loan
          </Link>
        </nav>
      ) : null}
    </header>
  );
}

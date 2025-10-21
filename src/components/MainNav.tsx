"use client";

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import React from 'react';

const links = [
  { href: '/main', label: 'Home' },
  { href: '/checking', label: 'Checking' },
];

export default function MainNav() {
  const pathname = usePathname();
  const [open, setOpen] = React.useState(false);

  React.useEffect(() => {
    setOpen(false);
  }, [pathname]);

  return (
    <div className="w-full">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          className="inline-flex items-center justify-center rounded-md border border-slate-300 px-2 py-1 text-slate-700 hover:bg-slate-100 dark:border-zinc-700 dark:text-slate-100 dark:hover:bg-zinc-800 md:hidden"
          aria-label="Toggle menu"
          onClick={() => setOpen((v) => !v)}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" className="stroke-current"><path d="M3 6h18M3 12h18M3 18h18" strokeWidth="2" strokeLinecap="round"/></svg>
        </button>
        <nav className="hidden md:flex items-center gap-2">
          {links.map((l) => {
            const active = pathname === l.href;
            return (
              <Link
                key={l.href}
                href={l.href}
                className={
                  `inline-flex items-center rounded-md px-3 py-2 text-sm font-medium transition-colors ` +
                  (active
                    ? `bg-slate-900 text-white shadow dark:bg-slate-100 dark:text-slate-900`
                    : `text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-zinc-800`)
                }
              >
                {l.label}
              </Link>
            );
          })}
        </nav>
      </div>
      {open ? (
        <div className="mt-2 flex flex-col gap-2 md:hidden">
          {links.map((l) => {
            const active = pathname === l.href;
            return (
              <Link
                key={l.href}
                href={l.href}
                className={
                  `rounded-md px-3 py-2 text-sm font-medium transition-colors border ` +
                  (active
                    ? `bg-slate-900 text-white border-slate-900 dark:bg-slate-100 dark:text-slate-900 dark:border-slate-100`
                    : `text-slate-700 border-slate-200 hover:bg-slate-100 dark:text-slate-200 dark:border-zinc-800 dark:hover:bg-zinc-800`)
                }
              >
                {l.label}
              </Link>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}



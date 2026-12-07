"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

// One nav, rendered once. Text-only labels (no emoji — glyphs render inconsistently across
// devices/fonts) with each page's accent (see app/globals.css's --color-page-* tokens) marking
// the active link. Positioned as a fixed bottom bar on mobile and a sticky top bar on desktop
// via responsive classes on the same markup, rather than two separate nav components.
//
// On phones all seven tabs share the width equally (a 7-column grid with a viewport-scaled
// font) instead of scrolling sideways — a scrolling bar hid the last tabs off-screen in
// portrait, so some pages were only reachable by rotating the phone.
export const NAV_ITEMS = [
  { href: "/", label: "Standings", accent: "text-page-standings", accentBorder: "border-page-standings" },
  { href: "/results", label: "Results", accent: "text-page-results", accentBorder: "border-page-results" },
  { href: "/rules", label: "Rules", accent: "text-page-rules", accentBorder: "border-page-rules" },
  { href: "/draft", label: "Draft", accent: "text-page-draft", accentBorder: "border-page-draft" },
  { href: "/best-xi", label: "Best XI", accent: "text-page-bestxi", accentBorder: "border-page-bestxi" },
  { href: "/transfers", label: "Transfers", accent: "text-page-transfers", accentBorder: "border-page-transfers" },
  { href: "/records", label: "Records", accent: "text-page-records", accentBorder: "border-page-records" },
];

export default function Nav() {
  const pathname = usePathname();
  if (NAV_ITEMS.length < 2) return null;

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 border-t border-surface-border bg-surface-page/95 backdrop-blur supports-[backdrop-filter]:bg-surface-page/80 pb-[env(safe-area-inset-bottom)] sm:sticky sm:top-0 sm:bottom-auto sm:border-t-0 sm:border-b sm:pb-0">
      <ul className="grid grid-cols-7 items-stretch sm:mx-auto sm:flex sm:max-w-4xl sm:justify-center sm:px-6">
        {NAV_ITEMS.map((item) => {
          const active = pathname === item.href;
          return (
            <li key={item.href} className="min-w-0 sm:shrink-0">
              <Link
                href={item.href}
                className={`flex h-full items-center justify-center whitespace-nowrap border-t-2 px-0.5 py-3.5 text-center text-[clamp(9.5px,2.7vw,12px)] font-medium tracking-tight transition-colors sm:border-t-0 sm:border-b-2 sm:px-4 sm:py-4 sm:text-sm sm:tracking-normal ${
                  active
                    ? `${item.accent} ${item.accentBorder}`
                    : "border-transparent text-fg-secondary hover:text-fg-primary"
                }`}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

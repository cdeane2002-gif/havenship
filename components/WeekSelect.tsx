"use client";

import { useRouter } from "next/navigation";

export interface WeekOption {
  value: string;
  label: string;
  href: string;
}

// Gameweek picker as a dropdown. A season is 38+ weeks, so a row of pills either wraps into
// several rows (pushing the real content off a phone screen) or scrolls sideways; a select is
// compact at any length and uses the phone's native picker. Each option carries its own href so
// the same component serves Standings, Results and Best XI, which build different URLs.
export function WeekSelect({
  options,
  selected,
  accentClass,
  label = "Gameweek",
  className = "mb-6",
}: {
  options: WeekOption[];
  selected: string;
  accentClass: string;
  label?: string;
  className?: string;
}) {
  const router = useRouter();

  return (
    <label className={`flex items-center gap-3 ${className}`}>
      <span className="shrink-0 text-xs font-medium uppercase tracking-wide text-fg-muted">
        {label}
      </span>
      <select
        value={selected}
        onChange={(e) => {
          const option = options.find((o) => o.value === e.target.value);
          if (option) router.push(option.href);
        }}
        className={`min-w-0 flex-1 rounded border border-surface-border bg-surface-row px-3 py-2.5 text-sm font-medium sm:max-w-[14rem] ${accentClass}`}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

"use client";

import Image from "next/image";
import Link from "next/link";
import { useClaimedTeam } from "./ClaimedTeamProvider";
import { formDotColorClass, rankColorClass } from "@/lib/theme";

export function StandingsRow({
  rosterId,
  rank,
  name,
  avatarUrl,
  wins,
  losses,
  ties,
  pointsFor,
  pointsAgainst,
  form,
}: {
  rosterId: number;
  rank: number;
  name: string;
  avatarUrl: string | null;
  wins: number;
  losses: number;
  ties: number;
  pointsFor: number;
  pointsAgainst: number;
  form: ("W" | "L" | "T")[];
}) {
  const { claimedRosterId, claim, unclaim } = useClaimedTeam();
  const isMine = claimedRosterId === rosterId;
  const gamesPlayed = wins + losses + ties;
  const diff = pointsFor - pointsAgainst;
  const avg = gamesPlayed > 0 ? pointsFor / gamesPlayed : 0;

  return (
    <tr
      className={`border-b border-surface-border/60 last:border-0 hover:bg-surface-row/60 ${
        isMine ? "bg-accent/10" : "even:bg-surface-row/40"
      }`}
    >
      <td className={`px-1.5 py-3 font-mono font-semibold sm:px-3 ${rankColorClass(rank)}`}>{rank}</td>
      <td className="w-full max-w-0 px-1 py-2.5 sm:w-auto sm:max-w-none sm:px-3 sm:py-3">
        <div className="flex items-center gap-1 sm:gap-2">
          <button
            type="button"
            onClick={() => (isMine ? unclaim() : claim(rosterId))}
            aria-label={isMine ? "This is your team — tap to unclaim" : "Claim this team as yours"}
            className={`shrink-0 p-1 text-base leading-none sm:p-0 ${
              isMine ? "text-accent" : "text-fg-muted hover:text-fg-secondary"
            }`}
          >
            {isMine ? "★" : "☆"}
          </button>
          {avatarUrl ? (
            <Image
              src={avatarUrl}
              alt=""
              width={28}
              height={28}
              className="h-7 w-7 shrink-0 rounded-full border border-surface-border bg-surface-row"
              unoptimized
            />
          ) : (
            <div className="h-7 w-7 shrink-0 rounded-full border border-surface-border bg-surface-row" />
          )}
          <div className="min-w-0">
            <Link
              href={`/teams/${rosterId}`}
              className="block truncate font-medium text-fg-primary hover:underline"
            >
              {name}
            </Link>
            {/* On phones the table drops PA/Diff/Avg/Form columns to fit; Diff and Form move
                under the team name so the key signals stay visible without side-scrolling. */}
            <div className="mt-0.5 flex items-center gap-2 text-[11px] sm:hidden">
              <span
                className={`font-mono tabular-nums ${
                  diff > 0 ? "text-win" : diff < 0 ? "text-loss" : "text-fg-secondary"
                }`}
              >
                {diff > 0 ? "+" : ""}
                {diff.toFixed(2)}
              </span>
              <span className="flex items-center gap-0.5">
                {form.map((r, i) => (
                  <span
                    key={i}
                    className={`h-1.5 w-1.5 shrink-0 rounded-full ${formDotColorClass(r)}`}
                  />
                ))}
              </span>
            </div>
          </div>
        </div>
      </td>
      <td className="px-1.5 py-3 text-center font-mono text-[13px] tabular-nums text-fg-secondary sm:px-3 sm:text-sm">
        {wins}-{losses}-{ties}
      </td>
      <td className="px-1.5 py-3 text-right font-mono text-[13px] tabular-nums font-semibold text-fg-primary sm:px-3 sm:text-sm">
        {pointsFor.toFixed(2)}
      </td>
      <td className="hidden px-3 py-3 text-right font-mono tabular-nums text-fg-secondary sm:table-cell">
        {pointsAgainst.toFixed(2)}
      </td>
      <td
        className={`hidden px-3 py-3 text-right font-mono tabular-nums font-semibold sm:table-cell ${
          diff > 0 ? "text-win" : diff < 0 ? "text-loss" : "text-fg-secondary"
        }`}
      >
        {diff > 0 ? "+" : ""}
        {diff.toFixed(2)}
      </td>
      <td className="hidden px-3 py-3 text-right font-mono tabular-nums text-fg-secondary sm:table-cell">
        {avg.toFixed(2)}
      </td>
      <td className="hidden px-3 py-3 sm:table-cell">
        {form.length > 0 ? (
          <div className="flex items-center justify-end gap-1">
            {form.map((r, i) => (
              <span
                key={i}
                title={r === "W" ? "Win" : r === "L" ? "Loss" : "Draw"}
                className={`h-2.5 w-2.5 shrink-0 rounded-full ${formDotColorClass(r)}`}
              />
            ))}
          </div>
        ) : (
          <p className="text-right text-fg-muted">—</p>
        )}
      </td>
    </tr>
  );
}

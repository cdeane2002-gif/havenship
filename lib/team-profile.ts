// Cross-season match history for a single roster, built the same way lib/player-profile.ts
// builds a player's score history: scan every committed gameweek file and pull out the rows
// that mention this roster_id. roster_id (not manager_name) is the stable join key — team
// names can change season to season, roster_id doesn't within this league's history.

import { getAllSeasons, getAllGameweekData } from "./gameweek";
import { getAdjustedTeamWeekKeys } from "./time-machine";
import type { GameweekTeam } from "./gameweek-schemas";

// The Showcase cards (Hero, Nearly, Best/Worst Week) skip any team-week where a Time Machine
// swap (and any bundled house-rule bonus, e.g. the +100 goal + red card) was applied — those
// totals are artificially adjusted, so they don't count as a genuine highlight.
function adjustedKey(season: string, week: number, rosterId: number): string {
  return `${season}-${week}-${rosterId}`;
}

export interface TeamMatchResult {
  season: string;
  week: number;
  points: number;
  opponentRosterId: number | null;
  opponentName: string | null;
  opponentPoints: number | null;
  result: "W" | "L" | "T" | null;
  isBye: boolean;
}

function resultFor(points: number, opponentPoints: number | null): "W" | "L" | "T" | null {
  if (opponentPoints === null) return null;
  if (points > opponentPoints) return "W";
  if (points < opponentPoints) return "L";
  return "T";
}

/** Every captured match (across all seasons) involving this roster_id, oldest first. */
export function getTeamMatchHistory(rosterId: number): TeamMatchResult[] {
  const results: TeamMatchResult[] = [];

  for (const season of getAllSeasons()) {
    for (const gw of getAllGameweekData(season)) {
      for (const matchup of gw.matchups) {
        const team = matchup.teams.find((t) => t.roster_id === rosterId);
        if (!team) continue;

        const opponent = matchup.teams.find((t) => t.roster_id !== rosterId) as
          | GameweekTeam
          | undefined;

        results.push({
          season,
          week: gw.week,
          points: team.points,
          opponentRosterId: opponent?.roster_id ?? null,
          opponentName: opponent?.manager_name ?? null,
          opponentPoints: opponent?.points ?? null,
          result: resultFor(team.points, opponent?.points ?? null),
          isBye: !opponent,
        });
      }
    }
  }

  results.sort((a, b) => (a.season === b.season ? a.week - b.week : a.season.localeCompare(b.season)));
  return results;
}

export interface OpponentRecord {
  opponentRosterId: number;
  opponentName: string;
  wins: number;
  losses: number;
  ties: number;
}

/** This roster's head-to-head record against every opponent it's ever played, derived from
 * getTeamMatchHistory. Byes are excluded — there's no opponent to attribute a result to. */
function getOpponentRecords(rosterId: number): OpponentRecord[] {
  const byOpponent = new Map<number, OpponentRecord>();
  for (const match of getTeamMatchHistory(rosterId)) {
    if (match.isBye || match.opponentRosterId === null || match.opponentName === null) continue;
    const existing = byOpponent.get(match.opponentRosterId) ?? {
      opponentRosterId: match.opponentRosterId,
      opponentName: match.opponentName,
      wins: 0,
      losses: 0,
      ties: 0,
    };
    if (match.result === "W") existing.wins++;
    else if (match.result === "L") existing.losses++;
    else if (match.result === "T") existing.ties++;
    existing.opponentName = match.opponentName; // keep the most recent name on file
    byOpponent.set(match.opponentRosterId, existing);
  }
  return Array.from(byOpponent.values());
}

/** The opponent this roster has beaten the most — null until it has at least one win against
 * anyone. Ties broken alphabetically for a stable, arbitrary-feeling-free order. */
export function getFavouriteOpponent(rosterId: number): OpponentRecord | null {
  const best = [...getOpponentRecords(rosterId)]
    .filter((o) => o.wins > 0)
    .sort((a, b) => b.wins - a.wins || a.opponentName.localeCompare(b.opponentName))[0];
  return best ?? null;
}

/** The opponent this roster has lost to the most — null until it has at least one loss. */
export function getLeastFavouriteOpponent(rosterId: number): OpponentRecord | null {
  const worst = [...getOpponentRecords(rosterId)]
    .filter((o) => o.losses > 0)
    .sort((a, b) => b.losses - a.losses || a.opponentName.localeCompare(b.opponentName))[0];
  return worst ?? null;
}

export interface ArchenemyEntry {
  playerId: string;
  playerName: string;
  points: number;
}

/** The single opposing player who has scored the most cumulative points against this roster,
 * across every match it's ever played — not per-opponent, just whoever's hurt them the most
 * in total. null if this roster has no captured matches yet. Skips weeks where the OPPONENT's
 * lineup was adjusted (Time Machine swap / house-rule bonus) — a substituted-in player's
 * points, or a +100 bonus, didn't genuinely score against this roster. (The match's win/loss
 * still counts in the head-to-head opponent records, since the swap really can decide it.) */
export function getArchenemy(rosterId: number): ArchenemyEntry | null {
  const adjusted = getAdjustedTeamWeekKeys();
  const pointsByPlayer = new Map<string, { name: string; points: number }>();

  for (const season of getAllSeasons()) {
    for (const gw of getAllGameweekData(season)) {
      for (const matchup of gw.matchups) {
        const mine = matchup.teams.find((t) => t.roster_id === rosterId);
        if (!mine) continue;
        const opponent = matchup.teams.find((t) => t.roster_id !== rosterId);
        if (!opponent) continue;
        if (adjusted.has(adjustedKey(season, gw.week, opponent.roster_id))) continue;

        for (const starter of opponent.starters) {
          const existing = pointsByPlayer.get(starter.player_id);
          if (existing) existing.points += starter.points;
          else pointsByPlayer.set(starter.player_id, { name: starter.name, points: starter.points });
        }
      }
    }
  }

  let best: ArchenemyEntry | null = null;
  for (const [playerId, v] of pointsByPlayer.entries()) {
    if (!best || v.points > best.points) best = { playerId, playerName: v.name, points: v.points };
  }
  return best;
}

export interface HeroEntry {
  season: string;
  week: number;
  playerId: string;
  playerName: string;
  points: number;
}

/** The single highest individual gameweek score by any of this roster's OWN starters, ever —
 * not the team total, one player's line in one week. null with no captured matches yet. */
export function getHero(rosterId: number): HeroEntry | null {
  const adjusted = getAdjustedTeamWeekKeys();
  let best: HeroEntry | null = null;

  for (const season of getAllSeasons()) {
    for (const gw of getAllGameweekData(season)) {
      if (adjusted.has(adjustedKey(season, gw.week, rosterId))) continue;
      for (const matchup of gw.matchups) {
        const mine = matchup.teams.find((t) => t.roster_id === rosterId);
        if (!mine) continue;

        for (const starter of mine.starters) {
          if (!best || starter.points > best.points) {
            best = {
              season,
              week: gw.week,
              playerId: starter.player_id,
              playerName: starter.name,
              points: starter.points,
            };
          }
        }
      }
    }
  }

  return best;
}

export interface NearlyEntry {
  season: string;
  week: number;
  opponentRosterId: number;
  opponentName: string;
  points: number;
  opponentPoints: number;
  margin: number;
}

/** This roster's narrowest win — the smallest winning margin among every match it's actually
 * won. null until it has at least one win (a near-loss doesn't count; this is about scraping
 * a win, not almost getting one). Skips matches where either side's total was adjusted, since
 * an inflated total on either side distorts the margin. */
export function getClosestWin(rosterId: number): NearlyEntry | null {
  const adjusted = getAdjustedTeamWeekKeys();
  const wins = getTeamMatchHistory(rosterId).filter(
    (m): m is TeamMatchResult & { opponentRosterId: number; opponentName: string; opponentPoints: number } =>
      m.result === "W" &&
      !m.isBye &&
      m.opponentRosterId !== null &&
      m.opponentPoints !== null &&
      !adjusted.has(adjustedKey(m.season, m.week, rosterId)) &&
      !adjusted.has(adjustedKey(m.season, m.week, m.opponentRosterId))
  );
  if (wins.length === 0) return null;

  const closest = [...wins].sort(
    (a, b) => a.points - a.opponentPoints - (b.points - b.opponentPoints)
  )[0];

  return {
    season: closest.season,
    week: closest.week,
    opponentRosterId: closest.opponentRosterId,
    opponentName: closest.opponentName,
    points: closest.points,
    opponentPoints: closest.opponentPoints,
    margin: closest.points - closest.opponentPoints,
  };
}

export interface WeekEntry {
  season: string;
  week: number;
  points: number;
  opponentName: string | null;
  isBye: boolean;
}

function toWeekEntry(match: TeamMatchResult): WeekEntry {
  return {
    season: match.season,
    week: match.week,
    points: match.points,
    opponentName: match.opponentName,
    isBye: match.isBye,
  };
}

/** This roster's highest team total in a single captured gameweek, ever (adjusted weeks
 * excluded). null with no qualifying weeks yet. */
export function getBestWeek(rosterId: number): WeekEntry | null {
  const adjusted = getAdjustedTeamWeekKeys();
  const genuine = getTeamMatchHistory(rosterId).filter(
    (m) => !adjusted.has(adjustedKey(m.season, m.week, rosterId))
  );
  if (genuine.length === 0) return null;
  return toWeekEntry([...genuine].sort((a, b) => b.points - a.points)[0]);
}

/** This roster's lowest team total in a single captured gameweek, ever. Excludes an exact
 * 0.00 — in practice a real played gameweek is never a literal zero (some starter always
 * accrues a fractional stat), so a 0.00 here means the gameweek hasn't actually been played
 * yet rather than a genuinely disastrous week (e.g. a future week captured/fetched before its
 * fixtures kick off). null with no qualifying weeks yet. */
export function getWorstWeek(rosterId: number): WeekEntry | null {
  const adjusted = getAdjustedTeamWeekKeys();
  const played = getTeamMatchHistory(rosterId).filter(
    (m) => m.points > 0 && !adjusted.has(adjustedKey(m.season, m.week, rosterId))
  );
  if (played.length === 0) return null;
  return toWeekEntry([...played].sort((a, b) => a.points - b.points)[0]);
}

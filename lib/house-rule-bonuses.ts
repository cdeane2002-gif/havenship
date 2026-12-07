// Player-weeks whose captured score includes a house-rule bonus (e.g. the +100 for scoring and
// receiving a red card in the same match). Sleeper has no concept of these, so — like the Time
// Machine chips — they're a small hand-maintained record (data/house-rule-bonuses.json),
// updated whenever one is applied to the captured data. Such scores are artificially
// inflated, so features that rank raw player scores (Best XI) leave them out.

import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

export interface HouseRuleBonus {
  season: string;
  week: number;
  playerId: string;
  playerName: string;
  rule: string;
}

function readBonuses(): HouseRuleBonus[] {
  const path = join(process.cwd(), "data", "house-rule-bonuses.json");
  if (!existsSync(path)) return [];
  try {
    return JSON.parse(readFileSync(path, "utf-8"));
  } catch {
    return [];
  }
}

/** Bonus-inflated players for one gameweek. */
export function getBonusPlayersForWeek(season: string, week: number): HouseRuleBonus[] {
  return readBonuses().filter((b) => b.season === season && b.week === week);
}

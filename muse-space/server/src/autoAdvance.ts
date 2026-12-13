// Reality one day = pond one day. The core loop behind the daily
// autoAdvanceDay action, factored out so it can be verified against
// isolated engine instances with simulated dates (the formal pond is
// never used for tests).
//
// Rules (Yunzhi + Moyu, 2026-12-13):
//   - Each owed Shanghai date advances the pond exactly one day via
//     `observe`. Weather and disasters do not pause it.
//   - A pending_choice pauses everything: no command is run at all, so
//     the pond waits for Yunzhi's decision and any queued human-help
//     notification stays queued for her next command. The owed dates
//     are not consumed; after she decides, the next scheduled run
//     catches up day by day.
//   - Missed days catch up one by one, at most MAX_CATCH_UP_DAYS per
//     run; the remainder stays owed for the next run.
//   - Every auto-advanced day produces an away-log entry carrying the
//     full (scrubbed) observe text. That text is where the engine
//     surfaces "你的人类帮你…" notifications — they appear in the next
//     command's output exactly once — so storing the whole text is
//     what keeps a human-help notification from being consumed by the
//     automatic observe and lost.

import { scrubText } from "./guards";

export const MAX_CATCH_UP_DAYS = 30;

export type AwayEntryDraft = {
  realDate: string;
  pondDay: number;
  kind: "advance" | "paused";
  text: string;
};

/** The slice of the pond engine the auto-advance loop touches. */
export interface AutoPond {
  state(): {
    day: number;
    pending_choice: { description?: unknown } | null;
    [key: string]: unknown;
  };
  command(command: string): string;
}

// --- Shanghai calendar dates as YYYY-MM-DD strings, arithmetic in UTC ---
function parseDateOnly(date: string): number {
  const [y = 1970, m = 1, d = 1] = date.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
}

function formatDateOnly(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

export function addDays(date: string, days: number): string {
  return formatDateOnly(parseDateOnly(date) + days * 86_400_000);
}

/** Whole days from `from` to `to` (negative when `to` is earlier). */
export function diffDays(from: string, to: string): number {
  return Math.round((parseDateOnly(to) - parseDateOnly(from)) / 86_400_000);
}

/** Dates owed an auto-advance: lastDate+1 … today, capped per run. */
export function owedDates(
  lastDate: string,
  today: string,
  cap: number = MAX_CATCH_UP_DAYS,
): string[] {
  const owed = diffDays(lastDate, today);
  if (owed <= 0) return [];
  const count = Math.min(owed, cap);
  return Array.from({ length: count }, (_, i) => addDays(lastDate, i + 1));
}

export type AutoAdvanceResult = {
  entries: AwayEntryDraft[];
  /** lastAutoAdvanceDate after this run (unchanged while paused). */
  newLastDate: string;
  advancedDays: number;
  /** True when a pending decision stopped (or prevented) advancing. */
  paused: boolean;
  pendingChoice: boolean;
  pondDay: number;
  /** Owed days still remaining after this run (cap or pause). */
  remainingOwedDays: number;
};

export function runAutoAdvance(
  pond: AutoPond,
  lastDate: string,
  today: string,
  options: { pauseRecordedForToday?: boolean } = {},
): AutoAdvanceResult {
  const dates = owedDates(lastDate, today);
  const entries: AwayEntryDraft[] = [];
  let newLastDate = lastDate;
  let advancedDays = 0;
  let paused = false;

  for (const realDate of dates) {
    const before = pond.state();
    if (before.pending_choice) {
      paused = true;
      if (!options.pauseRecordedForToday) {
        const description =
          typeof before.pending_choice.description === "string"
            ? before.pending_choice.description
            : "";
        entries.push({
          realDate: today,
          pondDay: before.day,
          kind: "paused",
          text: scrubText(
            `池塘停在第 ${before.day} 天，等小芷决策。${description}`,
          ),
        });
      }
      break;
    }
    const text = scrubText(pond.command("observe"));
    const after = pond.state();
    if (after.day === before.day) {
      // Defensive: the engine declined to advance (e.g. a decision
      // appeared). Treat it as a pause and keep the date owed.
      paused = true;
      if (!options.pauseRecordedForToday) {
        entries.push({
          realDate: today,
          pondDay: after.day,
          kind: "paused",
          text: scrubText(`池塘停在第 ${after.day} 天，等小芷决策。${text}`),
        });
      }
      break;
    }
    entries.push({
      realDate,
      pondDay: after.day,
      kind: "advance",
      text,
    });
    newLastDate = realDate;
    advancedDays += 1;
  }

  const finalState = pond.state();
  return {
    entries,
    newLastDate,
    advancedDays,
    paused,
    pendingChoice: finalState.pending_choice != null,
    pondDay: finalState.day,
    remainingOwedDays: Math.max(0, diffDays(newLastDate, today)),
  };
}

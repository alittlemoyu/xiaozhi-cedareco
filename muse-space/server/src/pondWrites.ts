// Write plans for each pond action, committed through ./writeCore.
// A plan is computed from a freshly read row and is pure until the
// batch lands: engine work happens on an in-memory restore, so a
// plan discarded by a version conflict has no side effects, and the
// retry re-plans against the newest save. Factored out of actions.ts
// so isolated verification can drive the exact production plans
// against throwaway databases with deterministic interleavings.

import { and, eq, isNull, lte, sql } from "drizzle-orm";
import { createPond, type Pond } from "./pond";
import { diffDays, runAutoAdvance, type AwayEntryDraft } from "./autoAdvance";
import {
mapHumanPayload,
scrubDeep,
scrubText,
type HumanAction,
} from "./guards";
import {
wrapStored,
POND_ID,
type AbortPlan,
type CommitResult,
type PondDb,
type PondRow,
type WritePlan,
} from "./writeCore";
import * as schema from "./schema";

export function restore(row: PondRow): Pond {
  return createPond(JSON.parse(row.saveText), row.createdDate);
}

export function commandPlan(
  command: string,
): (row: PondRow) => WritePlan<{ text: string; pond: Pond }> {
  return (row) => {
    const pond = restore(row);
    const text = scrubText(pond.command(command));
    return {
      stored: { text },
      data: { text, pond },
      pondSet: { saveText: JSON.stringify(pond.save()) },
    };
  };
}

export function humanHelpPlan(
  action: HumanAction,
  amount: number | undefined,
): (
  row: PondRow,
) => WritePlan<{ result: Record<string, unknown>; pond: Pond }> {
  return (row) => {
    const pond = restore(row);
    const clean = scrubDeep(
      pond.humanAction(action, mapHumanPayload(action, amount)),
    ) as Record<string, unknown>;
    return {
      stored: { result: clean },
      data: { result: clean, pond },
      pondSet: { saveText: JSON.stringify(pond.save()) },
    };
  };
}

export function setPondNamePlan(
  name: string,
): (row: PondRow) => WritePlan<{ pond: Pond }> {
  // Renaming is a pond write like any other: version-guarded and
  // version-bumping (in writeCore), so it can neither clobber a
  // concurrent save nor be silently overwritten by one.
  return (row) => ({
    stored: { pondName: name },
    data: { pond: restore(row) },
    pondSet: { pondName: name },
  });
}

export interface AutoAdvanceData {
  advancedDays: number;
  paused: boolean;
  pendingChoice: boolean;
  pondDay: number;
  lastAutoAdvanceDate: string;
  remainingOwedDays: number;
  entries: AwayEntryDraft[];
  pond: Pond;
  pondName: string;
}

export function autoAdvancePlan(
  db: PondDb,
  today: string,
): (
  row: PondRow,
) => Promise<WritePlan<AutoAdvanceData> | AbortPlan<AutoAdvanceData>> {
  return async (row) => {
    const lastDate = row.lastAutoAdvanceDate ?? row.createdDate;
    const pond = restore(row);
    if (diffDays(lastDate, today) <= 0) {
      // Already advanced through today (or clock skew): no-op,
      // re-checked on every retry so a concurrent instance that
      // already advanced today is not advanced twice.
      const state = pond.state() as {
        day: number;
        pending_choice: unknown;
      };
      return {
        abort: true as const,
        data: {
          advancedDays: 0,
          paused: false,
          pendingChoice: state.pending_choice != null,
          pondDay: state.day,
          lastAutoAdvanceDate: lastDate,
          remainingOwedDays: 0,
          entries: [],
          pond,
          pondName: row.pondName,
        },
      };
    }
    const pauseRows = await db
      .select({ id: schema.awayLog.id })
      .from(schema.awayLog)
      .where(
        and(
          eq(schema.awayLog.realDate, today),
          eq(schema.awayLog.kind, "paused"),
        ),
      )
      .limit(1);
    const advance = runAutoAdvance(pond, lastDate, today, {
      pauseRecordedForToday: pauseRows.length > 0,
    });
    const now = new Date();
    return {
      stored: null,
      data: {
        advancedDays: advance.advancedDays,
        paused: advance.paused,
        pendingChoice: advance.pendingChoice,
        pondDay: advance.pondDay,
        lastAutoAdvanceDate: advance.newLastDate,
        remainingOwedDays: advance.remainingOwedDays,
        entries: advance.entries,
        pond,
        pondName: row.pondName,
      },
      pondSet: {
        saveText: JSON.stringify(pond.save()),
        lastAutoAdvanceDate: advance.newLastDate,
      },
      // Away-log entries, the prune, the new snapshot and the new
      // lastAutoAdvanceDate land in one batch, and every statement is
      // guarded by the planned version: if a concurrent instance
      // moved the version first, the whole batch no-ops (no away
      // log, no date movement, no save change) and commitWrite
      // reloads and re-plans against the newest save. Unique
      // (real_date, kind) additionally keeps entries from
      // duplicating.
      buildStatements: (g) => [
        ...advance.entries.map((entry) =>
          db
            .insert(schema.awayLog)
            .select(
              db
                .select({
                  id: sql<number>`NULL`.as("id"),
                  realDate: sql<string>`${entry.realDate}`.as("realDate"),
                  pondDay: sql<number>`${entry.pondDay}`.as("pondDay"),
                  kind: sql<"advance" | "paused">`${entry.kind}`.as("kind"),
                  text: sql<string>`${entry.text}`.as("text"),
                  seenAt: sql<Date>`NULL`.as("seenAt"),
                  seenNonce: sql<string>`NULL`.as("seenNonce"),
                  createdAt: sql<Date>`${now.getTime()}`.as("createdAt"),
                })
                .from(schema.pond)
                .where(
                  and(
                    eq(schema.pond.id, POND_ID),
                    eq(schema.pond.version, g.version),
                  ),
                ),
            )
            .onConflictDoNothing(),
        ),
        // Keep only the most recent ~60 entries.
        db
          .delete(schema.awayLog)
          .where(
            and(
              g.versionGuard,
              sql`id NOT IN (SELECT id FROM away_log ORDER BY id DESC LIMIT 60)`,
            ),
          ),
      ],
    };
  };
}

export function markSeenPlan(
  db: PondDb,
  upToId: number | undefined,
): (row: PondRow) => Promise<WritePlan<{ planned: number }>> {
  return async () => {
    const conditions = [isNull(schema.awayLog.seenAt)];
    if (upToId != null) {
      conditions.push(lte(schema.awayLog.id, upToId));
    }
    const unread = await db
      .select({ id: schema.awayLog.id })
      .from(schema.awayLog)
      .where(and(...conditions));
    // Mark only up to the newest entry unread at plan time: entries
    // arriving later (or a duplicate requestId replaying) never get
    // marked by this write.
    const maxId = unread.reduce((m, r) => Math.max(m, r.id), 0);
    return {
      stored: { marked: unread.length },
      data: { planned: unread.length },
      buildStatements: (g) => [
        db
          .update(schema.awayLog)
          .set({ seenAt: new Date(), seenNonce: g.nonce })
          .where(
            and(
              isNull(schema.awayLog.seenAt),
              lte(schema.awayLog.id, maxId),
              g.processedGuard,
            ),
          )
          // The rows this update itself marked, handed back with the
          // batch: finalizeMarkSeen counts these instead of reading
          // seen_nonce back afterwards, when a concurrent prune may
          // already have removed the marked rows.
          .returning({ id: schema.awayLog.id }),
      ],
    };
  };
}

/**
 * After a mark-seen batch applies, count exactly the rows it marked
 * (a concurrent marker may have taken some first) from the update's
 * own RETURNING rows, and correct the stored planned count so
 * replays report the real number. Counting by reading seen_nonce
 * back would undercount if a concurrent auto-advance prune removed
 * the marked rows before the count ran.
 */
export async function finalizeMarkSeen(
  db: PondDb,
  result: Extract<CommitResult<{ planned: number }>, { outcome: "applied" }>,
  requestId: string | undefined,
): Promise<number> {
  const returning = result.statementResults[0];
  const marked = Array.isArray(returning)
    ? returning.length
    : result.plan.data.planned;
  if (requestId && marked !== result.plan.data.planned) {
    try {
      await db
        .update(schema.processedRequests)
        .set({ responseText: wrapStored(result.nonce, { marked }) })
        .where(
          and(
            eq(schema.processedRequests.requestId, requestId),
            eq(schema.processedRequests.responseText, result.storedText),
          ),
        );
    } catch {
      /* replay count stays planned; marking itself is done */
    }
  }
  return marked;
}

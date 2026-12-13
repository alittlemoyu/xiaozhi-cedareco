// Atomic cross-instance write core for the one formal pond.
//
// Every write path (pondCommand, humanHelp, setPondName,
// autoAdvanceDay, markAwayLogSeen) commits through commitWrite. The
// in-process queue in actions.ts only serializes one instance; another
// instance (a second daemon/worker serving the same database) can
// write between our read and our batch. The batch is atomic, but a
// conditional UPDATE that matches 0 rows does not abort it — the
// other statements would still commit. That is how a version-conflicted
// auto-advance could leave away-log entries computed from a stale
// save while reporting a retry. So every statement in the batch is
// guarded, and success is proven by the conditional statements' own
// RETURNING rows, never assumed and never read back after the fact:
//
//   1. Plan against a freshly read row (engine work happens in
//      memory only; a discarded plan has no side effects).
//   2. One batch, in order:
//      a. the idempotency record, inserted via INSERT…SELECT guarded
//         by `pond.version = planned version` (for pond-touching
//         writes), ON CONFLICT DO NOTHING — a duplicate requestId
//         already recorded by another instance wins, ours no-ops;
//      b. caller statements (away-log inserts, prune, mark-seen),
//         each guarded by the version guard and/or the processed-
//         record guard provided in GuardCtx;
//      c. the pond update itself, conditional on the planned version
//         and, when a requestId is present, on our idempotency record
//         being the one stored (nonce match). It stamps version+1
//         and a fresh write_nonce.
//      Inside the atomic batch the version cannot change between
//      statements, so either every guard passes and the whole write
//      lands, or the version had already moved / the requestId was
//      taken and every statement no-ops: a conflicted batch leaves
//      no away log, no date movement, no save change, no idempotency
//      record.
//   3. Decide from the batch's own RETURNING results: the pond
//      update returning our nonce at version+1 (or, for writes that
//      do not touch the pond row, the idempotency insert returning
//      our requestId) proves this batch applied, whatever another
//      instance writes afterwards. Confirming by reading back the
//      latest pond.write_nonce instead would misjudge a committed
//      write whose nonce a concurrent writer already overwrote —
//      false failure with a requestId, duplicate execution without
//      one. Only when RETURNING shows nothing landed do we consult
//      processed_requests: a record there is a duplicate that
//      already applied (replay it); no record is a version conflict
//      (reload the newest row, re-plan, retry, up to a bounded
//      number of attempts, then fail explicitly).
//
// Stored idempotency payloads are wrapped as {__nonce, payload};
// rows written before this core existed hold the bare payload and
// still replay (parseStoredResponse handles both).

import type { SpaceDb } from "@hatch/space-sdk";
import { and, eq, lt, sql, type SQL } from "drizzle-orm";
import type { BatchItem } from "drizzle-orm/batch";
import * as schema from "./schema";

export const POND_ID = 1;

export type PondRow = typeof schema.pond.$inferSelect;
export type PondDb = SpaceDb<typeof schema>;

const IDEMPOTENCY_TTL_MS = 30 * 24 * 60 * 60 * 1000;
export const MAX_WRITE_ATTEMPTS = 8;

export interface GuardCtx {
  /** Pond version the plan was computed against. */
  version: number;
  /** This attempt's write identity. */
  nonce: string;
  requestId: string | undefined;
  /** Exact response_text this attempt stores (nonce-wrapped). */
  storedText: string;
  /** SQL predicate: the pond is still at the planned version. */
  versionGuard: SQL;
  /**
   * SQL predicate: our idempotency record is the stored one. Always
   * true when the write carries no requestId. Caller statements that
   * must not run for a duplicate request include this guard.
   */
  processedGuard: SQL;
}

export interface WritePlan<T> {
  /** Idempotency payload to store/replay (unused without requestId). */
  stored: unknown;
  /** Caller data carried through to the applied result. */
  data: T;
  /**
   * Pond columns to set under the version guard (version, write_nonce
   * and updated_at are added by the core). Omit for writes that do
   * not touch the pond row (markAwayLogSeen).
   */
  pondSet?: Partial<
    Pick<PondRow, "saveText" | "pondName" | "lastAutoAdvanceDate">
  >;
  /**
   * Extra statements, run after the idempotency insert and before
   * the pond update. Each must include g.versionGuard (pond-touching
   * writes) and/or g.processedGuard so a conflicted or duplicate
   * batch leaves no side effects. A statement that needs its own
   * affected rows (mark-seen counting what it marked) adds
   * .returning(...); the rows come back in the applied result's
   * statementResults, aligned with this list — never re-derived by
   * reading a marker column back after the batch.
   */
  buildStatements?: (g: GuardCtx) => BatchItem<"sqlite">[];
}

/** Plan outcome when fresh state makes the write unnecessary. */
export interface AbortPlan<T> {
  abort: true;
  data: T;
}

export type CommitResult<T> =
  | {
      outcome: "applied";
      plan: WritePlan<T>;
      nonce: string;
      storedText: string;
      /**
       * Pond row as this write left it: the conditional update's
       * RETURNING row for pond-touching writes (a later concurrent
       * write does not change it), or the current row read after the
       * batch for writes that do not touch the pond row.
       */
      row: PondRow;
      /**
       * Per-statement batch results for the plan's buildStatements,
       * in order. RETURNING statements yield their affected rows.
       */
      statementResults: unknown[];
    }
  | { outcome: "replay"; stored: unknown }
  | { outcome: "aborted"; data: T };

export interface CommitOptions<T> {
  requestId?: string;
  action: string;
  argsText: string;
  loadRow: () => Promise<PondRow>;
  plan: (row: PondRow) => Promise<WritePlan<T> | AbortPlan<T>> | WritePlan<T> | AbortPlan<T>;
  maxAttempts?: number;
  hooks?: {
    /**
     * Test seam: runs after planning, before the batch, so isolated
     * verification can deterministically interleave a concurrent
     * instance's write. Production callers never pass this.
     */
    beforeBatch?: (attempt: number, row: PondRow) => Promise<void>;
  };
}

export function wrapStored(nonce: string, payload: unknown): string {
  return JSON.stringify({ __nonce: nonce, payload });
}

export function parseStoredResponse(responseText: string): unknown {
  const parsed = JSON.parse(responseText) as unknown;
  if (
    parsed &&
    typeof parsed === "object" &&
    "__nonce" in parsed &&
    "payload" in parsed
  ) {
    return (parsed as { payload: unknown }).payload;
  }
  // Legacy row written before nonce wrapping: the bare payload.
  return parsed;
}

async function readProcessed(db: PondDb, requestId: string) {
  const rows = await db
    .select()
    .from(schema.processedRequests)
    .where(eq(schema.processedRequests.requestId, requestId))
    .limit(1);
  return rows[0];
}

async function readPondRow(db: PondDb): Promise<PondRow> {
  const rows = await db
    .select()
    .from(schema.pond)
    .where(eq(schema.pond.id, POND_ID))
    .limit(1);
  const row = rows[0];
  if (!row) throw new Error("池塘没能建起来，再试一次。");
  return row;
}

/**
 * Rows a RETURNING statement in the batch produced. Anything but an
 * array means the runtime did not surface RETURNING results; treat
 * it as "nothing proven landed" and let the caller's conflict /
 * duplicate / loud-failure paths decide, never as success.
 */
function returningRows(result: unknown): unknown[] {
  return Array.isArray(result) ? result : [];
}

function checkProcessedMatch(
  row: typeof schema.processedRequests.$inferSelect,
  action: string,
  argsText: string,
): void {
  if (row.action !== action || row.argsText !== argsText) {
    throw new Error("这个请求编号已经用在别的操作上啦，换一个再试。");
  }
}

export async function commitWrite<T>(
  db: PondDb,
  opts: CommitOptions<T>,
): Promise<CommitResult<T>> {
  const maxAttempts = opts.maxAttempts ?? MAX_WRITE_ATTEMPTS;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    // A duplicate that already committed (possibly in another
    // instance) replays without planning or touching the pond.
    if (opts.requestId) {
      const prior = await readProcessed(db, opts.requestId);
      if (prior) {
        checkProcessedMatch(prior, opts.action, opts.argsText);
        return { outcome: "replay", stored: parseStoredResponse(prior.responseText) };
      }
    }

    const row = await opts.loadRow();
    const planned = await opts.plan(row);
    if ("abort" in planned) {
      return { outcome: "aborted", data: planned.data };
    }
    const plan = planned;
    const nonce = crypto.randomUUID();
    const storedText = wrapStored(nonce, plan.stored);
    const now = new Date();

    const guard: GuardCtx = {
      version: row.version,
      nonce,
      requestId: opts.requestId,
      storedText,
      versionGuard: sql`EXISTS (SELECT 1 FROM pond WHERE id = ${POND_ID} AND version = ${row.version})`,
      processedGuard: opts.requestId
        ? sql`EXISTS (SELECT 1 FROM processed_requests WHERE request_id = ${opts.requestId} AND response_text = ${storedText})`
        : sql`1 = 1`,
    };

    const statements: BatchItem<"sqlite">[] = [];
    let processedIndex = -1;
    let pondIndex = -1;
    if (opts.requestId) {
      processedIndex = statements.length;
      // Guarded by the planned version for pond-touching writes, so a
      // conflicted batch records nothing and the retry can still
      // apply; ON CONFLICT DO NOTHING lets an already-recorded
      // duplicate win instead of erroring the batch.
      statements.push(
        db
          .insert(schema.processedRequests)
          .select(
            db
              .select({
                requestId: sql<string>`${opts.requestId}`.as("requestId"),
                action: sql<string>`${opts.action}`.as("action"),
                argsText: sql<string>`${opts.argsText}`.as("argsText"),
                responseText: sql<string>`${storedText}`.as("responseText"),
                createdAt: sql<Date>`${now.getTime()}`.as("createdAt"),
              })
              .from(schema.pond)
              .where(
                plan.pondSet
                  ? and(
                      eq(schema.pond.id, POND_ID),
                      eq(schema.pond.version, row.version),
                    )
                  : eq(schema.pond.id, POND_ID),
              ),
          )
          .onConflictDoNothing()
          .returning({ requestId: schema.processedRequests.requestId }),
      );
    }
    const callerStart = statements.length;
    if (plan.buildStatements) {
      statements.push(...plan.buildStatements(guard));
    }
    const callerCount = statements.length - callerStart;
    if (plan.pondSet) {
      pondIndex = statements.length;
      statements.push(
        db
          .update(schema.pond)
          .set({
            ...plan.pondSet,
            version: row.version + 1,
            writeNonce: nonce,
            updatedAt: now,
          })
          .where(
            and(
              eq(schema.pond.id, POND_ID),
              eq(schema.pond.version, row.version),
              guard.processedGuard,
            ),
          )
          .returning(),
      );
    }

    await opts.hooks?.beforeBatch?.(attempt, row);

    const [first, ...rest] = statements;
    if (!first) throw new Error("池塘正忙，稍等一下再试。");
    const results = (await db.batch([first, ...rest])) as unknown[];
    const statementResults = results.slice(callerStart, callerStart + callerCount);

    // Decide from the conditional statements' own RETURNING rows,
    // never from the batch merely succeeding (a 0-row conditional
    // update inside a batch is not an error) and never from reading
    // the latest marker back: a concurrent instance may already
    // have overwritten pond.write_nonce by the time we look, which
    // says nothing about whether our batch landed.
    if (plan.pondSet) {
      const updated = returningRows(results[pondIndex])[0] as
        | PondRow
        | undefined;
      if (updated) {
        if (updated.writeNonce !== nonce || updated.version !== row.version + 1) {
          // RETURNING handed back a row this batch did not write:
          // the runtime is not honoring the conditional update.
          // Fail loudly rather than guess.
          throw new Error("池塘写入状态不一致，请稍后再试。");
        }
        if (opts.requestId) await pruneProcessed(db);
        return {
          outcome: "applied",
          plan,
          nonce,
          storedText,
          row: updated,
          statementResults,
        };
      }
      // Nothing landed: version conflict, or a duplicate requestId
      // won and the processed guard held our update back.
      if (opts.requestId) {
        const proc = await readProcessed(db, opts.requestId);
        if (proc && proc.responseText === storedText) {
          // Our idempotency record landed but our pond update did
          // not: the batch was not atomic on this runtime. Fail
          // loudly rather than report a write that never happened.
          throw new Error("池塘写入状态不一致，请稍后再试。");
        }
        if (proc) {
          checkProcessedMatch(proc, opts.action, opts.argsText);
          return {
            outcome: "replay",
            stored: parseStoredResponse(proc.responseText),
          };
        }
      }
      // No record: the version guard rejected the whole batch.
    } else if (opts.requestId) {
      // No pond row to return: the idempotency insert is decisive.
      const inserted = returningRows(results[processedIndex]);
      if (inserted.length === 1) {
        await pruneProcessed(db);
        return {
          outcome: "applied",
          plan,
          nonce,
          storedText,
          row: await readPondRow(db),
          statementResults,
        };
      }
      const proc = await readProcessed(db, opts.requestId);
      if (proc && proc.responseText === storedText) {
        // Our record is stored (its nonce is ours alone), so the
        // batch landed even though RETURNING came back empty.
        await pruneProcessed(db);
        return {
          outcome: "applied",
          plan,
          nonce,
          storedText,
          row: await readPondRow(db),
          statementResults,
        };
      }
      if (proc) {
        // Another instance recorded this requestId first; its write
        // is the one that applied. Replay it.
        checkProcessedMatch(proc, opts.action, opts.argsText);
        return {
          outcome: "replay",
          stored: parseStoredResponse(proc.responseText),
        };
      }
      // No record and nothing inserted: retry against fresh state.
    } else {
      // No requestId, no pond row: the caller statements ran as the
      // batch (mark-seen counts its own RETURNING rows).
      return {
        outcome: "applied",
        plan,
        nonce,
        storedText,
        row: await readPondRow(db),
        statementResults,
      };
    }

    if (attempt < maxAttempts) {
      await new Promise((resolve) =>
        setTimeout(resolve, Math.min(10 * attempt, 80)),
      );
    }
  }
  throw new Error("池塘正忙，稍等一下再试。");
}

/** Best-effort TTL cleanup of idempotency records; never fails a write. */
async function pruneProcessed(db: PondDb): Promise<void> {
  try {
    await db
      .delete(schema.processedRequests)
      .where(
        lt(
          schema.processedRequests.createdAt,
          new Date(Date.now() - IDEMPOTENCY_TTL_MS),
        ),
      );
  } catch {
    /* maintenance only */
  }
}

// 小芷的小池塘 — server actions.
//
// The pond engine (./pond, vendored verbatim from
// alittlemoyu/xiaozhi-cedareco ts/pond.ts; original Cedareco by 南山君,
// PolyForm Noncommercial 1.0.0) runs only here on the server. Its save
// snapshot is opaque: stored verbatim in the DB, never returned by an
// action, never logged. Score/comment/achievement fields and text are
// filtered out of every response (see ./guards) — Yunzhi tends this pond
// by looking at the water, not at a number.

import {
  defineAction,
  z,
  type ActionsModule,
  type Ctx,
} from "@hatch/space-sdk";
import { and, eq, lt } from "drizzle-orm";
import { createPond, type Pond } from "./pond";
import {
  blockedSegment,
  mapHumanPayload,
  scrubDeep,
  scrubText,
  type HumanAction,
} from "./guards";
import * as schema from "./schema";

const POND_ID = 1;

// ---------------------------------------------------------------------------
// Serialization: every mutation runs through one in-process queue, and the
// row carries a version for optimistic concurrency across processes. A
// command is only ever applied to the freshest saved state, then saved
// immediately — double-clicks and concurrent calls cannot overwrite each
// other or apply twice to a stale snapshot.
// ---------------------------------------------------------------------------
let queue: Promise<unknown> = Promise.resolve();
function serialized<T>(fn: () => Promise<T>): Promise<T> {
  const run = queue.then(fn, fn);
  queue = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

function shanghaiToday(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

type PondRow = typeof schema.pond.$inferSelect;

async function loadOrCreateRow(ctx: Ctx): Promise<PondRow> {
  const db = ctx.db<typeof schema>();
  const existing = await db
    .select()
    .from(schema.pond)
    .where(eq(schema.pond.id, POND_ID))
    .limit(1);
  if (existing[0]) return existing[0];

  // First creation: a clear-water pond, random 32-bit seed, Shanghai date
  // recorded so every later restore passes it back to createPond. No
  // observe, no summon — the first step is Yunzhi's.
  const seed = crypto.getRandomValues(new Int32Array(1))[0] ?? 12345;
  const createdDate = shanghaiToday();
  const pond = createPond(seed, createdDate);
  await db
    .insert(schema.pond)
    .values({
      id: POND_ID,
      pondName: "",
      seed,
      createdDate,
      saveText: JSON.stringify(pond.save()),
      version: 0,
      updatedAt: new Date(),
    })
    .onConflictDoNothing();
  const rows = await db
    .select()
    .from(schema.pond)
    .where(eq(schema.pond.id, POND_ID))
    .limit(1);
  const row = rows[0];
  if (!row) throw new Error("池塘没能建起来，再试一次。");
  return row;
}

function restore(row: PondRow): Pond {
  return createPond(JSON.parse(row.saveText), row.createdDate);
}

/**
 * Run `fn` against a freshly restored pond and persist the new snapshot.
 * Caller must hold the serialized queue. The write is conditional on the
 * version we read; if another writer saved first, reload and re-run `fn`
 * against the newest state instead of clobbering it.
 */
async function mutateLocked<T>(
  ctx: Ctx,
  fn: (pond: Pond, row: PondRow) => T,
): Promise<{ result: T; row: PondRow; pond: Pond }> {
  const db = ctx.db<typeof schema>();
  for (let attempt = 0; attempt < 8; attempt++) {
    const row = await loadOrCreateRow(ctx);
    const pond = restore(row);
    const result = fn(pond, row);
    const updated = await db
      .update(schema.pond)
      .set({
        saveText: JSON.stringify(pond.save()),
        version: row.version + 1,
        updatedAt: new Date(),
      })
      .where(
        and(eq(schema.pond.id, POND_ID), eq(schema.pond.version, row.version)),
      )
      .returning({ version: schema.pond.version });
    if (updated[0]) {
      return { result, row: { ...row, version: row.version + 1 }, pond };
    }
    // Lost a race: loop reloads the newest snapshot and re-applies.
  }
  throw new Error("池塘正忙，稍等一下再试。");
}

// ---------------------------------------------------------------------------
// Request-level idempotency for write actions. The caller generates a
// requestId per intended write and reuses it when retrying that same
// write; the first application records its response, and a retry with the
// same id replays that response (with a freshly built view) instead of
// applying the write again. The check, the write and the record all run
// inside the serialized queue, so concurrent duplicates cannot both slip
// through. Reusing an id for a different action/arguments is an error.
// ---------------------------------------------------------------------------
const IDEMPOTENCY_TTL_MS = 30 * 24 * 60 * 60 * 1000;

type IdempotencySpec = {
  requestId: string | undefined;
  action: string;
  argsText: string;
};

async function runWrite<T>(
  ctx: Ctx,
  spec: IdempotencySpec,
  apply: () => Promise<{ value: T; stored: unknown }>,
  replay: (stored: unknown) => Promise<T>,
): Promise<T> {
  return serialized(async () => {
    const db = ctx.db<typeof schema>();
    if (spec.requestId) {
      const prior = await db
        .select()
        .from(schema.processedRequests)
        .where(eq(schema.processedRequests.requestId, spec.requestId))
        .limit(1);
      const row = prior[0];
      if (row) {
        if (row.action !== spec.action || row.argsText !== spec.argsText) {
          throw new Error("这个请求编号已经用在别的操作上啦，换一个再试。");
        }
        return replay(JSON.parse(row.responseText) as unknown);
      }
    }
    const { value, stored } = await apply();
    if (spec.requestId) {
      await db
        .insert(schema.processedRequests)
        .values({
          requestId: spec.requestId,
          action: spec.action,
          argsText: spec.argsText,
          responseText: JSON.stringify(stored),
          createdAt: new Date(),
        })
        .onConflictDoNothing();
      await db
        .delete(schema.processedRequests)
        .where(
          lt(
            schema.processedRequests.createdAt,
            new Date(Date.now() - IDEMPOTENCY_TTL_MS),
          ),
        );
    }
    return value;
  });
}

const looseRecord = z.record(z.string(), z.any());

const viewSchema = z.object({
  pondName: z.string(),
  state: looseRecord,
  codex: looseRecord,
  folio: looseRecord,
  annals: looseRecord,
});
type PondView = z.infer<typeof viewSchema>;

function buildView(pond: Pond, pondName: string): PondView {
  return {
    pondName,
    state: scrubDeep(pond.state()) as Record<string, unknown>,
    codex: scrubDeep(pond.codex()) as Record<string, unknown>,
    folio: scrubDeep(pond.folio()) as Record<string, unknown>,
    annals: scrubDeep(pond.annals()) as Record<string, unknown>,
  };
}

async function readViewLocked(ctx: Ctx): Promise<PondView> {
  const row = await loadOrCreateRow(ctx);
  return buildView(restore(row), row.pondName);
}

const requestIdField = z.string().trim().min(8).max(64).optional();

const humanActionEnum = z.enum([
  "expel_turtle",
  "catch_snail",
  "pull_hyacinth",
  "hunt_rat",
  "skim_algae",
  "crack_ice",
]);

export const Actions = {
  getPondView: defineAction({
    description:
      "读取小芷的池塘当前全貌（已过滤评分）：池塘名、状态（天数/季节/天气/环境/种群/定居者/灾害/待决策/观察叙事）、图鉴、万物志、年鉴。不推进时间。",
    request: z.object({}),
    response: viewSchema,
    async handler(ctx): Promise<PondView> {
      return serialized(() => readViewLocked(ctx));
    },
  }),

  pondCommand: defineAction({
    description:
      "替小芷在池塘执行一条原版指令（如 observe、wait 3、gaze、summon 水藻 50、choose 1、help），返回叙事文字与最新池塘全貌。导出/导入/重开类指令被拦截以保护正式池塘与盲玩。写操作请带 requestId（每次打算执行的指令生成一个唯一编号，如 UUID）；重试同一条指令时复用同一个 requestId，服务端只执行一次并回放首次结果。",
    request: z.object({
      command: z.string().trim().min(1).max(500),
      requestId: requestIdField,
    }),
    response: z.object({ text: z.string(), view: viewSchema }),
    async handler(ctx, args) {
      const blocked = blockedSegment(args.command);
      if (blocked) {
        const view = await serialized(() => readViewLocked(ctx));
        return {
          text: `「${blocked}」在这座池塘里被收起来啦——存档不外露，池塘也不重开。想看全貌用 status / folio / chronicle 就好。`,
          view,
        };
      }
      const value = await runWrite(
        ctx,
        {
          requestId: args.requestId,
          action: "pondCommand",
          argsText: JSON.stringify({ command: args.command }),
        },
        async () => {
          const { result, row, pond } = await mutateLocked(ctx, (p) =>
            p.command(args.command),
          );
          const text = scrubText(result);
          return {
            value: { text, view: buildView(pond, row.pondName) },
            stored: { text },
          };
        },
        async (stored) => ({
          text: (stored as { text: string }).text,
          view: await readViewLocked(ctx),
        }),
      );
      ctx.invalidateQueries();
      return value;
    },
  }),

  humanHelp: defineAction({
    description:
      "墨羽作为守望者上报一次人类协作（灾害时帮忙：expel_turtle/catch_snail/pull_hyacinth/hunt_rat/skim_algae/crack_ice；payload.amount 是本次数量——只数/株数/藻量，按动作自动映射到引擎参数）。不推进池塘时间；结果由引擎在小芷下次指令时告知并写入年鉴。写操作请带 requestId，重试同一次帮忙时复用同一个编号，服务端只执行一次。",
    request: z.object({
      action: humanActionEnum,
      payload: z
        .object({ amount: z.number().min(1).max(999).optional() })
        .optional(),
      requestId: requestIdField,
    }),
    response: z.object({ result: looseRecord, view: viewSchema }),
    async handler(ctx, args) {
      const value = await runWrite(
        ctx,
        {
          requestId: args.requestId,
          action: "humanHelp",
          argsText: JSON.stringify({
            action: args.action,
            amount: args.payload?.amount ?? null,
          }),
        },
        async () => {
          const payload = mapHumanPayload(
            args.action as HumanAction,
            args.payload?.amount,
          );
          const { result, row, pond } = await mutateLocked(ctx, (p) =>
            p.humanAction(args.action, payload),
          );
          const clean = scrubDeep(result) as Record<string, unknown>;
          return {
            value: { result: clean, view: buildView(pond, row.pondName) },
            stored: { result: clean },
          };
        },
        async (stored) => ({
          result: (stored as { result: Record<string, unknown> }).result,
          view: await readViewLocked(ctx),
        }),
      );
      ctx.invalidateQueries();
      return value;
    },
  }),

  setPondName: defineAction({
    description:
      "给池塘取名或改名（小芷取的名字；传空字符串恢复默认显示「小芷的小池塘」）。写操作请带 requestId，重试时复用同一个编号。",
    request: z.object({
      name: z.string().trim().max(30),
      requestId: requestIdField,
    }),
    response: z.object({ pondName: z.string(), view: viewSchema }),
    async handler(ctx, args) {
      const value = await runWrite(
        ctx,
        {
          requestId: args.requestId,
          action: "setPondName",
          argsText: JSON.stringify({ name: args.name }),
        },
        async () => {
          const db = ctx.db<typeof schema>();
          const row = await loadOrCreateRow(ctx);
          await db
            .update(schema.pond)
            .set({ pondName: args.name, updatedAt: new Date() })
            .where(eq(schema.pond.id, POND_ID));
          return {
            value: {
              pondName: args.name,
              view: buildView(restore(row), args.name),
            },
            stored: { pondName: args.name },
          };
        },
        async (stored) => ({
          pondName: (stored as { pondName: string }).pondName,
          view: await readViewLocked(ctx),
        }),
      );
      ctx.invalidateQueries();
      return value;
    },
  }),

  getSpecies: defineAction({
    description:
      "查询一个已见物种的详情（营养级、食物来源、生命周期、当前数量等）。未见过的物种返回 null，不剧透。",
    request: z.object({ name: z.string().trim().min(1).max(30) }),
    response: z.object({ species: looseRecord.nullable() }),
    async handler(ctx, args) {
      return serialized(async () => {
        const row = await loadOrCreateRow(ctx);
        const pond = restore(row);
        const found = pond.species(args.name);
        return {
          species: found
            ? (scrubDeep(found) as Record<string, unknown>)
            : null,
        };
      });
    },
  }),
} satisfies ActionsModule;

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
import { asc, eq, isNull } from "drizzle-orm";
import { createPond, type Pond } from "./pond";
import { commitWrite, POND_ID, type PondRow } from "./writeCore";
import {
autoAdvancePlan,
commandPlan,
finalizeMarkSeen,
humanHelpPlan,
markSeenPlan,
restore,
setPondNamePlan,
type AutoAdvanceData,
} from "./pondWrites";
import {
blockedSegment,
scrubDeep,
type HumanAction,
} from "./guards";
import * as schema from "./schema";

// ---------------------------------------------------------------------------
// Serialization: every mutation runs through one in-process queue. That
// only serializes this instance, so cross-instance safety lives in
// ./writeCore: each write plans against a fresh row, commits as one
// fully guarded batch (idempotency record + side statements + version-
// conditional pond update), proves success from the conditional
// update's own RETURNING row, and on version conflict reloads and
// re-plans — a conflicted batch leaves no
// side effects, and a duplicate requestId replays instead of applying
// twice, even across instances.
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
      // Auto-advance starts the day after creation; the creation day
      // itself is Yunzhi's to observe by hand.
      lastAutoAdvanceDate: createdDate,
      version: 0,
      writeNonce: crypto.randomUUID(),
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

const looseRecord = z.record(z.string(), z.any());

const awayEntrySchema = z.object({
  id: z.number(),
  realDate: z.string(),
  pondDay: z.number(),
  kind: z.enum(["advance", "paused"]),
  text: z.string(),
  createdAt: z.string(),
});
type AwayEntry = z.infer<typeof awayEntrySchema>;

const viewSchema = z.object({
  pondName: z.string(),
  state: looseRecord,
  codex: looseRecord,
  folio: looseRecord,
  annals: looseRecord,
  // Unread "你不在的时候" entries, oldest first. Reading the view (or
  // opening the page) never marks them seen — only markAwayLogSeen does.
  awayLog: z.array(awayEntrySchema),
  lastAutoAdvanceDate: z.string().nullable(),
});
type PondView = z.infer<typeof viewSchema>;

async function loadUnreadAwayLog(ctx: Ctx): Promise<AwayEntry[]> {
  const db = ctx.db<typeof schema>();
  const rows = await db
    .select()
    .from(schema.awayLog)
    .where(isNull(schema.awayLog.seenAt))
    .orderBy(asc(schema.awayLog.id));
  return rows.map((r) => ({
    id: r.id,
    realDate: r.realDate,
    pondDay: r.pondDay,
    kind: r.kind,
    text: r.text,
    createdAt: r.createdAt.toISOString(),
  }));
}

async function buildView(
  ctx: Ctx,
  pond: Pond,
  pondName: string,
  lastAutoAdvanceDate: string | null,
): Promise<PondView> {
  return {
    pondName,
    state: scrubDeep(pond.state()) as Record<string, unknown>,
    codex: scrubDeep(pond.codex()) as Record<string, unknown>,
    folio: scrubDeep(pond.folio()) as Record<string, unknown>,
    annals: scrubDeep(pond.annals()) as Record<string, unknown>,
    awayLog: await loadUnreadAwayLog(ctx),
    lastAutoAdvanceDate,
  };
}

async function readViewLocked(ctx: Ctx): Promise<PondView> {
  const row = await loadOrCreateRow(ctx);
  return buildView(ctx, restore(row), row.pondName, row.lastAutoAdvanceDate);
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
      "读取小芷的池塘当前全貌（已过滤评分）：池塘名、状态（天数/季节/天气/环境/种群/定居者/灾害/待决策/观察叙事）、图鉴、万物志、年鉴，以及未读的「你不在的时候」awayLog（池塘每天清晨自动过一天的记录，含人类协作通知；读它不会标记已读，读完请调 markAwayLogSeen）。不推进时间。",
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
      const value = await serialized(async () => {
        const db = ctx.db<typeof schema>();
        const result = await commitWrite(db, {
          requestId: args.requestId,
          action: "pondCommand",
          argsText: JSON.stringify({ command: args.command }),
          loadRow: () => loadOrCreateRow(ctx),
          plan: commandPlan(args.command),
        });
        if (result.outcome === "replay") {
          return {
            text: (result.stored as { text: string }).text,
            view: await readViewLocked(ctx),
          };
        }
        if (result.outcome !== "applied") {
          throw new Error("池塘正忙，稍等一下再试。");
        }
        return {
          text: result.plan.data.text,
          view: await buildView(
            ctx,
            result.plan.data.pond,
            result.row.pondName,
            result.row.lastAutoAdvanceDate,
          ),
        };
      });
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
      const value = await serialized(async () => {
        const db = ctx.db<typeof schema>();
        const result = await commitWrite(db, {
          requestId: args.requestId,
          action: "humanHelp",
          argsText: JSON.stringify({
            action: args.action,
            amount: args.payload?.amount ?? null,
          }),
          loadRow: () => loadOrCreateRow(ctx),
          plan: humanHelpPlan(
            args.action as HumanAction,
            args.payload?.amount,
          ),
        });
        if (result.outcome === "replay") {
          return {
            result: (result.stored as { result: Record<string, unknown> })
              .result,
            view: await readViewLocked(ctx),
          };
        }
        if (result.outcome !== "applied") {
          throw new Error("池塘正忙，稍等一下再试。");
        }
        return {
          result: result.plan.data.result,
          view: await buildView(
            ctx,
            result.plan.data.pond,
            result.row.pondName,
            result.row.lastAutoAdvanceDate,
          ),
        };
      });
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
      const value = await serialized(async () => {
        const db = ctx.db<typeof schema>();
        const result = await commitWrite(db, {
          requestId: args.requestId,
          action: "setPondName",
          argsText: JSON.stringify({ name: args.name }),
          loadRow: () => loadOrCreateRow(ctx),
          plan: setPondNamePlan(args.name),
        });
        if (result.outcome === "replay") {
          return {
            pondName: (result.stored as { pondName: string }).pondName,
            view: await readViewLocked(ctx),
          };
        }
        if (result.outcome !== "applied") {
          throw new Error("池塘正忙，稍等一下再试。");
        }
        return {
          pondName: args.name,
          view: await buildView(
            ctx,
            result.plan.data.pond,
            args.name,
            result.row.lastAutoAdvanceDate,
          ),
        };
      });
      ctx.invalidateQueries();
      return value;
    },
  }),

  autoAdvanceDay: defineAction({
    description:
      "池塘的每日自动推进（由每天早上约 7:10 的定时任务静默调用，小芷平时不用手动调）：现实一天=池塘一天，按上海日期幂等，同一天重复调用不重复推进；漏跑多天时逐日补推进（单次上限 30 天）。若有待决策事件则暂停、不推进也不消费任何通知，欠下的天数等小芷决策后由下一次定时运行补上。每次推进的完整叙事（含墨羽帮忙的通知）写入「你不在的时候」away log。返回本次推进天数、是否暂停与最新全貌。",
    request: z.object({}),
    response: z.object({
      advancedDays: z.number(),
      paused: z.boolean(),
      pendingChoice: z.boolean(),
      pondDay: z.number(),
      lastAutoAdvanceDate: z.string(),
      remainingOwedDays: z.number(),
      entries: z.array(
        z.object({
          realDate: z.string(),
          pondDay: z.number(),
          kind: z.enum(["advance", "paused"]),
          text: z.string(),
        }),
      ),
      view: viewSchema,
    }),
    async handler(ctx) {
      const today = shanghaiToday();
      const value = await serialized(async () => {
        const db = ctx.db<typeof schema>();
        const result = await commitWrite<AutoAdvanceData>(db, {
          action: "autoAdvanceDay",
          argsText: JSON.stringify({ today }),
          loadRow: () => loadOrCreateRow(ctx),
          plan: autoAdvancePlan(db, today),
        });
        if (result.outcome === "replay") {
          throw new Error("池塘正忙，稍等一下再试。");
        }
        const data =
          result.outcome === "applied" ? result.plan.data : result.data;
        const pondName =
          result.outcome === "applied" ? result.row.pondName : data.pondName;
        return {
          advancedDays: data.advancedDays,
          paused: data.paused,
          pendingChoice: data.pendingChoice,
          pondDay: data.pondDay,
          lastAutoAdvanceDate: data.lastAutoAdvanceDate,
          remainingOwedDays: data.remainingOwedDays,
          entries: data.entries,
          view: await buildView(
            ctx,
            data.pond,
            pondName,
            data.lastAutoAdvanceDate,
          ),
        };
      });
      ctx.invalidateQueries();
      return value;
    },
  }),

  markAwayLogSeen: defineAction({
    description:
      "小芷读完「你不在的时候」away log 后标记已读：传 upToId（她读到的最后一条 id）只标记到那一条为止，之后新到的记录仍是未读；不传则标记当前全部未读。页面展示不会调用它，墨羽在页面上看过不算小芷读过。返回标记条数与最新全貌。写操作请带 requestId，重试时复用同一个编号。",
    request: z.object({
      upToId: z.number().int().positive().optional(),
      requestId: requestIdField,
    }),
    response: z.object({ marked: z.number(), view: viewSchema }),
    async handler(ctx, args) {
      const value = await serialized(async () => {
        const db = ctx.db<typeof schema>();
        const result = await commitWrite(db, {
          requestId: args.requestId,
          action: "markAwayLogSeen",
          argsText: JSON.stringify({ upToId: args.upToId ?? null }),
          loadRow: () => loadOrCreateRow(ctx),
          plan: markSeenPlan(db, args.upToId),
        });
        if (result.outcome === "replay") {
          return {
            marked: (result.stored as { marked: number }).marked,
            view: await readViewLocked(ctx),
          };
        }
        if (result.outcome !== "applied") {
          throw new Error("池塘正忙，稍等一下再试。");
        }
        const marked = await finalizeMarkSeen(db, result, args.requestId);
        return { marked, view: await readViewLocked(ctx) };
      });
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

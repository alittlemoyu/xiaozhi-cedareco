// 小芷的小池塘 — server actions.
//
// The pond engine (./pond, vendored verbatim from
// alittlemoyu/xiaozhi-cedareco ts/pond.ts; original Cedareco by 南山君,
// PolyForm Noncommercial 1.0.0) runs only here on the server. Its save
// snapshot is opaque: stored verbatim in the DB, never returned by an
// action, never logged. Score/comment/achievement fields are filtered out
// of every response — Yunzhi tends this pond by looking at the water, not
// at a number.

import {
defineAction,
z,
type ActionsModule,
type Ctx,
} from "@hatch/space-sdk";
import { and, eq } from "drizzle-orm";
import { createPond, type Pond } from "./pond";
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
 * The write is conditional on the version we read; if another writer saved
 * first, reload and re-run `fn` against the newest state instead of
 * clobbering it.
 */
async function mutate<T>(
  ctx: Ctx,
  fn: (pond: Pond, row: PondRow) => T,
): Promise<{ result: T; row: PondRow; pond: Pond }> {
  return serialized(async () => {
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
          and(
            eq(schema.pond.id, POND_ID),
            eq(schema.pond.version, row.version),
          ),
        )
        .returning({ version: schema.pond.version });
      if (updated[0]) {
        return { result, row: { ...row, version: row.version + 1 }, pond };
      }
      // Lost a race: loop reloads the newest snapshot and re-applies.
    }
    throw new Error("池塘正忙，稍等一下再试。");
  });
}

// ---------------------------------------------------------------------------
// Blind-play filtering: no score, no comment, no achievements, anywhere.
// Engine command text embeds a trailing JSON state line (with pond_score)
// and status prints a 池塘评分 line; both are scrubbed from returned text.
// ---------------------------------------------------------------------------
const SCORE_KEY = /^(score|comment|pond_score|achievements)$/i;

function stripScoreDeep(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(stripScoreDeep);
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (SCORE_KEY.test(k)) continue;
      out[k] = stripScoreDeep(v);
    }
    return out;
  }
  return value;
}

function scrubText(text: string): string {
  return text
    .split("\n")
    .filter((line) => {
      const t = line.trim();
      if (t.includes("池塘评分") || t.includes("pond_score")) return false;
      if (t.includes("已解锁成就")) return false;
      // Trailing machine-readable JSON state line the engine appends.
      if (t.startsWith("{") && t.endsWith("}")) {
        try {
          const parsed = JSON.parse(t) as Record<string, unknown>;
          if ("pond_score" in parsed || "pop" in parsed) return false;
        } catch {
          /* not JSON, keep the line */
        }
      }
      return true;
    })
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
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
  const state = stripScoreDeep(pond.state()) as Record<string, unknown>;
  if (typeof state.observe_text === "string") {
    state.observe_text = scrubText(state.observe_text);
  }
  return {
    pondName,
    state,
    codex: stripScoreDeep(pond.codex()) as Record<string, unknown>,
    folio: stripScoreDeep(pond.folio()) as Record<string, unknown>,
    annals: stripScoreDeep(pond.annals()) as Record<string, unknown>,
  };
}

async function readView(ctx: Ctx): Promise<PondView> {
  return serialized(async () => {
    const row = await loadOrCreateRow(ctx);
    return buildView(restore(row), row.pondName);
  });
}

// Commands that would expose the full save or reset the one formal pond.
// Everything else is the original command set, untouched.
const BLOCKED = new Set(["export", "import_save", "new"]);

function blockedSegment(command: string): string | null {
  for (const segment of command.split(";")) {
    const head = segment.trim().split(/\s+/)[0]?.toLowerCase();
    if (head && BLOCKED.has(head)) return head;
  }
  return null;
}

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
      return readView(ctx);
    },
  }),

  pondCommand: defineAction({
    description:
      "替小芷在池塘执行一条原版指令（如 observe、wait 3、gaze、summon 水藻 50、choose 1、help），返回叙事文字与最新池塘全貌。export/import_save/new 被拦截以保护正式池塘与盲玩。",
    request: z.object({
      command: z.string().trim().min(1).max(500),
    }),
    response: z.object({ text: z.string(), view: viewSchema }),
    async handler(ctx, args) {
      const blocked = blockedSegment(args.command);
      if (blocked) {
        const view = await readView(ctx);
        return {
          text: `「${blocked}」在这座池塘里被收起来啦——存档不外露，池塘也不重开。想看全貌用 status / folio / chronicle 就好。`,
          view,
        };
      }
      const { result, row, pond } = await mutate(ctx, (p) =>
        p.command(args.command),
      );
      ctx.invalidateQueries();
      return { text: scrubText(result), view: buildView(pond, row.pondName) };
    },
  }),

  humanHelp: defineAction({
    description:
      "墨羽作为守望者上报一次人类协作（灾害时帮忙：expel_turtle/catch_snail/pull_hyacinth/hunt_rat/skim_algae/crack_ice，可带 amount 数量）。不推进池塘时间；结果由引擎在小芷下次指令时告知并写入年鉴。",
    request: z.object({
      action: humanActionEnum,
      payload: z
        .object({ amount: z.number().int().min(1).max(999).optional() })
        .optional(),
    }),
    response: z.object({ result: looseRecord, view: viewSchema }),
    async handler(ctx, args) {
      const { result, row, pond } = await mutate(ctx, (p) =>
        p.humanAction(args.action, args.payload ?? {}),
      );
      ctx.invalidateQueries();
      return {
        result: stripScoreDeep(result) as Record<string, unknown>,
        view: buildView(pond, row.pondName),
      };
    },
  }),

  setPondName: defineAction({
    description:
      "给池塘取名或改名（小芷取的名字；传空字符串恢复默认显示「小芷的小池塘」）。",
    request: z.object({ name: z.string().trim().max(30) }),
    response: z.object({ pondName: z.string(), view: viewSchema }),
    async handler(ctx, args) {
      const view = await serialized(async () => {
        const db = ctx.db<typeof schema>();
        const row = await loadOrCreateRow(ctx);
        await db
          .update(schema.pond)
          .set({ pondName: args.name, updatedAt: new Date() })
          .where(eq(schema.pond.id, POND_ID));
        return buildView(restore(row), args.name);
      });
      ctx.invalidateQueries();
      return { pondName: args.name, view };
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
            ? (stripScoreDeep(found) as Record<string, unknown>)
            : null,
        };
      });
    },
  }),
} satisfies ActionsModule;

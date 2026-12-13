import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./api";
import { availableHelps } from "./helps";
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import type { Actions } from "../../server/src/actions";

const FIELDS = actionFields<typeof Actions>();

// ---- view shapes (server filters score/comment/achievements out) ----------
type EnvValue = { value: number; trend: string };
type SpeciesPop = { name: string; count: number | null; delta: number | null };
type TrophicGroup = { trophic: string; label: string; species: SpeciesPop[] };
type Settler = {
  species: string;
  nickname: string | null;
  label: string;
  arrive_day: number;
  days_alive: number;
  status: string;
  health: string;
};
type PondState = {
  day: number;
  season: string;
  year: number;
  weather: string;
  environment: {
    water_temp: number;
    dissolved_oxygen: EnvValue;
    light: number;
    nutrients: EnvValue;
    detritus: EnvValue;
    turbidity: number;
  };
  populations: TrophicGroup[];
  settlers: Settler[];
  disasters: {
    active_weather: { kind: string; elapsed: number; duration: number } | null;
    invasion: string | null;
    water_hyacinth_cover: number | null;
    biological: { name: string; remaining?: number; elapsed?: number; duration?: number }[];
  };
  flags: {
    ice_on: boolean;
    apple_snail?: unknown;
    ice_attempt_day?: number;
    ice_human_attempted?: boolean;
    [k: string]: unknown;
  };
  pending_choice: {
    description: string;
    options: { index: number; label: string }[];
  } | null;
  observe_text: string;
};
type PondView = {
  pondName: string;
  state: PondState;
  codex: {
    species_count?: { appeared: number; total: number };
    species?: { name: string; appeared: boolean; unlocked: boolean }[];
    visitors?: {
      recorded_count: number;
      total: number;
      recorded: unknown[];
      rumors: string[];
    };
  };
  folio: {
    species?: { name: string; unlock_text?: string; historical_peak?: number; extinct_count?: number }[];
    creation_roster?: string[];
    undiscovered_clues?: { name: string; clue: string }[];
    settlers?: { species: string; settle_count?: number; longest_survival?: number }[];
    visitors?: { name: string; count: number; notes?: string[] }[];
    events?: { name: string; count: number }[];
    disasters?: { name: string; count: number; first_day?: number; notes?: string[] }[];
  };
  annals: { total: number; timeline: string[] };
  awayLog: {
    id: number;
    realDate: string;
    pondDay: number;
    kind: "advance" | "paused";
    text: string;
    createdAt: string;
  }[];
  lastAutoAdvanceDate: string | null;
};

const SERIF = "'Noto Serif SC','Songti SC','STSong',serif";

// ---- the water -------------------------------------------------------------
function hash(n: number): number {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function PondCanvas({ state }: { state: PondState }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let raf = 0;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const draw = (tms: number) => {
      const s = stateRef.current;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
        canvas.width = w * dpr;
        canvas.height = h * dpr;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const t = reduced ? 0 : tms / 1000;
      const env = s.environment;
      const turb = Math.min(1, Math.max(0, env.turbidity));

      const groupTotal = (key: string) =>
        s.populations
          .find((g) => g.trophic === key)
          ?.species.reduce((sum, sp) => sum + (sp.count ?? 0), 0) ?? 0;
      const producers = groupTotal("producer");
      const primary = groupTotal("primary");
      const secondary = groupTotal("secondary");
      const apex = groupTotal("apex") + groupTotal("top") + groupTotal("predator");
      const green = Math.min(1, producers / 400);

      // water body: season base, turbidity murk, producer green
      const seasonBase: Record<string, [number, number, number]> = {
        春: [38, 110, 116],
        夏: [24, 96, 92],
        秋: [44, 92, 96],
        冬: [52, 84, 102],
      };
      const base = seasonBase[s.season] ?? [32, 100, 108];
      const mix = (a: number, b: number, k: number) => Math.round(a + (b - a) * k);
      const top: [number, number, number] = [
        mix(base[0], 96, turb * 0.55),
        mix(base[1], 116, turb * 0.3 + green * 0.25),
        mix(base[2], 62, turb * 0.5 + green * 0.3),
      ];
      const deep: [number, number, number] = [
        mix(base[0] * 0.35, 40, turb * 0.4),
        mix(base[1] * 0.45, 58, turb * 0.3),
        mix(base[2] * 0.5, 34, turb * 0.4),
      ];
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, `rgb(${top[0]},${top[1]},${top[2]})`);
      grad.addColorStop(1, `rgb(${deep[0]},${deep[1]},${deep[2]})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // light dapple
      const light = Math.max(0, Math.min(1, env.light));
      ctx.save();
      ctx.globalCompositeOperation = "overlay";
      for (let i = 0; i < 26; i++) {
        const x = hash(i * 3 + 1) * w + Math.sin(t * 0.24 + i) * 14;
        const y = hash(i * 3 + 2) * h * 0.85;
        const r = 26 + hash(i * 3 + 3) * 64;
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, `rgba(255,244,200,${0.16 * light})`);
        g.addColorStop(1, "rgba(255,244,200,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // ripples
      const windy = s.weather.includes("风") ? 2.2 : 1;
      ctx.strokeStyle = "rgba(255,255,255,0.20)";
      ctx.lineWidth = 1;
      for (let i = 0; i < 14; i++) {
        const cx = hash(i * 7 + 11) * w;
        const cy = hash(i * 7 + 12) * h;
        const phase = (t * 0.14 * windy + hash(i * 7 + 13)) % 1;
        ctx.globalAlpha = (1 - phase) * 0.5;
        ctx.beginPath();
        ctx.ellipse(cx, cy, 8 + phase * 46, (8 + phase * 46) * 0.32, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // submerged producer haze
      if (producers > 0) {
        ctx.fillStyle = `rgba(90,160,90,${0.05 + green * 0.13})`;
        for (let i = 0; i < 30; i++) {
          const x = hash(i * 5 + 21) * w;
          const y = h * 0.25 + hash(i * 5 + 22) * h * 0.75;
          ctx.beginPath();
          ctx.ellipse(x, y, 18 + hash(i) * 30, 7 + hash(i + 9) * 10, hash(i + 4), 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // fish shadows (secondary + apex), drifting
      const fishCount = Math.min(16, Math.round(Math.log10(secondary + 1) * 7));
      ctx.fillStyle = "rgba(10,32,38,0.5)";
      for (let i = 0; i < fishCount; i++) {
        const speed = 0.008 + hash(i * 11) * 0.012;
        const dir = i % 2 === 0 ? 1 : -1;
        const prog = (hash(i * 11 + 1) + t * speed * dir + 1) % 1;
        const x = prog * (w + 80) - 40;
        const y = h * 0.3 + hash(i * 11 + 2) * h * 0.6 + Math.sin(t * 0.7 + i * 2) * 5;
        const len = 15 + hash(i * 11 + 3) * 16;
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(dir, 1);
        ctx.beginPath();
        ctx.ellipse(0, 0, len / 2, len / 5.2, 0, 0, Math.PI * 2);
        ctx.moveTo(-len / 2, 0);
        ctx.lineTo(-len / 2 - len / 3.4, -len / 4.6);
        ctx.lineTo(-len / 2 - len / 3.4, len / 4.6);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      if (apex > 0) {
        const prog = (0.3 + t * 0.006) % 1;
        const x = prog * (w + 160) - 80;
        const y = h * 0.55 + Math.sin(t * 0.4) * 8;
        ctx.fillStyle = "rgba(8,26,32,0.62)";
        ctx.beginPath();
        ctx.ellipse(x, y, 44, 10, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // tiny primary-consumer specks near the surface
      const speck = Math.min(90, Math.round(Math.log10(primary + 1) * 34));
      ctx.fillStyle = "rgba(240,248,230,0.55)";
      for (let i = 0; i < speck; i++) {
        const x = (hash(i * 13 + 1) * w + Math.sin(t * 0.9 + i) * 6 + w) % w;
        const y = h * 0.15 + hash(i * 13 + 2) * h * 0.8;
        ctx.beginPath();
        ctx.arc(x, y, 1.1, 0, Math.PI * 2);
        ctx.fill();
      }

      // floating leaves ∝ producers
      const leaves = Math.min(46, Math.round(Math.log10(producers + 1) * 17));
      for (let i = 0; i < leaves; i++) {
        const x = hash(i * 17 + 1) * w + Math.sin(t * 0.3 + i * 1.7) * 7;
        const y = hash(i * 17 + 2) * h * 0.92 + Math.cos(t * 0.22 + i) * 4;
        const r = 5 + hash(i * 17 + 3) * 9;
        ctx.fillStyle = `rgba(${86 + hash(i) * 40},${150 + hash(i + 2) * 44},84,0.9)`;
        ctx.beginPath();
        ctx.ellipse(x, y, r, r * 0.78, hash(i + 5) * Math.PI, 0.35, Math.PI * 2 - 0.35);
        ctx.lineTo(x, y);
        ctx.fill();
      }

      // reeds at the edges ∝ producers
      const reeds = Math.min(34, Math.round(Math.log10(producers + 1) * 13));
      ctx.lineWidth = 2.4;
      for (let i = 0; i < reeds; i++) {
        const left = i % 2 === 0;
        const x = left ? hash(i * 19 + 1) * w * 0.14 : w - hash(i * 19 + 1) * w * 0.14;
        const tall = h * (0.22 + hash(i * 19 + 2) * 0.3);
        const sway = Math.sin(t * 0.8 * windy + i) * 5;
        ctx.strokeStyle = `rgba(${70 + hash(i) * 30},${128 + hash(i + 1) * 36},72,0.92)`;
        ctx.beginPath();
        ctx.moveTo(x, h);
        ctx.quadraticCurveTo(x + sway * 0.4, h - tall * 0.6, x + sway, h - tall);
        ctx.stroke();
      }

      // settlers: quiet silhouettes on the far bank
      s.settlers.slice(0, 6).forEach((_, i) => {
        const x = w * (0.16 + i * 0.13);
        const y = h * 0.07 + Math.sin(t * 0.6 + i * 2.4) * 1.6;
        ctx.fillStyle = "rgba(16,38,42,0.78)";
        ctx.beginPath();
        ctx.ellipse(x, y, 9, 6, -0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(x + 8, y - 5, 3.6, 0, Math.PI * 2);
        ctx.fill();
      });

      // weather atmosphere
      const weather = s.weather;
      if (weather.includes("雨") || weather.includes("洪水")) {
        ctx.strokeStyle = "rgba(220,238,248,0.5)";
        ctx.lineWidth = 1;
        const drops = weather.includes("暴") || weather.includes("洪水") ? 130 : 70;
        for (let i = 0; i < drops; i++) {
          const x = (hash(i * 23 + 1) * (w + 60) + t * 90) % (w + 60) - 30;
          const y = (hash(i * 23 + 2) * h + t * 430) % h;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x - 3, y + 13);
          ctx.stroke();
        }
      }
      if (weather.includes("雾")) {
        for (let i = 0; i < 5; i++) {
          const y = h * (0.12 + i * 0.18) + Math.sin(t * 0.16 + i * 2) * 6;
          const g = ctx.createLinearGradient(0, y - 26, 0, y + 26);
          g.addColorStop(0, "rgba(238,244,242,0)");
          g.addColorStop(0.5, "rgba(238,244,242,0.34)");
          g.addColorStop(1, "rgba(238,244,242,0)");
          ctx.fillStyle = g;
          ctx.fillRect(0, y - 26, w, 52);
        }
      }
      if (weather.includes("雪")) {
        ctx.fillStyle = "rgba(255,255,255,0.85)";
        for (let i = 0; i < 90; i++) {
          const x = (hash(i * 29 + 1) * w + Math.sin(t * 0.7 + i) * 12 + w) % w;
          const y = (hash(i * 29 + 2) * h + t * 34) % h;
          ctx.beginPath();
          ctx.arc(x, y, 1 + hash(i) * 1.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      if (s.flags.ice_on) {
        ctx.fillStyle = "rgba(214,232,240,0.55)";
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = "rgba(255,255,255,0.75)";
        ctx.lineWidth = 1.2;
        for (let i = 0; i < 9; i++) {
          let x = hash(i * 31 + 1) * w;
          let y = hash(i * 31 + 2) * h;
          ctx.beginPath();
          ctx.moveTo(x, y);
          for (let j = 0; j < 4; j++) {
            x += (hash(i * 31 + j + 3) - 0.5) * 90;
            y += (hash(i * 31 + j + 8) - 0.5) * 46;
            ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
      }

      if (!reduced) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <canvas
      ref={ref}
      className="block h-[46svh] min-h-[300px] w-full sm:h-[54svh]"
      role="img"
      aria-label={`池塘水面：第 ${state.day} 天，${state.season}季，${state.weather}`}
    />
  );
}

function trendArrow(trend: string): string {
  if (trend.includes("↑") || trend === "up") return "↑";
  if (trend.includes("↓") || trend === "down") return "↓";
  return "—";
}

export function App() {
  const queryClient = useQueryClient();
  const viewQuery = useQuery({
    queryKey: ["pond"],
    queryFn: async () => (await api.getPondView({})) as unknown as PondView,
  });
  const [command, setCommand] = useState("");
  const [lastText, setLastText] = useState<string>("");
  const [helpText, setHelpText] = useState<string>("");
  const [amounts, setAmounts] = useState<Record<string, string>>({});
  const [tab, setTab] = useState<"annals" | "folio" | "codex">("annals");
  const [renaming, setRenaming] = useState(false);
  const [nameDraft, setNameDraft] = useState("");
  const [error, setError] = useState("");

  const applyView = (view: PondView) => queryClient.setQueryData(["pond"], view);

  // Request-level idempotency: each intended write gets a requestId that
  // is kept until the write succeeds, so a double-click or a retry after
  // a network failure reuses the same id and the server applies it once.
  // A fresh intent (after success, or different arguments) gets a new id.
  const pendingRequestIds = useRef(new Map<string, string>());
  const requestIdFor = (key: string): string => {
    const existing = pendingRequestIds.current.get(key);
    if (existing) return existing;
    const id =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `req-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    pendingRequestIds.current.set(key, id);
    return id;
  };
  const clearRequestId = (key: string) => {
    pendingRequestIds.current.delete(key);
  };

  const commandMutation = useMutation({
    mutationFn: async (cmd: string) =>
      (await api.pondCommand({
        command: cmd,
        requestId: requestIdFor(`command:${cmd}`),
      })) as unknown as {
        text: string;
        view: PondView;
      },
    onSuccess: (res, cmd) => {
      clearRequestId(`command:${cmd}`);
      applyView(res.view);
      setLastText(res.text);
      setError("");
    },
    onError: (e) => setError(e instanceof Error ? e.message : "指令没送到池边，再试一次。"),
  });

  const helpMutation = useMutation({
    mutationFn: async (args: { action: string; amount?: number }) =>
      (await api.humanHelp({
        action: args.action as never,
        payload: args.amount ? { amount: args.amount } : undefined,
        requestId: requestIdFor(`help:${args.action}:${args.amount ?? ""}`),
      })) as unknown as { result: Record<string, unknown>; view: PondView },
    onSuccess: (res, args) => {
      clearRequestId(`help:${args.action}:${args.amount ?? ""}`);
      applyView(res.view);
      setHelpText(
        typeof res.result.message === "string"
          ? res.result.message
          : "帮忙的记录已经送到池边了。",
      );
      setError("");
    },
    onError: (e) => setError(e instanceof Error ? e.message : "帮忙没送到池边，再试一次。"),
  });

  const renameMutation = useMutation({
    mutationFn: async (name: string) =>
      (await api.setPondName({
        name,
        requestId: requestIdFor(`rename:${name}`),
      })) as unknown as { pondName: string; view: PondView },
    onSuccess: (res, name) => {
      clearRequestId(`rename:${name}`);
      applyView(res.view);
      setRenaming(false);
      setError("");
    },
    onError: (e) => setError(e instanceof Error ? e.message : "名字没存上，再试一次。"),
  });

  const view = viewQuery.data;
  const busy = commandMutation.isPending || helpMutation.isPending;

  const helps = useMemo(() => (view ? availableHelps(view.state) : []), [view]);

  if (viewQuery.isPending) {
    return (
      <div className="flex min-h-[60svh] items-center justify-center" style={{ fontFamily: SERIF }}>
        <p className="text-[var(--dim)]">走到池边……</p>
      </div>
    );
  }
  if (viewQuery.isError || !view) {
    return (
      <div className="px-5 py-16 text-center" style={{ fontFamily: SERIF }}>
        <p className="text-[var(--text)]">池塘一时没能打开。</p>
        <button
          type="button"
          className="mt-4 rounded-full bg-[var(--accent)] px-5 py-2 text-[var(--on-accent)]"
          onClick={() => void viewQuery.refetch()}
        >
          再走到池边
        </button>
      </div>
    );
  }

  const s = view.state;
  const env = s.environment;
  const displayName = view.pondName || "小芷的小池塘";
  const narrative = lastText || s.observe_text;

  const submitCommand = (e: FormEvent) => {
    e.preventDefault();
    const cmd = command.trim();
    if (!cmd || busy) return;
    setCommand("");
    commandMutation.mutate(cmd);
  };

  const envItems: { label: string; value: string; trend?: string }[] = [
    { label: "水温", value: `${env.water_temp.toFixed(1)}℃` },
    { label: "溶氧", value: `${env.dissolved_oxygen.value.toFixed(1)} mg/L`, trend: env.dissolved_oxygen.trend },
    { label: "光照", value: env.light.toFixed(2) },
    { label: "营养盐", value: env.nutrients.value.toFixed(0), trend: env.nutrients.trend },
    { label: "有机碎屑", value: env.detritus.value.toFixed(0), trend: env.detritus.trend },
    { label: "浑浊度", value: env.turbidity.toFixed(2) },
  ];

  return (
    <main className="mx-auto w-full max-w-3xl pb-10">
      {/* the water */}
      <section className="relative overflow-hidden sm:rounded-b-[28px]">
        <PondCanvas state={s} />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/45 to-transparent px-5 pb-4 pt-14 text-white">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <h1 className="text-2xl font-semibold tracking-wide" style={{ fontFamily: SERIF }}>
              {displayName}
            </h1>
            <p className="text-sm text-white/90">
              第 {s.day} 天 · {s.season}季 · 第 {s.year} 年 · {s.weather}
              {s.flags.ice_on ? " · 冰封" : ""}
            </p>
          </div>
        </div>
      </section>

      <div className="px-4 sm:px-6">
        {/* rename */}
        <div className="mt-3 flex items-center justify-end gap-2">
          {renaming ? (
            <form
              className="flex items-center gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                renameMutation.mutate(nameDraft.trim());
              }}
            >
              <label className="sr-only" htmlFor="pond-name">池塘名字</label>
              <input
                id="pond-name"
                {...FIELDS.setPondName.name}
                value={nameDraft}
                onChange={(e) => setNameDraft(e.target.value)}
                placeholder="给池塘取个名字"
                className="w-44 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-sm text-[var(--text)]"
              />
              <button
                type="submit"
                disabled={renameMutation.isPending}
                className="rounded-full bg-[var(--accent)] px-4 py-1.5 text-sm text-[var(--on-accent)] disabled:opacity-50"
              >
                就叫这个
              </button>
              <button
                type="button"
                className="px-2 py-1.5 text-sm text-[var(--dim)]"
                onClick={() => setRenaming(false)}
              >
                算了
              </button>
            </form>
          ) : (
            <button
              type="button"
              className="px-2 py-1 text-sm text-[var(--dim)] underline decoration-dotted underline-offset-4"
              onClick={() => {
                setNameDraft(view.pondName);
                setRenaming(true);
              }}
            >
              {view.pondName ? "改个名字" : "给池塘取个名字"}
            </button>
          )}
        </div>

        {error && (
          <p role="alert" className="mt-2 rounded-xl bg-red-500/10 px-4 py-2 text-sm text-red-700 dark:text-red-300">
            {error}
          </p>
        )}

        {/* narrative */}
        <section aria-label="池边叙事" className="mt-2">
          <p
            className="whitespace-pre-wrap text-[17px] leading-8 text-[var(--text)]"
            style={{ fontFamily: SERIF }}
          >
            {narrative}
          </p>
        </section>

        {/* pending choice */}
        {s.pending_choice && (
          <section
            aria-label="待决策"
            className="mt-5 rounded-2xl border border-amber-500/40 bg-amber-500/10 px-4 py-3"
          >
            <p className="text-[15px] leading-7 text-[var(--text)]" style={{ fontFamily: SERIF }}>
              {s.pending_choice.description}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {s.pending_choice.options.map((opt) => (
                <button
                  key={opt.index}
                  type="button"
                  disabled={busy}
                  onClick={() => commandMutation.mutate(`choose ${opt.index}`)}
                  className="rounded-full bg-[var(--accent)] px-4 py-2 text-sm text-[var(--on-accent)] disabled:opacity-50"
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </section>
        )}

        {/* away log: days the pond lived on its own. Display only —
            viewing this page never marks entries seen for Yunzhi. */}
        <section aria-label="你不在的时候" className="mt-7">
          <h2 className="text-base font-semibold text-[var(--text)]" style={{ fontFamily: SERIF }}>
            你不在的时候
          </h2>
          <p className="mt-1 text-sm text-[var(--dim)]">
            池塘每天清晨自己过一天，待决策时停下来等小芷。
            {view.awayLog.length > 0
              ? "下面是她还没读到的日子，页面上看过不会替她标记已读。"
              : "她不在时发生的事，会记在这里等她回来读。"}
          </p>
          {view.awayLog.length > 0 && (
            <ol className="mt-3 space-y-4">
              {view.awayLog.map((entry) => (
                <li
                  key={entry.id}
                  className={
                    entry.kind === "paused"
                      ? "rounded-2xl border border-amber-500/40 bg-amber-500/10 px-4 py-3"
                      : "border-l-2 border-[var(--border)] pl-4"
                  }
                >
                  <p className="text-sm text-[var(--dim)]">
                    {entry.realDate} · 池塘第 {entry.pondDay} 天
                    {entry.kind === "paused" ? " · 暂停，等小芷决策" : ""}
                  </p>
                  <p
                    className="mt-1 whitespace-pre-wrap text-[15px] leading-7 text-[var(--text)]"
                    style={{ fontFamily: SERIF }}
                  >
                    {entry.text}
                  </p>
                </li>
              ))}
            </ol>
          )}
        </section>

        {/* Yunzhi's command */}
        <section aria-label="小芷的指令" className="mt-6">
          <form onSubmit={submitCommand} className="flex gap-2">
            <label className="sr-only" htmlFor="pond-command">小芷的指令</label>
            <input
              id="pond-command"
              {...FIELDS.pondCommand.command}
              value={command}
              onChange={(e) => setCommand(e.target.value)}
              placeholder="小芷的指令，如 observe / gaze / summon 水藻 50 / help"
              className="min-w-0 flex-1 rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 text-[15px] text-[var(--text)]"
            />
            <button
              type="submit"
              disabled={busy || !command.trim()}
              className="shrink-0 rounded-full bg-[var(--accent)] px-5 py-2.5 text-[15px] text-[var(--on-accent)] disabled:opacity-50"
            >
              {commandMutation.isPending ? "池塘在动…" : "送到池边"}
            </button>
          </form>
          <div className="mt-2 flex flex-wrap gap-2">
            {[
              ["gaze", "凝望"],
              ["observe", "观察一天"],
              ["wait 7", "等七天"],
              ["status", "细看"],
              ["help", "能做什么"],
            ].map(([cmd, label]) => (
              <button
                key={cmd}
                type="button"
                disabled={busy}
                onClick={() => commandMutation.mutate(cmd ?? "")}
                className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-3.5 py-1.5 text-sm text-[var(--text)] disabled:opacity-50"
              >
                {label}
              </button>
            ))}
          </div>
        </section>

        {/* human collaboration — only when a disaster can use a hand */}
        {helps.length > 0 && (
          <section
            aria-label="人类协作"
            className="mt-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-4"
          >
            <h2 className="text-base font-semibold text-[var(--text)]" style={{ fontFamily: SERIF }}>
              墨羽来帮忙
            </h2>
            <p className="mt-1 text-sm text-[var(--dim)]">
              帮忙不推进池塘的时间。结果会在小芷下次到池边时告诉她，也会写进年鉴。
            </p>
            <div className="mt-3 space-y-3">
              {helps.map((help) => (
                <div key={help.action} className="flex flex-wrap items-center gap-2">
                  <span className="text-sm text-[var(--dim)]">{help.hint}</span>
                  {help.needsAmount && (
                    <>
                      <label className="sr-only" htmlFor={`amount-${help.action}`}>
                        {help.label}数量
                      </label>
                      <input
                        id={`amount-${help.action}`}
                        {...FIELDS.humanHelp.payload.amount}
                        type="number"
                        inputMode="numeric"
                        value={amounts[help.action] ?? String(help.defaultAmount)}
                        onChange={(e) =>
                          setAmounts((prev) => ({ ...prev, [help.action]: e.target.value }))
                        }
                        className="w-20 rounded-full border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-sm text-[var(--text)]"
                      />
                      <span className="text-sm text-[var(--dim)]">{help.unit}</span>
                    </>
                  )}
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      helpMutation.mutate({
                        action: help.action,
                        amount: help.needsAmount
                          ? Math.max(
                              1,
                              Math.min(
                                999,
                                Number(amounts[help.action] ?? help.defaultAmount) ||
                                  help.defaultAmount,
                              ),
                            )
                          : undefined,
                      })
                    }
                    className="rounded-full bg-[var(--accent)] px-4 py-2 text-sm text-[var(--on-accent)] disabled:opacity-50"
                  >
                    {help.label}
                  </button>
                </div>
              ))}
            </div>
            {helpText && <p className="mt-3 text-sm leading-6 text-[var(--text)]">{helpText}</p>}
          </section>
        )}

        {/* environment */}
        <section aria-label="环境" className="mt-7">
          <h2 className="text-base font-semibold text-[var(--text)]" style={{ fontFamily: SERIF }}>
            水况
          </h2>
          <dl className="mt-2 grid grid-cols-3 gap-x-4 gap-y-3 sm:grid-cols-6">
            {envItems.map((item) => (
              <div key={item.label}>
                <dt className="text-xs text-[var(--dim)]">{item.label}</dt>
                <dd className="mt-0.5 text-[15px] font-medium text-[var(--text)]">
                  {item.value}
                  {item.trend && (
                    <span className="ml-1 text-[var(--dim)]">{trendArrow(item.trend)}</span>
                  )}
                </dd>
              </div>
            ))}
          </dl>
          {(s.disasters.active_weather || s.disasters.invasion || s.disasters.biological.length > 0) && (
            <p className="mt-3 text-sm text-amber-700 dark:text-amber-300">
              {[
                s.disasters.active_weather
                  ? `${s.disasters.active_weather.kind}（第 ${s.disasters.active_weather.elapsed + 1}/${s.disasters.active_weather.duration} 天）`
                  : "",
                s.disasters.invasion ?? "",
                ...s.disasters.biological.map((b) => b.name),
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
          )}
        </section>

        {/* populations */}
        <section aria-label="种群" className="mt-7">
          <h2 className="text-base font-semibold text-[var(--text)]" style={{ fontFamily: SERIF }}>
            水里的生灵
          </h2>
          <div className="mt-2 space-y-3">
            {s.populations.map((group) => {
              const known = group.species.filter((sp) => sp.name !== "???");
              const unknown = group.species.length - known.length;
              return (
                <div key={group.trophic} className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <span className="w-24 shrink-0 text-sm text-[var(--dim)]">{group.label}</span>
                  {known.length === 0 && <span className="text-sm text-[var(--dim)]">暂无</span>}
                  {known.map((sp) => (
                    <span key={sp.name} className="text-[15px] text-[var(--text)]">
                      {sp.name} <span className="font-medium">{sp.count ?? 0}</span>
                      {sp.delta != null && sp.delta !== 0 && (
                        <span className={sp.delta > 0 ? "text-emerald-600" : "text-red-500"}>
                          {" "}
                          {sp.delta > 0 ? `+${sp.delta}` : sp.delta}
                        </span>
                      )}
                    </span>
                  ))}
                  {unknown > 0 && (
                    <span className="text-sm text-[var(--dim)]">＋{unknown} 未解锁</span>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* settlers */}
        {s.settlers.length > 0 && (
          <section aria-label="定居者" className="mt-7">
            <h2 className="text-base font-semibold text-[var(--text)]" style={{ fontFamily: SERIF }}>
              住下来的邻居
            </h2>
            <ul className="mt-2 space-y-1.5">
              {s.settlers.map((st, i) => (
                <li key={`${st.label}-${i}`} className="text-[15px] text-[var(--text)]">
                  {st.nickname ? `${st.nickname}（${st.species}）` : st.label}
                  <span className="ml-2 text-sm text-[var(--dim)]">
                    第 {st.arrive_day} 天来 · 已住 {st.days_alive} 天 · {st.health}
                    {st.status !== "正常" ? ` · ${st.status}` : ""}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* tabs: annals / folio / codex */}
        <section className="mt-8">
          <div className="flex gap-2" role="tablist" aria-label="池塘记录">
            {(
              [
                ["annals", "年鉴"],
                ["folio", "万物志"],
                ["codex", "图鉴"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={tab === key}
                onClick={() => setTab(key)}
                className={
                  tab === key
                    ? "rounded-full bg-[var(--accent)] px-4 py-1.5 text-sm text-[var(--on-accent)]"
                    : "rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 py-1.5 text-sm text-[var(--text)]"
                }
              >
                {label}
              </button>
            ))}
          </div>

          <div className="mt-4">
            {tab === "annals" &&
              (view.annals.timeline.length === 0 ? (
                <p className="text-sm leading-7 text-[var(--dim)]" style={{ fontFamily: SERIF }}>
                  年鉴还空着。池塘的故事，从小芷放下第一批生灵开始记。
                </p>
              ) : (
                <ol className="space-y-1.5">
                  {[...view.annals.timeline].reverse().map((line, i) => (
                    <li
                      key={i}
                      className="text-[15px] leading-7 text-[var(--text)]"
                      style={{ fontFamily: SERIF }}
                    >
                      {line}
                    </li>
                  ))}
                </ol>
              ))}

            {tab === "folio" && (
              <div className="space-y-5 text-[15px] leading-7 text-[var(--text)]">
                {(view.folio.species?.length ?? 0) > 0 && (
                  <div>
                    <h3 className="text-sm font-semibold text-[var(--dim)]">见过的物种</h3>
                    <ul className="mt-1">
                      {view.folio.species?.map((sp) => (
                        <li key={sp.name}>
                          {sp.name}
                          <span className="ml-2 text-sm text-[var(--dim)]">
                            {sp.unlock_text ?? ""}
                            {sp.historical_peak != null ? ` · 历史峰值 ${sp.historical_peak}` : ""}
                            {sp.extinct_count ? ` · 归零过 ${sp.extinct_count} 次` : ""}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {(view.folio.creation_roster?.length ?? 0) > 0 && (
                  <p>
                    <span className="text-sm font-semibold text-[var(--dim)]">造物名册　</span>
                    {view.folio.creation_roster?.join("、")}
                  </p>
                )}
                {(view.folio.undiscovered_clues?.length ?? 0) > 0 && (
                  <div>
                    <h3 className="text-sm font-semibold text-[var(--dim)]">还没见到的线索</h3>
                    <ul className="mt-1">
                      {view.folio.undiscovered_clues?.map((c, i) => (
                        <li key={i} style={{ fontFamily: SERIF }}>
                          ??? —— {c.clue}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {(view.folio.visitors?.length ?? 0) > 0 && (
                  <div>
                    <h3 className="text-sm font-semibold text-[var(--dim)]">访客</h3>
                    <ul className="mt-1">
                      {view.folio.visitors?.map((v) => (
                        <li key={v.name}>
                          {v.name} <span className="text-sm text-[var(--dim)]">来过 {v.count} 次</span>
                          {v.notes && v.notes.length > 0 && (
                            <span className="block pl-4 text-sm text-[var(--dim)]">
                              {v.notes.join("；")}
                            </span>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {(view.folio.settlers?.length ?? 0) > 0 && (
                  <div>
                    <h3 className="text-sm font-semibold text-[var(--dim)]">定居者记录</h3>
                    <ul className="mt-1">
                      {view.folio.settlers?.map((st) => (
                        <li key={st.species}>
                          {st.species}
                          <span className="ml-2 text-sm text-[var(--dim)]">
                            {st.settle_count != null ? `定居过 ${st.settle_count} 次` : ""}
                            {st.longest_survival != null ? ` · 最长住 ${st.longest_survival} 天` : ""}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {(view.folio.disasters?.length ?? 0) > 0 && (
                  <div>
                    <h3 className="text-sm font-semibold text-[var(--dim)]">经历过的灾害</h3>
                    <ul className="mt-1">
                      {view.folio.disasters?.map((d) => (
                        <li key={d.name}>
                          {d.name}
                          <span className="ml-2 text-sm text-[var(--dim)]">
                            {d.count} 次{d.first_day != null ? ` · 首次第 ${d.first_day} 天` : ""}
                          </span>
                          {d.notes && d.notes.length > 0 && (
                            <span className="block pl-4 text-sm text-[var(--dim)]">
                              {d.notes.join("；")}
                            </span>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {(view.folio.events?.length ?? 0) > 0 && (
                  <p>
                    <span className="text-sm font-semibold text-[var(--dim)]">事件　</span>
                    {view.folio.events?.map((e) => `${e.name}×${e.count}`).join("、")}
                  </p>
                )}
              </div>
            )}

            {tab === "codex" && (
              <div className="space-y-5 text-[15px] leading-7 text-[var(--text)]">
                <p>
                  物种已出现 {view.codex.species_count?.appeared ?? 0} /{" "}
                  {view.codex.species_count?.total ?? 0}
                  <span className="ml-3 text-sm text-[var(--dim)]">
                    访客已记录 {view.codex.visitors?.recorded_count ?? 0} /{" "}
                    {view.codex.visitors?.total ?? 0}
                  </span>
                </p>
                <div className="flex flex-wrap gap-2">
                  {view.codex.species?.map((sp, i) => (
                    <span
                      key={i}
                      className={
                        sp.appeared
                          ? "rounded-full bg-[var(--accent)]/15 px-3 py-1 text-sm text-[var(--text)]"
                          : "rounded-full border border-dashed border-[var(--border)] px-3 py-1 text-sm text-[var(--dim)]"
                      }
                    >
                      {sp.name}
                    </span>
                  ))}
                </div>
                {(view.codex.visitors?.rumors?.length ?? 0) > 0 && (
                  <div>
                    <h3 className="text-sm font-semibold text-[var(--dim)]">池边的传闻</h3>
                    <ul className="mt-1 space-y-1">
                      {view.codex.visitors?.rumors.map((r, i) => (
                        <li key={i} style={{ fontFamily: SERIF }}>
                          {r}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        <footer className="mt-10 border-t border-[var(--border)] pt-4 text-sm leading-6 text-[var(--dim)]">
          <p style={{ fontFamily: SERIF }}>感悟记到书桌的《池边观察本》里，年鉴只记池塘发生了什么。</p>
          <p className="mt-2 text-xs leading-5">
            瓶中生态 Cedareco © 2026 南山君（github.com/Zizuixixiang/cedareco），TypeScript
            移植经 alittlemoyu/xiaozhi-cedareco，PolyForm Noncommercial License 1.0.0，仅限非商业用途。
          </p>
        </footer>
      </div>
    </main>
  );
}

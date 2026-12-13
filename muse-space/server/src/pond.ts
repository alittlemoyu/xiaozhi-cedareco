// Required Notice: Copyright (c) 2026 南山君 (https://github.com/Zizuixixiang/cedareco)
// PolyForm Noncommercial License 1.0.0 — see ../LICENSE
// TypeScript adaptation of engine.py at e600958. Python line numbers mark translated functions.
export type Snapshot = {
  turn: number;
  seed: number;
  rng_state: number;
  [key: string]: any;
};
const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x));
function rng(seed: number) {
  return {
    state: seed >>> 0,
    random() {
      let t = (this.state = (this.state + 0x6d2b79f5) >>> 0);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    randint(a: number, b: number) {
      return Math.min(a, b) + Math.floor(this.random() * (Math.abs(a - b) + 1));
    },
    chance(p: number) {
      return this.random() < p;
    },
  };
}
// Compatibility operations used by the translated rules.
const iter = (x: any): any => (x[Symbol.iterator] ? x : Object.keys(x));
const $list = (x: any = []) => Array.from<any>(iter(x)),
  $set = (x: any = []) => new Set<any>(iter(x)),
  $frozenset = $set;
const $dict = (x: any = {}) => ({ ...x }),
  fromkeys = (x: any) => Object.fromEntries($list(x).map((k) => [k, null]));
const $len = (x: any) =>
  x instanceof Set
    ? x.size
    : Array.isArray(x)
      ? x.length
      : typeof x === "string"
        ? [...x].length
        : Object.keys(x).length;
function truth(x: any): boolean {
  return !!x && (typeof x !== "object" || $len(x) > 0);
}
function and(...fs: any[]): any {
  let x;
  for (const f of fs) {
    x = f();
    if (!truth(x)) break;
  }
  return x;
}
function or(...fs: any[]): any {
  let x;
  for (const f of fs) {
    x = f();
    if (truth(x)) break;
  }
  return x;
}
function instance(x: any, k: string) {
  return k === "dict"
    ? !!x && typeof x === "object" && !Array.isArray(x) && !(x instanceof Set)
    : k === "str"
      ? typeof x === "string"
      : k === "list" || k === "tuple"
        ? Array.isArray(x)
        : typeof x === "number";
}
function eq(x: any, y: any): boolean {
  return (
    x === y ||
    (x == null && y == null) ||
    (Array.isArray(x) &&
      Array.isArray(y) &&
      x.length === y.length &&
      x.every((v, i) => eq(v, y[i])))
  );
}
function key(x: any): any {
  return x instanceof Set ? JSON.stringify([...x].sort()) : x;
}
function inside(k: any, x: any): boolean {
  return x instanceof Set
    ? x.has(k)
    : Array.isArray(x)
      ? x.some((v) => eq(k, v))
      : typeof x === "string"
        ? x.includes(k)
        : Object.prototype.hasOwnProperty.call(x, key(k));
}
function at(x: any, k: any): any {
  if (typeof x === "string") x = [...x];
  return x[Array.isArray(x) && k < 0 ? x.length + k : key(k)];
}
function slice(x: any, a: any, b: any, step: any): any {
  const s = typeof x === "string",
    arr = s ? [...x] : x;
  let out =
    step === -1
      ? arr
          .slice(b == null ? 0 : b + 1, a == null ? undefined : a + 1)
          .reverse()
      : arr.slice(a ?? 0, b ?? undefined);
  return s ? out.join("") : out;
}
const plus = (x: any, y: any): any => (Array.isArray(x) ? x.concat(y) : x + y);
const times = (x: any, y: any): any =>
  typeof x === "string"
    ? x.repeat(Math.max(0, y))
    : typeof y === "string"
      ? times(y, x)
      : Array.isArray(x)
        ? Array(Math.max(0, y)).fill(x).flat()
        : x * y;
const floorDiv = (x: number, y: number) => Math.floor(x / y),
  union = (x: any, y: any) => new Set([...x, ...y]);
const band = (x: any, y: any): any =>
  x instanceof Set ? new Set([...x].filter((v) => y.has(v))) : (x & y) >>> 0;
function $float(x: any) {
  if (x == null || x === "" || Number.isNaN(Number(x))) throw Error("number");
  return Number(x);
}
const $int = (x: any) => {
    if (typeof x === "string" && !/^[+-]?\d+$/.test(x.trim()))
      throw Error("integer");
    return Math.trunc($float(x));
  },
  $bool = truth,
  $abs = Math.abs,
  $str = (x: any) => (x == null ? "None" : String(x));
function $round(x: number, d = 0) {
  // toFixed rounds exact ties away from zero. Python uses the even neighbour.
  const z = Math.abs(x) * 5 ** d * 2 ** (d + 1);
  if (
    Number.isSafeInteger(z) &&
    z % 2 === 1 &&
    (Math.abs(x) * 2 ** (d + 1)) % 1 === 0
  )
    return (Math.sign(x) * 2 * Math.round((z - 1) / 4)) / 10 ** d;
  return Number(x.toFixed(d));
}
function mod(x: any, y: any): any {
  if (typeof x !== "string") return ((x % y) + y) % y;
  let i = 0;
  const vals = Array.isArray(y) ? y : [y];
  return x.replace(/%(?:\.(\d+))?([dfs%])/g, (_, d, t) => {
    if (t === "%") return "%";
    const v = vals[i++];
    return t === "f"
      ? $round(v, +d).toFixed(+d)
      : t === "d"
        ? String(Math.trunc(v))
        : $str(v);
  });
}
function barJSON(x: any) {
  return JSON.stringify(x).replace(
    /("(?:temp|DO|light|nutrients|detritus|turbidity|health)":-?\d+)(?=[,}])/g,
    "$1.0",
  );
}
function* $range(a: number, b?: number, c = 1) {
  if (b === undefined) {
    b = a;
    a = 0;
  }
  for (; c > 0 ? a < b : a > b; a += c) yield a;
}
function* $enumerate(x: any, i = 0): Generator<any> {
  for (const v of iter(x)) yield [i++, v];
}
function* $zip(...xs: any[]): Generator<any> {
  const arr = xs.map($list);
  for (let i = 0; i < Math.min(...arr.map((x) => x.length)); i++)
    yield arr.map((x) => x[i]);
}
const $map = (f: any, x: any) => $list(x).map((v) => f(v));
function $any(x: any) {
  for (const v of iter(x)) if (truth(v)) return true;
  return false;
}
function $all(x: any) {
  for (const v of iter(x)) if (!truth(v)) return false;
  return true;
}
function $next(x: any, d: any) {
  for (const v of x) return v;
  return d;
}
function $sum(x: any, s = 0) {
  let c = 0;
  for (const v of iter(x)) {
    const n = Number(v),
      t = s + n;
    c += Math.abs(s) >= Math.abs(n) ? s - t + n : n - t + s;
    s = t;
  }
  return s + c;
}
function cmp(a: any, b: any): number {
  if (Array.isArray(a)) {
    for (let i = 0; i < a.length; i++) {
      let c = cmp(a[i], b[i]);
      if (c) return c;
    }
    return 0;
  }
  return a < b ? -1 : a > b ? 1 : 0;
}
function extreme(sign: number, xs: any[]): any {
  const opt =
    xs.length > 1 &&
    xs.at(-1) != null &&
    typeof xs.at(-1) === "object" &&
    ("key" in xs.at(-1) || "default" in xs.at(-1))
      ? xs.pop()
      : {};
  const k = opt.key ?? ((v: any) => v);
  let best = opt.default,
    first = true;
  for (const v of xs.length === 1 ? iter(xs[0]) : xs) {
    if (first || cmp(k(v), k(best)) * sign > 0) best = v;
    first = false;
  }
  return best;
}
const $max = (...x: any[]) => extreme(1, x),
  $min = (...x: any[]) => extreme(-1, x),
  $sorted = (x: any) => $list(x).sort(cmp);
const $copy = { deepcopy: clone };
function method(x: any, m: string, ...args: any[]): any {
  const [a, b, c] = args;
  switch (m) {
    case "get":
      return inside(a, x) ? x[key(a)] : (b ?? null);
    case "setdefault":
      if (!inside(a, x)) x[a] = b ?? null;
      return x[a];
    case "items":
      return Object.entries(x);
    case "values":
      return Object.values(x);
    case "keys":
      return Object.keys(x);
    case "clear":
      if (Array.isArray(x)) x.length = 0;
      else for (const k of Object.keys(x)) delete x[k];
      return;
    case "update":
      for (const k of Object.keys(a))
        Object.defineProperty(x, k, {
          value: a[k],
          enumerable: true,
          configurable: true,
          writable: true,
        });
      return;
    case "append":
      x.push(a);
      return;
    case "extend":
      x.push(...iter(a));
      return;
    case "remove":
      if (x instanceof Set) x.delete(a);
      else x.splice(x.indexOf(a), 1);
      return;
    case "pop":
      if (Array.isArray(x)) return x.splice(a ?? -1, 1)[0];
      {
        const v = x[a] ?? b;
        delete x[a];
        return v;
      }
    case "sort":
      return x.sort((v: any, w: any) => cmp(a.key(v), a.key(w)));
    case "intersection":
      return band(x, $set(a));
    case "group":
      return x[a ?? 0];
    case "join":
      return $list(a).join(x);
    case "split":
      if (a == null) return x.trim() ? x.trim().split(/\s+/u) : [];
      if (b === 1 && x.includes(a))
        return [x.slice(0, x.indexOf(a)), x.slice(x.indexOf(a) + a.length)];
      return x.split(a);
    case "strip":
      return x.trim();
    case "lstrip":
      return a ? x.replace(/^-+/, "") : x.trimStart();
    case "lower":
      return x.toLowerCase();
    case "isdigit":
      return /^\d+$/.test(x);
    case "startswith":
      return x.startsWith(a);
    case "endswith":
      return x.endsWith(a);
    case "replace":
      return c === 1 ? x.replace(a, () => b) : x.split(a).join(b);
    case "format":
      return x.replace(/\{(\w+)\}/g, (_: string, k: string) => a[k]);
    default:
      return x[m](...args);
  }
}
function regex(m: string, p: string, x = ""): any {
  if (m === "escape") return p.replace(/[.*+?^$()|[\]\\]/g, "\\$&");
  if (m === "split") return x.split(new RegExp(p, "u"));
  if (m === "findall")
    return [...x.matchAll(new RegExp(p, "gu"))].map((r) => r[1] ?? r[0]);
  return new RegExp(
    m === "fullmatch"
      ? "^(?:" + p + ")$"
      : m === "match"
        ? "^(?:" + p + ")"
        : p,
    "u",
  ).exec(x);
}
const alphabet =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
function encode64(x: string) {
  let out = "",
    n = 0,
    b = 0;
  for (const c of encodeURIComponent(x).match(/%..|./g) ?? []) {
    n =
      (n << 8) | (c.length === 1 ? c.charCodeAt(0) : parseInt(c.slice(1), 16));
    b += 8;
    while (b >= 6) {
      b -= 6;
      out += alphabet[(n >>> b) & 63];
    }
  }
  if (b) out += alphabet[(n << (6 - b)) & 63];
  return out.padEnd(Math.ceil(out.length / 4) * 4, "=");
}
function decode64(x: string) {
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(x) || x.length % 4) throw Error("base64");
  let out = "",
    n = 0,
    b = 0;
  for (const c of x) {
    const i = alphabet.indexOf(c);
    if (i < 0) continue;
    n = (n << 6) | i;
    b += 6;
    if (b >= 8) {
      b -= 8;
      out += "%" + ((n >>> b) & 255).toString(16).padStart(2, "0");
    }
  }
  return decodeURIComponent(out);
}
export function createPond(
  input: number | Snapshot = 12345,
  date = new Date(Date.now() + 28800000).toISOString().slice(0, 10),
) {
  const $divmod = (x: number, y: number) => [Math.floor(x / y), x % y];

  let $ACHIEVEMENTS: any;
  let $ALIASES: any;
  let $CHOICE_COOLDOWN: any;
  let $CHOICE_EVENTS: any;
  let $CHOICE_GLOBAL_COOLDOWN: any;
  let $CHOOSE_VERBS: any;
  let $CLEAN_DISEASE_HINT: any;
  let $CRACK_ACTION: any;
  let $DAYLIGHT_WEATHERS: any;
  let $DIMENSION_BAD: any;
  let $DIMENSION_GOOD: any;
  let $DISASTER_TEXT: any;
  let $DISCOVERY_RULES: any;
  let $DISEASE_CHRON_END: any;
  let $DISEASE_CHRON_SPREAD: any;
  let $DISEASE_CHRON_START: any;
  let $DISEASE_END: any;
  let $DISEASE_ONSET: any;
  let $DISEASE_ONSET_GENERIC: any;
  let $DISEASE_PEAK: any;
  let $DISEASE_SPREAD: any;
  let $DISEASE_TRANSMIT: any;
  let $EUTROPHICATION_TEXT: any;
  let $EVENT_ICONS: any;
  let $EXCLUSIVE_ACHIEVEMENTS: any;
  let $EXTINCT_MEMORY: any;
  let $FIREFLY_LEGEND_TEXT: any;
  let $FISH: any;
  let $FOLIO_CLUES: any;
  let $GAZE_EMPTY: any;
  let $GAZE_ENV: any;
  let $GAZE_FISH_HIDE: any;
  let $GAZE_HIBERNATE: any;
  let $GAZE_SEASON: any;
  let $GAZE_SETTLER: any;
  let $GAZE_SETTLER_NAMED: any;
  let $GAZE_SUBJECT: any;
  let $GAZE_SUBJECT_ORDER: any;
  let $GAZE_WINTER_DEEP: any;
  let $HERON_HIT: any;
  let $HERON_HIT_GRASS_CARP: any;
  let $HERON_HIT_GRASS_CARP_NAMED: any;
  let $HERON_HIT_NAMED: any;
  let $HERON_MISS: any;
  let $HERON_MISS_GRASS_CARP: any;
  let $HERON_MISS_GRASS_CARP_NAMED: any;
  let $HERON_MISS_NAMED: any;
  let $HUMAN_HELP_HINT: any;
  let $HUMAN_PULL_STALK_MAX: any;
  let $HUMAN_RAT_MAX: any;
  let $HUMAN_SKIM_MAX: any;
  let $INTERACT_WILD: any;
  let $KINGFISHER_HIT: any;
  let $KINGFISHER_HIT_NAMED: any;
  let $KINGFISHER_HIT_PANGPI: any;
  let $KINGFISHER_HIT_PANGPI_NAMED: any;
  let $KINGFISHER_MISS: any;
  let $KINGFISHER_MISS_NAMED: any;
  let $KINGFISHER_MISS_PANGPI: any;
  let $KINGFISHER_MISS_PANGPI_NAMED: any;
  let $KINGFISHER_WINTER_CRITICAL: any;
  let $KINGFISHER_WINTER_CRITICAL_NAMED: any;
  let $KINGFISHER_WINTER_DAILY: any;
  let $KINGFISHER_WINTER_DAILY_NAMED: any;
  let $KINGFISHER_WINTER_HUNGRY: any;
  let $KINGFISHER_WINTER_HUNGRY_NAMED: any;
  let $KINGFISHER_WINTER_LEAVE: any;
  let $KINGFISHER_WINTER_LEAVE_NAMED: any;
  let $LONGEVITY_LEAVE_TEXT: any;
  let $LONGEVITY_LEAVE_TEXT_NAMED: any;
  let $LOOK_DESC: any;
  let $MASK: any;
  let $MAX_WAIT_DAYS: any;
  let $OBSERVE_AMBIENT: any;
  let $OBSERVE_SETTLER_NAMED: any;
  let $PAIR_CHOICE_DESC: any;
  let $PAIR_SETTLE_TEXT: any;
  let $PANGPI_MUSSEL_HINTS: any;
  let $PENDING_OK_VERBS: any;
  let $RECOVERY_TEXT: any;
  let $RESIDENT_SPECIES: any;
  let $SAVE_PATH: any;
  let $SCORE_WORDS_0: any;
  let $SCORE_WORDS_30: any;
  let $SCORE_WORDS_50: any;
  let $SCORE_WORDS_70: any;
  let $SCORE_WORDS_90: any;
  let $SEASONAL_ZERO: any;
  let $SEASONS: any;
  let $SEASON_BIRTH: any;
  let $SEASON_ENV: any;
  let $SEASON_LEN: any;
  let $SEASON_OMEN: any;
  let $SEASON_TEXT: any;
  let $SETTLER_ABSENT_NAMED: any;
  let $SETTLER_BREED: any;
  let $SETTLER_BREED_CHRON: any;
  let $SETTLER_DESCENDANT_NOTES: any;
  let $SETTLER_DESCENDANT_PROB: any;
  let $SETTLER_DESCENDANT_TEXT: any;
  let $SETTLER_DESCENDANT_WINDOW_DAYS: any;
  let $SETTLER_GROWN: any;
  let $SETTLER_GROWN_CHRON: any;
  let $SETTLER_GROWN_CHRON_NAMED: any;
  let $SETTLER_GROWN_NAMED: any;
  let $SETTLER_HABIT: any;
  let $SETTLER_HIBERNATE_CHRON: any;
  let $SETTLER_HIBERNATE_CHRON_NAMED: any;
  let $SETTLER_HIBERNATE_TEXT: any;
  let $SETTLER_HIBERNATE_TEXT_NAMED: any;
  let $SETTLER_HINTS: any;
  let $SETTLER_HINTS_NAMED: any;
  let $SETTLER_HINT_DAYS: any;
  let $SETTLER_HUNT_TEXT: any;
  let $SETTLER_HUNT_TEXT_NAMED: any;
  let $SETTLER_INTERACTIONS: any;
  let $SETTLER_LEAVE_ACHIEVEMENTS: any;
  let $SETTLER_LEAVE_NAMED: any;
  let $SETTLER_PREY_GONE: any;
  let $SETTLER_PREY_GONE_NAMED: any;
  let $SETTLER_RESIDENT_LIMIT: any;
  let $SETTLER_RETURN_BASE_PROB: any;
  let $SETTLER_RETURN_BOOST_UNTIL: any;
  let $SETTLER_RETURN_DECAY_DAYS: any;
  let $SETTLER_RETURN_MAX_PROB: any;
  let $SETTLER_RETURN_MIN_PROB: any;
  let $SETTLER_RETURN_NOTES_NAMED: any;
  let $SETTLER_RETURN_NOTE_UNNAMED: any;
  let $SETTLER_RETURN_TEXT: any;
  let $SETTLER_SPECIES: any;
  let $SETTLER_TEXT: any;
  let $SETTLER_TYPES: any;
  let $SETTLER_WAKE_CHRON: any;
  let $SETTLER_WAKE_CHRON_NAMED: any;
  let $SETTLER_WAKE_TEXT: any;
  let $SETTLER_WAKE_TEXT_NAMED: any;
  let $SETTLER_WARN_CHRON_HEAVY: any;
  let $SETTLER_WARN_CHRON_HEAVY_NAMED: any;
  let $SETTLER_WARN_CHRON_LIGHT: any;
  let $SETTLER_WARN_CHRON_LIGHT_NAMED: any;
  let $SETTLER_WARN_HEAVY: any;
  let $SETTLER_WARN_HEAVY_NAMED: any;
  let $SETTLER_WARN_LIGHT: any;
  let $SETTLER_WARN_LIGHT_NAMED: any;
  let $SHELTER_ACTION: any;
  let $SHELTER_PROTECTED: any;
  let $SHORT_HUNT: any;
  let $SHORT_HUNT_NAMED: any;
  let $SPECIES: any;
  let $STARTER_SPECIES: any;
  let $SUNLIGHT_WEATHERS: any;
  let $TRIO_CHOICE_DESC: any;
  let $TRIO_SETTLE_TEXT: any;
  let $TROPHIC_LABELS: any;
  let $TURTLE_WAKE_TEXT: any;
  let $TURTLE_WAKE_TEXT_NAMED: any;
  let $VISITOR_DEX: any;
  let $VISITOR_HINTS: any;
  let $VISITOR_MISS: any;
  let $WATER_DEGRADE: any;
  let $WEATHER_BIRTH: any;
  let $WEATHER_DEATH: any;
  let $WEATHER_ENV_MOD: any;
  let $WEATHER_ONGOING: any;
  let $WEATHER_SEASON_PROB: any;
  let $WEATHER_SPEC: any;
  let $WEATHER_TEXT: any;
  let $WINTER_SURVIVAL_REMARK: any;
  let $YEAR_LEN: any;
  let $_CHOICE_KEYWORDS: any;
  let $_CN_DIGITS: any;
  let $_HIDDEN_HINTS: any;
  let $_HUMAN_ACTIONS: any;
  let $_SPARK: any;
  let $_STATE: any;
  let $_TEMP_RAMPS: any;
  let $_VISITOR_TABLE: any;
  let $_WEATHER_END: any;
  $SUNLIGHT_WEATHERS = $frozenset(["晴", "多云", "大风", "春寒", "秋霜"]);
  $DAYLIGHT_WEATHERS = $frozenset(["晴", "多云", "阴", "大风", "春寒", "秋霜"]);
  // engine.py:30
  function $_named_versions($pool: any, $edits: any): any {
    let $edit: any;
    let $item: any;
    let $named: any;
    let $new: any;
    let $old: any;
    let $rewritten: any;
    let $text: any;
    if (!truth(eq($len($pool), $len($edits)))) throw Error("Invalid template");
    $named = [];
    for ([$item, $edit] of iter($zip($pool, $edits))) {
      if (truth($edit == null)) {
        continue;
      }
      $text = truth(instance($item, "tuple")) ? at($item, 0) : $item;
      [$old, $new] = $edit;
      if (!truth(inside($old, $text))) throw Error("Invalid template");
      $rewritten = method($text, "replace", $old, $new, 1);
      if (!truth(inside("{nickname}", $rewritten)))
        throw Error("Invalid template");
      if (truth(instance($item, "tuple"))) {
        method(
          $named,
          "append",
          plus([$rewritten], slice($item, 1, null, null)),
        );
      } else {
        method($named, "append", $rewritten);
      }
    }
    return $named;
  }
  $SPECIES = {
    ["水藻"]: {
      ["space"]: "水中",
      ["trophic"]: "producer",
      ["birth_rate"]: 0.35,
      ["death_rate"]: 0.05,
      ["max_capacity"]: 1000,
      ["food_sources"]: [],
      ["predation"]: 0.0,
      ["init"]: 200,
    },
    ["浮萍"]: {
      ["space"]: "水面",
      ["trophic"]: "producer",
      ["birth_rate"]: 0.35,
      ["death_rate"]: 0.04,
      ["max_capacity"]: 280,
      ["food_sources"]: [],
      ["predation"]: 0.0,
      ["init"]: 20,
    },
    ["芦苇"]: {
      ["space"]: "岸边",
      ["trophic"]: "producer",
      ["birth_rate"]: 0.1,
      ["death_rate"]: 0.02,
      ["max_capacity"]: 150,
      ["food_sources"]: [],
      ["predation"]: 0.0,
      ["init"]: 30,
    },
    ["水蚤"]: {
      ["space"]: "水中",
      ["trophic"]: "primary",
      ["birth_rate"]: 0.55,
      ["death_rate"]: 0.11,
      ["max_capacity"]: 1000,
      ["food_sources"]: ["水藻"],
      ["predation"]: 0.0006,
      ["init"]: 100,
    },
    ["田螺"]: {
      ["space"]: "水底",
      ["trophic"]: "primary",
      ["birth_rate"]: 0.08,
      ["death_rate"]: 0.03,
      ["max_capacity"]: 120,
      ["food_sources"]: ["水藻", "浮萍"],
      ["predation"]: 0.0004,
      ["init"]: 15,
      ["food_efficiency"]: { ["浮萍"]: 1.0 },
      ["detritus_feeder"]: true,
      ["needs_oxygen"]: true,
    },
    ["蝌蚪"]: {
      ["space"]: "水中",
      ["trophic"]: "primary",
      ["birth_rate"]: 0.0,
      ["death_rate"]: 0.06,
      ["max_capacity"]: 300,
      ["food_sources"]: ["水藻"],
      ["predation"]: 0.0005,
      ["init"]: 0,
      ["lifecycle"]: { ["stage_days"]: 30, ["into"]: "青蛙", ["ratio"]: 0.4 },
    },
    ["孑孓"]: {
      ["space"]: "水中",
      ["trophic"]: "primary",
      ["birth_rate"]: 0.3,
      ["death_rate"]: 0.06,
      ["max_capacity"]: 500,
      ["food_sources"]: ["水藻"],
      ["predation"]: 0.0004,
      ["init"]: 0,
      ["detritus_feeder"]: true,
      ["detritus_breeder"]: true,
      ["lifecycle"]: { ["stage_days"]: 10, ["into"]: "蚊子", ["ratio"]: 0.6 },
    },
    ["蜻蜓幼虫"]: {
      ["space"]: "水底",
      ["trophic"]: "secondary",
      ["birth_rate"]: 0.0,
      ["death_rate"]: 0.03,
      ["max_capacity"]: 120,
      ["food_sources"]: ["水蚤", "蝌蚪", "孑孓"],
      ["predation"]: 0.0012,
      ["init"]: 5,
      ["needs_oxygen"]: true,
      ["lifecycle"]: {
        ["stage_days"]: 60,
        ["into"]: "蜻蜓成虫",
        ["ratio"]: 0.5,
        ["season_only"]: "夏",
      },
    },
    ["鲫鱼"]: {
      ["space"]: "水中",
      ["trophic"]: "secondary",
      ["birth_rate"]: 0.12,
      ["death_rate"]: 0.035,
      ["max_capacity"]: 150,
      ["food_sources"]: ["水蚤", "孑孓", "蜻蜓幼虫"],
      ["predation"]: 0.0015,
      ["init"]: 10,
      ["needs_oxygen"]: true,
    },
    ["青蛙"]: {
      ["space"]: "岸边",
      ["trophic"]: "secondary",
      ["birth_rate"]: 0.1,
      ["death_rate"]: 0.03,
      ["max_capacity"]: 60,
      ["food_sources"]: ["蚊子", "蜻蜓成虫", "飞虫"],
      ["predation"]: 0.02,
      ["init"]: 0,
      ["spawns"]: { ["into"]: "蝌蚪", ["season"]: "春", ["ratio"]: 6 },
    },
    ["鲤鱼"]: {
      ["space"]: "水中",
      ["trophic"]: "apex",
      ["birth_rate"]: 0.025,
      ["death_rate"]: 0.02,
      ["max_capacity"]: 30,
      ["food_sources"]: ["鲫鱼", "淡水虾", "蝌蚪", "水蚯蚓"],
      ["predation"]: 0.006,
      ["init"]: 2,
      ["needs_oxygen"]: true,
      ["turbidity_per_day"]: 0.005,
      ["excretion_rate"]: 0.03,
    },
    ["草鱼"]: {
      ["space"]: "水中",
      ["trophic"]: "primary",
      ["birth_rate"]: 0.06,
      ["death_rate"]: 0.035,
      ["max_capacity"]: 20,
      ["food_sources"]: ["浮萍", "睡莲"],
      ["predation"]: 0.011,
      ["init"]: 0,
      ["food_efficiency"]: { ["浮萍"]: 1.0, ["睡莲"]: 0.25 },
      ["needs_oxygen"]: true,
      ["turbidity_per_day"]: 0.003,
      ["excretion_rate"]: 0.03,
    },
    ["鳑鲏"]: {
      ["space"]: "水中",
      ["trophic"]: "primary",
      ["birth_rate"]: 0.2,
      ["death_rate"]: 0.08,
      ["max_capacity"]: 200,
      ["food_sources"]: ["水藻"],
      ["predation"]: 0.0005,
      ["init"]: 0,
      ["needs_oxygen"]: true,
      ["excretion_rate"]: 0.005,
    },
    ["泥鳅"]: {
      ["space"]: "水底",
      ["trophic"]: "primary",
      ["birth_rate"]: 0.08,
      ["death_rate"]: 0.03,
      ["max_capacity"]: 80,
      ["food_sources"]: ["孑孓", "水蚯蚓"],
      ["predation"]: 0.0006,
      ["init"]: 0,
      ["detritus_feeder"]: true,
    },
    ["淡水虾"]: {
      ["space"]: "水底",
      ["trophic"]: "primary",
      ["birth_rate"]: 0.12,
      ["death_rate"]: 0.04,
      ["max_capacity"]: 120,
      ["food_sources"]: ["水藻"],
      ["predation"]: 0.0004,
      ["init"]: 0,
      ["detritus_feeder"]: true,
      ["needs_oxygen"]: true,
      ["detritus_breed_bonus"]: { ["threshold"]: 30, ["mult"]: 1.5 },
    },
    ["河蚌"]: {
      ["space"]: "水底",
      ["trophic"]: "primary",
      ["birth_rate"]: 0.04,
      ["death_rate"]: 0.015,
      ["max_capacity"]: 25,
      ["food_sources"]: [],
      ["predation"]: 0.0,
      ["init"]: 0,
      ["filter_feeder"]: true,
      ["needs_oxygen"]: true,
    },
    ["水黾"]: {
      ["space"]: "水面",
      ["trophic"]: "secondary",
      ["birth_rate"]: 0.1,
      ["death_rate"]: 0.04,
      ["max_capacity"]: 60,
      ["food_sources"]: ["蚊子", "飞虫"],
      ["predation"]: 0.01,
      ["init"]: 0,
      ["cover_death_penalty"]: { ["threshold"]: 0.7, ["mult"]: 2.0 },
    },
    ["睡莲"]: {
      ["space"]: "水面",
      ["trophic"]: "producer",
      ["birth_rate"]: 0.06,
      ["death_rate"]: 0.02,
      ["max_capacity"]: 80,
      ["food_sources"]: [],
      ["predation"]: 0.0,
      ["init"]: 0,
    },
    ["蟾蜍"]: {
      ["space"]: "岸边",
      ["trophic"]: "secondary",
      ["birth_rate"]: 0.06,
      ["death_rate"]: 0.02,
      ["max_capacity"]: 20,
      ["food_sources"]: ["蚊子", "蜻蜓成虫", "飞虫", "水黾"],
      ["predation"]: 0.02,
      ["init"]: 0,
      ["drought_immune"]: true,
      ["no_hibernate"]: true,
    },
    ["水蚯蚓"]: {
      ["space"]: "水底",
      ["trophic"]: "primary",
      ["birth_rate"]: 0.15,
      ["death_rate"]: 0.05,
      ["max_capacity"]: 200,
      ["food_sources"]: [],
      ["predation"]: 0.0,
      ["init"]: 0,
      ["detritus_feeder"]: true,
      ["detritus_breeder"]: true,
      ["needs_oxygen"]: true,
      ["detritus_breed_bonus"]: { ["threshold"]: 50, ["mult"]: 2.0 },
    },
    ["田鼠"]: {
      ["space"]: "岸边",
      ["trophic"]: "primary",
      ["birth_rate"]: 0.08,
      ["death_rate"]: 0.05,
      ["max_capacity"]: 40,
      ["food_sources"]: ["芦苇"],
      ["predation"]: 0.0008,
      ["init"]: 5,
    },
    ["细菌"]: {
      ["space"]: "水底",
      ["trophic"]: "decomposer",
      ["hidden"]: true,
      ["birth_rate"]: 0.5,
      ["death_rate"]: 0.2,
      ["max_capacity"]: 2000,
      ["food_sources"]: [],
      ["predation"]: 0.0,
      ["init"]: 100,
    },
    ["蜻蜓成虫"]: {
      ["space"]: "空中",
      ["trophic"]: "secondary",
      ["hidden"]: true,
      ["birth_rate"]: 0.0,
      ["death_rate"]: 0.15,
      ["max_capacity"]: 80,
      ["food_sources"]: [],
      ["predation"]: 0.0,
      ["init"]: 0,
      ["autumn_spawn"]: {
        ["into"]: "蜻蜓幼虫",
        ["season"]: "秋",
        ["ratio"]: 1.5,
      },
    },
    ["蚊子"]: {
      ["space"]: "空中",
      ["trophic"]: "primary",
      ["hidden"]: true,
      ["birth_rate"]: 0.1,
      ["death_rate"]: 0.25,
      ["max_capacity"]: 600,
      ["food_sources"]: [],
      ["predation"]: 0.0,
      ["init"]: 0,
    },
  };
  $ALIASES = {
    ["藻"]: "水藻",
    ["海藻"]: "水藻",
    ["绿藻"]: "水藻",
    ["蚊子幼虫"]: "孑孓",
    ["蚊幼虫"]: "孑孓",
    ["孑孒"]: "孑孓",
    ["青蛙幼体"]: "蝌蚪",
    ["蜻蜓"]: "蜻蜓幼虫",
    ["鱼"]: "鲫鱼",
    ["鲫鱼"]: "鲫鱼",
    ["草鱼"]: "草鱼",
    ["鲩鱼"]: "草鱼",
    ["鲩"]: "草鱼",
    ["鳑鲏"]: "鳑鲏",
    ["旁皮"]: "鳑鲏",
    ["鳑皮"]: "鳑鲏",
    ["苦扁鱼"]: "鳑鲏",
    ["螺"]: "田螺",
    ["蜗牛"]: "田螺",
    ["老鼠"]: "田鼠",
  };
  $RESIDENT_SPECIES = Array.from(
    (function* (): Generator<any> {
      for (const [$k, $v] of iter(method($SPECIES, "items")))
        if (truth(!truth(method($v, "get", "hidden")))) yield $k;
    })(),
  );
  $SETTLER_TYPES = {
    ["流浪乌龟"]: {
      ["max_age"]: 90,
      ["daily_food"]: { ["水藻"]: 2, ["鲫鱼"]: 1 },
      ["juvenile_days"]: 30,
      ["max_count"]: 5,
    },
    ["螃蟹"]: {
      ["max_age"]: 120,
      ["daily_food"]: { ["田螺"]: 1, ["河蚌"]: 0.5, ["有机碎屑"]: 4 },
      ["turbidity_per_day"]: 0.01,
      ["juvenile_days"]: 20,
      ["max_count"]: 6,
    },
    ["水蛇"]: {
      ["max_age"]: 150,
      ["daily_food"]: { ["鲫鱼"]: 1, ["青蛙"]: 0.5, ["田鼠"]: 0.5 },
      ["juvenile_days"]: 15,
      ["max_count"]: 6,
    },
    ["野鸭"]: {
      ["max_age"]: 180,
      ["daily_food"]: { ["浮萍"]: 3, ["孑孓"]: 2 },
      ["detritus_per_day"]: 2.0,
      ["nutrients_per_day"]: 1.0,
      ["juvenile_days"]: 15,
      ["max_count"]: 8,
    },
    ["翠鸟"]: {
      ["max_age"]: 200,
      ["hunter"]: { ["prey"]: ["鳑鲏", "鲫鱼"] },
      ["brood_food"]: { ["鳑鲏"]: 1, ["鲫鱼"]: 1 },
      ["juvenile_days"]: 20,
      ["max_count"]: 4,
    },
    ["苍鹭"]: {
      ["max_age"]: 180,
      ["hunter"]: { ["prey"]: ["鲫鱼", "泥鳅", "草鱼"] },
      ["on_settle_flag"]: "heron_resident",
      ["brood_food"]: { ["鲫鱼"]: 1, ["泥鳅"]: 1 },
      ["juvenile_days"]: 25,
      ["max_count"]: 3,
    },
  };
  $SETTLER_RETURN_BASE_PROB = 0.2;
  $SETTLER_RETURN_DECAY_DAYS = 600.0;
  $SETTLER_RETURN_MIN_PROB = 0.05;
  $SETTLER_RETURN_MAX_PROB = 0.2;
  $SETTLER_DESCENDANT_PROB = 0.15;
  $SETTLER_DESCENDANT_WINDOW_DAYS = 120;
  $SETTLER_HINT_DAYS = {
    ["翠鸟"]: 7,
    ["苍鹭"]: 7,
    ["水蛇"]: 10,
    ["流浪乌龟"]: 10,
    ["野鸭"]: 7,
    ["螃蟹"]: 10,
  };
  $SETTLER_HINTS = {
    ["翠鸟"]:
      "枯枝下的水面，银亮的光闪得没以前密了。翠鸟蹲在枝头，喙里空的时候多了些。",
    ["苍鹭"]:
      "浅水里那些窜来窜去的影子变稀了。苍鹭站在水边，比刚来时走得更远才停下。",
    ["水蛇"]: "芦苇丛边的蛙鸣少了。偶尔叫一声，也很快收住，像被什么压了回去。",
    ["流浪乌龟"]:
      "水底的石头有几块不在原来的位置了。淤泥上多了几道拖过的痕迹，像是被什么慢慢犁过。",
    ["野鸭"]:
      "水面上的植物缺了几块，边缘参差，不像风吹的。有些叶子翻了过来，背面朝天。",
    ["螃蟹"]:
      "水底的泥沙总像是刚被翻过，这里一个小坑，那里一堆松土。石缝外面的碎泥比平时多。",
  };
  $SETTLER_HINTS_NAMED = {
    ["翠鸟"]:
      "枯枝下的水面，银亮的光闪得没以前密了。{nickname}蹲在枝头，喙里空的时候多了些。",
    ["苍鹭"]:
      "浅水里那些窜来窜去的影子变稀了。{nickname}站在水边，比刚来时走得更远才停下。",
    ["水蛇"]:
      "芦苇丛边的蛙鸣少了。偶尔叫一声，也很快收住，像被{nickname}压了回去。",
    ["流浪乌龟"]:
      "水底的石头有几块不在原来的位置了。淤泥上多了几道拖过的痕迹，像是被{nickname}慢慢犁过。",
  };
  $SETTLER_PREY_GONE = {
    ["翠鸟"]:
      "翠鸟在枝头偏了又偏头，俯冲了一次，空的。再俯冲，还是空的。它在枯枝上收紧了爪子，喙微微张着，很久没有叫。",
    ["苍鹭"]:
      "苍鹭在浅水里换了一个位置，又换了一个。长喙始终没有刺下去。它站在水边，翅膀轻轻抖了一下，像是在忍什么。",
    ["水蛇"]:
      "水蛇盘在芦苇根部，头昂着，信子不停地吐。它滑进水里巡了一圈，又空着回来，身体重新盘紧，比平时更紧。",
    ["流浪乌龟"]:
      "乌龟爬遍了每一块石头，啃了又啃，石面上再没有啃出干净的灰白。它浮上来换气，停了很久才沉下去。",
    ["野鸭"]:
      "野鸭把头埋进水里，很快又抬起来。再埋下去，再抬起来。它们在岸边来来回回地走，喙里总是空的。",
    ["螃蟹"]:
      "螃蟹翻遍水底的石头，翻一块，停一下，再翻下一块。钳子举着，却没有东西可以夹。它缩回石缝里，很久没出来。",
  };
  $SETTLER_PREY_GONE_NAMED = {
    ["翠鸟"]:
      "{nickname}在枝头偏了又偏头，俯冲了一次，空的。再俯冲，还是空的。它在枯枝上收紧了爪子，喙微微张着，很久没有叫。",
    ["苍鹭"]:
      "{nickname}在浅水里换了一个位置，又换了一个。长喙始终没有刺下去。它站在水边，翅膀轻轻抖了一下，像是在忍什么。",
    ["水蛇"]:
      "{nickname}盘在芦苇根部，头昂着，信子不停地吐。它滑进水里巡了一圈，又空着回来，身体重新盘紧，比平时更紧。",
    ["流浪乌龟"]:
      "{nickname}爬遍了每一块石头，啃了又啃，石面上再没有啃出干净的灰白。它浮上来换气，停了很久才沉下去。",
    ["螃蟹"]:
      "{nickname}翻遍水底的石头，翻一块，停一下，再翻下一块。钳子举着，却没有东西可以夹。它缩回石缝里，很久没出来。",
  };
  $SEASON_OMEN = {
    ["春"]: [
      [
        "风不再是凉的了。午后水面蒸起一层薄薄的热气，光变得白了些，照在水上有些晃眼。",
        [],
        $DAYLIGHT_WEATHERS,
      ],
      "空气里那股湿润的草气淡了，取而代之的是一种闷闷的暖。池塘的呼吸变深了。",
      [
        "水面上的光从斜斜的一道，变成了直直的一片。正午的时候，水底的石子亮得发白。",
        [],
        $SUNLIGHT_WEATHERS,
      ],
      "青蛙不再叫了。不是不叫，是改到了傍晚。白天它们躲在阴处，鼓着眼，等热气散。",
      [
        "水蚤比春天密了一倍。光柱里密密麻麻，跳动的影子挤在一起，像是水自己在沸腾。",
        [],
        $DAYLIGHT_WEATHERS,
      ],
    ],
    ["夏"]: [
      "傍晚的风擦过水面，带着一丝说不清的凉。蝉声还是响的，但有一片黄叶从芦苇丛上飘了下来。",
      [
        "光的角度变了。午后的光不再是直直砸下来的，而是斜斜地铺开，颜色暖了一层。",
        [],
        $SUNLIGHT_WEATHERS,
      ],
      "蝉声稀了。前几天还响成一片，现在东一声西一声，中间隔着长长的沉默。",
      "水色转深了。夏天那种亮晃晃的浅绿褪了，变成一种沉静的墨绿，像是在收着什么。",
      "燕子贴着水面掠过的次数少了。有一天一只也没来，水面空空荡荡，只有风在上面画纹。",
    ],
    ["秋"]: [
      "风不再是凉的了，是冷的。水面被吹得起了一层细密的疙瘩，芦苇瑟瑟地抖着，穗子快掉光了。",
      [
        "早晨水边凝了一层薄薄的冰碴，太阳出来就化了，但化得比昨天慢了。空气里有了冬天的味道。",
        [],
        $SUNLIGHT_WEATHERS,
      ],
      "最后一批黄叶落尽了。芦苇光秃秃地立着，风从它们中间穿过去，声音比有叶子的时候更尖。",
      "鱼沉得很深。水面上的动静越来越少，偶尔一串气泡冒上来，也很快碎了。",
      "傍晚来得快了。刚才还是亮的，一转头天就暗了，池塘早早地沉进了灰色里。",
    ],
    ["冬"]: [
      "冰层下面有什么在动。一道暗影缓缓划过，水面荡开一圈谁也看不见的涟漪。冰沿上滴下了一滴水。",
      "风里的刺骨淡了。空气里有了一股泥土的味道，湿湿的，沉沉的。冰还没化，但已经在想化的事了。",
      "中午的冰面亮了一下，边缘渗出一小摊水。到了傍晚又冻上了，但冻得比昨天薄。",
      "水底有东西在翻身。淤泥上多了几道新拖过的痕迹，不知道是谁，在试着动。",
      "一只水蚤在冰层下弹了一下。又弹了一下。然后不动了。但它弹过了。",
    ],
  };
  $SETTLER_TEXT = {
    ["流浪乌龟"]: {
      ["arrive_chron"]: "流浪乌龟住了下来，成为池塘的一部分。",
      ["starve"]: "流浪乌龟找不到食物，缩进壳里，慢慢爬离了池塘。",
      ["age"]: "年迈的流浪乌龟在一个清晨悄然离去，水面恢复了平静。",
    },
    ["螃蟹"]: {
      ["arrive_chron"]: "螃蟹在池塘住了下来。",
      ["starve"]: "螃蟹翻遍水底也找不到足够的食物，拖着空空的壳，爬出了池塘。",
      ["age"]: "老螃蟹在一个秋日里慢慢爬到岸边，缩进石缝，再也没有出来。",
      ["starve_chron"]: "螃蟹找不到食物，拖着空壳爬出了池塘。",
      ["age_chron"]: "老螃蟹在一个秋日里缩进石缝，再也没有出来。",
    },
    ["水蛇"]: {
      ["arrive_chron"]: "水蛇在池塘住了下来，成了最安静的住客。",
      ["starve"]:
        "水蛇守了多日，再找不到足够的猎物，终于滑入芦苇深处，再也没有盘回来。",
      ["age"]:
        "那条水蛇在一个清晨缓缓滑向岸边，钻进草丛，池塘失去了它最安静的住客。",
      ["starve_chron"]: "水蛇找不到猎物，滑入了芦苇深处。",
      ["age_chron"]: "水蛇在某个清晨离去，池塘的水面再也不见那道细长的波纹。",
    },
    ["野鸭"]: {
      ["arrive_chron"]: "一对野鸭在池塘住了下来，筑了巢。",
      ["starve"]:
        "池塘的食物养不活这对野鸭了。它们在某天清晨起飞，再也没有降落。",
      ["age"]: "那只年老的野鸭在一个秋日悄然离群，独自飞向南方，再也没有回来。",
      ["starve_chron"]: "野鸭找不到足够的食物，起飞离去了。",
      ["age_chron"]: "老野鸭在秋日离群南飞，再也没有回来。",
    },
    ["翠鸟"]: {
      ["arrive_chron"]: "翠鸟在枯枝上筑了巢，从此池塘多了一道蓝影。",
      ["starve"]:
        "翠鸟在枝头等了许久。水里再也没有合适的鱼影浮上，它终于飞走了，枯枝上空出一截。",
      ["age"]:
        "翠鸟的羽毛不如从前蓝了。一个清晨，它最后一次从枯枝上俯冲入水，然后飞向远方，没有再回来。",
      ["starve_chron"]: "翠鸟飞走了，枯枝上空了一截。",
      ["age_chron"]: "老翠鸟最后一次俯冲入水，飞向了远方。",
    },
    ["苍鹭"]: {
      ["arrive_chron"]: "苍鹭在岸边搭了巢，成了池塘最从容的住客。",
      ["starve"]:
        "浅水里的鱼越来越少了。苍鹭在岸边站了一整天，终于展开宽大的翅膀，朝远方飞去。",
      ["age"]:
        "老苍鹭的动作越来越慢。某个冬日它蜷缩在巢边，天亮时已经不动了。水面上再没有那个从容的倒影。",
      ["starve_chron"]: "苍鹭离开了，浅水里再也看不到那个安静的倒影。",
      ["age_chron"]: "老苍鹭在冬日的巢边静卧而去。",
    },
  };
  $SETTLER_LEAVE_NAMED = {
    ["流浪乌龟"]: {
      ["starve"]: "{nickname}找不到食物，缩进壳里，慢慢爬离了池塘。",
      ["age"]: "年迈的{nickname}在一个清晨悄然离去，水面恢复了平静。",
    },
    ["螃蟹"]: {
      ["starve"]:
        "{nickname}翻遍水底也找不到足够的食物，拖着空空的壳，爬出了池塘。",
      ["age"]:
        "年老的{nickname}在一个秋日里慢慢爬到岸边，缩进石缝，再也没有出来。",
      ["starve_chron"]: "{nickname}找不到食物，拖着空壳爬出了池塘。",
      ["age_chron"]: "年老的{nickname}在一个秋日里缩进石缝，再也没有出来。",
    },
    ["水蛇"]: {
      ["starve"]:
        "{nickname}守了多日，再找不到足够的猎物，终于滑入芦苇深处，再也没有盘回来。",
      ["age"]:
        "{nickname}在一个清晨缓缓滑向岸边，钻进草丛，池塘失去了它最安静的住客。",
      ["starve_chron"]: "{nickname}找不到猎物，滑入了芦苇深处。",
      ["age_chron"]:
        "{nickname}在某个清晨离去，池塘的水面再也不见那道细长的波纹。",
    },
    ["野鸭"]: {
      ["starve"]: [
        "{nickname}在水面停了很久，把喙埋进翅膀又抽出来。然后它蹬水，拍翅，从池塘上空飞了过去。没再落下来。",
        "水面最后一圈涟漪从{nickname}脚下散开。它飞起来的时候，翅膀拍得比平时慢，但方向没犹豫。池塘的倒影里，那团褐色越来越小。",
      ],
      ["age"]:
        "年老的{nickname}在一个秋日悄然离群，独自飞向南方，再也没有回来。",
      ["age_chron"]: "年老的{nickname}在秋日离群南飞，再也没有回来。",
    },
    ["翠鸟"]: {
      ["starve"]:
        "{nickname}在枝头等了许久。水里再也没有合适的鱼影浮上，它终于飞走了，枯枝上空出一截。",
      ["age"]:
        "{nickname}的羽毛不如从前蓝了。一个清晨，它最后一次从枯枝上俯冲入水，然后飞向远方，没有再回来。",
      ["starve_chron"]: "{nickname}飞走了，枯枝上空了一截。",
      ["age_chron"]: "年老的{nickname}最后一次俯冲入水，飞向了远方。",
    },
    ["苍鹭"]: {
      ["starve"]:
        "浅水里的鱼越来越少了。{nickname}在岸边站了一整天，终于展开宽大的翅膀，朝远方飞去。",
      ["age"]:
        "年老的{nickname}动作越来越慢。某个冬日它蜷缩在巢边，天亮时已经不动了。水面上再没有那个从容的倒影。",
      ["starve_chron"]: "{nickname}离开了，浅水里再也看不到那个安静的倒影。",
      ["age_chron"]: "年老的{nickname}在冬日的巢边静卧而去。",
    },
  };
  $LONGEVITY_LEAVE_TEXT = {
    ["翠鸟"]: [
      "那道蓝影最后一次扎进水里，力道比年轻时轻了很多。但枯枝上它待过的痕迹，比任何一只都深。它多看了好几个春天。",
      "翠鸟飞走那天，羽尖的蓝已经淡得发白。它在枝头多停了一会儿，比所有的同类都停得久。池塘留了它很久。",
      "枯枝空出来的时候，上面有一层薄薄的旧羽屑。它在风里站过的日子，比其他翠鸟多了整整一段。",
    ],
    ["苍鹭"]: [
      "浅水处那双细腿站了太久，水底的泥里踩出了一对深坑。它走的时候，那对坑还在。比其他苍鹭多守了好几个雨季。",
      "苇丛里的苍鹭收起长腿，最后一次从水面滑过。影子拖得很长，比其他影子都长。池塘的水位记得它。",
      "老苍鹭单腿立到暮色尽头才展翅。这一片浅滩，它比任何一只都熟悉，也比任何一只都待得久。风来的时候，它才松开。",
    ],
    ["水蛇"]: [
      "石缝里的鳞光滑过最后一圈，比记忆里慢了太多。它比其他水蛇多蜕了好几次皮，池塘的水温它最清楚。",
      "芦苇根上缠过的痕迹松开了。那条水蛇在走之前，比同类多盘了几个冬天。水面最后一道信子波纹，散得很慢。",
      "老水蛇从石缝探出头，看了池塘最后一眼。它认得这里比任何一条都久，游过的每一条水道都刻在鳞片上。",
    ],
    ["流浪乌龟"]: [
      "石头上那只壳晒过的太阳，比所有的壳都多。它最后一次趴下时，光斑挪得很慢。池塘给了它多出来的年份。",
      "老龟从石头上慢慢滑进水里，动作比从前轻了很多。它在池塘的日子里，比同类多出了好几轮春秋。壳上的纹路装满了。",
      "年迈的流浪乌龟在一个清晨沉入水底，再也没有浮上来。但它趴过的石头，印子比任何一只都深。",
    ],
    ["野鸭"]: [
      "水面最后一道涟漪从老野鸭身下荡开。它比其他鸭子多浮了好几个冬天。池塘的倒影里，它的位置空得最慢。",
      "野鸭最后一次把头埋进翅膀，埋的还是那一侧。它在这片水面漂过的日子，比别的鸭子都长出一截。风推了它很久才离开。",
      "老野鸭从水面起飞时，水花溅得比从前大。它多看了几轮池塘的冰融，走的时候水还是暖的。",
    ],
    ["螃蟹"]: [
      "岸边洞口那只螯最后举了一下，比从前慢。它在沙地上横行过的年份，比其他螃蟹都多。步足孔从密到疏，走了很长的路。",
      "老螃蟹退回洞穴，再也没有横着出来。它的螯接过的晨光，比任何一只都多。潮线上那排孔，有一行特别深。",
      "沙地上多了一个不再打开的洞口。那只螃蟹比其他同类多蜕了好几轮壳，旧壳还散在岸边各处。池塘的泥沙记得它。",
    ],
  };
  $LONGEVITY_LEAVE_TEXT_NAMED = {
    ["翠鸟"]: $_named_versions(at($LONGEVITY_LEAVE_TEXT, "翠鸟"), [
      ["那道蓝影", "{nickname}"],
      ["翠鸟", "{nickname}"],
      ["它在风里", "{nickname}在风里"],
    ]),
    ["苍鹭"]: $_named_versions(at($LONGEVITY_LEAVE_TEXT, "苍鹭"), [
      ["它走的时候", "{nickname}走的时候"],
      ["苇丛里的苍鹭", "苇丛里的{nickname}"],
      ["老苍鹭", "年老的{nickname}"],
    ]),
    ["水蛇"]: $_named_versions(at($LONGEVITY_LEAVE_TEXT, "水蛇"), [
      ["石缝里的鳞光", "{nickname}的鳞光"],
      ["那条水蛇", "{nickname}"],
      ["老水蛇", "年老的{nickname}"],
    ]),
    ["流浪乌龟"]: $_named_versions(at($LONGEVITY_LEAVE_TEXT, "流浪乌龟"), [
      ["石头上那只壳", "石头上{nickname}的壳"],
      ["老龟", "年老的{nickname}"],
      ["年迈的流浪乌龟", "年迈的{nickname}"],
    ]),
    ["野鸭"]: $_named_versions(at($LONGEVITY_LEAVE_TEXT, "野鸭"), [
      ["老野鸭", "{nickname}"],
      ["野鸭", "{nickname}"],
      ["老野鸭", "年老的{nickname}"],
    ]),
    ["螃蟹"]: $_named_versions(at($LONGEVITY_LEAVE_TEXT, "螃蟹"), [
      ["岸边洞口那只螯", "岸边洞口{nickname}的螯"],
      ["老螃蟹", "年老的{nickname}"],
      ["那只螃蟹", "{nickname}"],
    ]),
  };
  $SETTLER_RETURN_TEXT = {
    ["翠鸟"]: [
      "{nickname}落在旧枝上，偏头看了看水面。那道蓝影比记忆中轻了些。",
      "枯枝颤了一下。{nickname}甩掉羽尖的水，嘴里叼着什么在扭动。",
      "{nickname}又站在那个位置了。风从同一个方向来，羽被吹起的角度和从前一样。",
      "蓝影落在枯枝上。那根枝，它站过的。",
    ],
    ["苍鹭"]: [
      "{nickname}单腿立在浅水处，喙慢慢低下去。还是那个位置，还是那么慢。",
      "水面没过{nickname}的细腿，不深不浅。它定住不动，像从没离开过。",
      "{nickname}从苇丛后探出头，颈子弯出熟悉的弧度。水里的影子长长地拖在后面。",
      "浅水边多了道长腿的影子。它还在老地方等着。",
    ],
    ["水蛇"]: [
      "{nickname}从石缝里探出半个头，吐信子的节奏和从前一样。",
      "水面划开一道细纹。{nickname}游过的路径，和记忆里那条分毫不差。",
      "{nickname}缠上那根旧水草，一圈一圈绕上去。力道很轻，很熟。",
      "石缝深处有什么滑了出来。水纹荡开的形状，有些眼熟。",
    ],
    ["流浪乌龟"]: [
      "{nickname}爬上那块石头，四只脚找到旧日的凹陷。刚好扣进去。",
      "那块石头上又多了个壳。{nickname}伸长脖子，朝向去年晒背的方向。",
      "{nickname}趴下的时候，石头上的老印子还在。壳沿对得很齐。",
      "石头上壳的影子又出现了。四只脚撑在旧坑里，一动不动。",
    ],
    ["野鸭"]: [
      "{nickname}落水的弧度还是那样，胸先着，溅起一小圈水花。",
      "水面浮起几道涟漪。{nickname}把喙埋进翅膀，埋的那一侧没变过。",
      "{nickname}带着一串水痕游过来，转弯的位置和去年一模一样。",
      "水面多了几圈波纹，聚集的位置很熟悉。",
    ],
    ["螃蟹"]: [
      "{nickname}横着走过那片泥沙，步足踩出的孔和旧孔叠在一起。",
      "岸边那个洞口有动静。{nickname}侧身挤出来，大小还是刚好。",
      "{nickname}举着螯在水边停了一下，然后横着滑进水里。路线没变。",
      "沙地上多了一行浅孔，孔距很熟悉。",
    ],
  };
  $SETTLER_DESCENDANT_TEXT = {
    ["翠鸟"]: [
      "新来的蓝影扎水的动作很快，但离水时溅起的水花多了些。羽色淡了一点。",
      "枯枝上站着一只翠鸟，偏头的角度像极了从前那道影子。只是爪尖攥得还不够紧。",
      "那道蓝影在枝头调整了几次才站稳。身形瘦些，眼里的东西还新鲜。",
    ],
    ["苍鹭"]: [
      "浅水处的细腿还有些晃，定住不动的时间短了些。颈子弯得不够深。",
      "苇丛后的那道灰影等了一会儿就动了。太急了，水下的鱼还在观察。",
      "单腿站立的姿势学得很像，只是换腿太勤了些。风来的时候，羽还没学会保持不动。",
    ],
    ["水蛇"]: [
      "从石缝钻出的那截身子，鳞片亮得过分。游过水草时绕错了方向，又退回来。",
      "吐信子的频率快了些。水底的路线大致是对的，但在某处犹豫了一下。",
      "缠上旧水草的姿势很接近了，只是圈数多绕了一道。力道还有些试探。",
    ],
    ["流浪乌龟"]: [
      "爬上石头花了更长时间，壳的边缘还没磨圆。趴下时，和旧印子之间有条细缝。",
      "那块石头上多了个壳，比记忆里的小一圈。伸长脖子的角度不够，还在找。",
      "四只脚在石头上试了几处才停住。旧坑还在，只是壳还填不满。",
    ],
    ["野鸭"]: [
      "落水的声响比从前大了些。胸着水面的时候，翅膀没收到位。",
      "水面浮起的涟漪还是那样的圈数，只是把喙埋进翅膀时，埋错了方向。",
      "转弯时水痕断了一下。弧度还在学，尾巴翘得太高了。",
    ],
    ["螃蟹"]: [
      "步足踩出的孔和旧孔挨得很近，但没完全叠上。横着走的速度快了些。",
      "从洞口侧身挤出来时卡了一下。壳还太新，边缘太齐。",
      "举螯的姿势是对了，但停在水边的瞬间不够长。入水时水花太大了些。",
    ],
  };
  $SETTLER_RETURN_NOTES_NAMED = [
    "第{day}天，{nickname}重新出现在池塘。",
    "第{day}天，{nickname}的身影又落回了老地方。",
  ];
  $SETTLER_RETURN_NOTE_UNNAMED = "第{day}天，它回来了。";
  $SETTLER_DESCENDANT_NOTES = [
    "新来的那位，有些像{ancestor}。",
    "它的动作里，藏着另一只的影子。",
    "池塘认得这个轮廓。只是细节还不对。",
  ];
  $KINGFISHER_HIT = [
    "翠鸟俯冲入水，叼出一条鲫鱼，鱼尾在它喙里甩了几下便不再动了。",
    "水面炸开一圈水花，翠鸟衔着鱼回到枝头，仰头将鱼顺进喉咙。",
    "翠鸟从芦苇秆上弹射出去，翅膀收拢，像一颗蓝石子砸进水里。出水时喙间已经夹着一条扭动的银光。",
    "它盘旋了半圈，锁定目标，俯冲的弧线划破水面。溅起的碎光还没落下，翠鸟已经叼着鱼冲回半空。",
    "冬日的水面格外安静。翠鸟从枯枝上无声地坠下去，破开薄冰，衔出一条鲫鱼。冰碴挂在它喙边，闪着冷光。",
  ];
  $KINGFISHER_HIT_PANGPI = [
    "翠鸟扎进浅水，叼出一条细小的银光。鳑鲏太小了，在它喙里只挣扎了一下就被仰头顺进喉咙。",
    "一道蓝影从枝头弹射出去，水面溅起一小朵水花。翠鸟衔着一条鳑鲏冲回半空，小鱼尾巴在喙边甩了几下就不动了。",
    "翠鸟盯的是浅水那片银光。它俯冲下去，鳑鲏群四散开来，但还是有一条慢了。翠鸟叼着它，水珠从喙边滴落。",
    "枯枝上的翠鸟偏了偏头，锁定目标。它垂直扎下去，从鳑鲏群里精准地叼走一条。鱼群重新聚拢时，已经少了一个。",
    "翠鸟从芦苇秆上弹出去，贴着水面掠过。喙尖点了一下水，一条鳑鲏被夹出水面，银鳞在光里闪了一下就灭了。",
  ];
  $KINGFISHER_MISS = [
    "翠鸟俯冲入水，溅起一片碎光。它窜回枝头时喙里空空，水珠顺着羽毛往下滴。水面下的影子们又赢了。",
    "它扑了个空。水花散去，翠鸟抖掉羽上的水，重新盯住水面。枯枝上安静了很久，没有第二次俯冲。",
    "翠鸟扎进水里，过了比平时更久的一瞬才出来。嘴里什么都没有。它飞回枝头，缩着脖子，像在生闷气。",
    "犹豫太久了。翠鸟在枝头偏了偏头，又偏了偏头，鱼影趁机沉进了深水。它收紧爪子，没有追。",
    "水太浑了。翠鸟看不清底下的影子，俯冲了一次，空着回来。它在枝头站了很久，没有再试。",
  ];
  $KINGFISHER_MISS_PANGPI = [
    "翠鸟扎下去，鳑鲏群瞬间炸开，碎银似的散向四面八方。它喙里空空地窜出水面，停在枝头，偏了偏头，像是没算准。",
    "那条鳑鲏太小了。翠鸟的喙尖擦着它的尾巴滑了过去，小鱼一扭，钻进水草丛里不见了。水面只剩一圈渐渐散开的涟漪。",
    "翠鸟俯冲的角度对了，但鳑鲏群已经换了方向。它刺入水里的时候，那团银光刚好从它喙边溜走，快得像事先排练过。",
    "水花溅起，翠鸟冲回枝头。喙里什么都没有。浅水区那团银光重新聚拢，少了一条——不，没少，全都还在。",
    "翠鸟在枝头偏了好几次头，终于锁定一条。它弹出去，扎进水里——但鳑鲏先它一瞬转了弯。喙尖只夹住了一嘴水。",
  ];
  $KINGFISHER_WINTER_DAILY = [
    "冰面只裂开几道细口。翠鸟立在最低的枯枝上，盯着那道缝。蓝羽在灰白的天光里，是唯一还亮着的颜色。",
    "扎进水里的声音很轻。碎冰跟着溅起来，叮叮地落回去。喙里是空的。",
    "它甩掉头上的水，重新盯住水面。枯枝上的冰屑被爪尖蹭掉了几粒。",
    "水下的鱼游得慢。翠鸟等了很久，终于弹出去。一道蓝影划开薄雾，水面破了个小洞，又合上了。",
    "光斜斜地照过来，冰面泛着冷白。翠鸟还在枯枝上。影子拉得很长，一动不动。",
  ];
  $KINGFISHER_WINTER_HUNGRY = [
    "已经是第三次扎进水里了。每次上来，喙都是空的。水珠从羽尖滑落，它抖了一下。",
    "翠鸟盯着水下，身体微微前倾。没弹出去。那片水底下什么都没有。",
    "蓝羽不再亮了。胸脯的起伏变慢，爪尖攥紧枯枝的力度轻了。水面没有破。",
    "它在枝上停了很久。天光从灰白变成灰蓝，它还在那里。喙缝间呼出的白气越来越薄。",
    "最后一次扎水，力道明显轻了。水花没溅多高，它钻出来的时候，翅膀拍得吃力。枯枝上空了一截。",
  ];
  $KINGFISHER_WINTER_CRITICAL = [
    "冰缝缩得更窄了。翠鸟偏着头，用一只眼睛看水下。看了很久，没动。",
    "它试着弹出去，落在冰面上。爪尖在冰上刮出几道浅痕，没站住，又飞回枝头。翅膀打开的时候，有几根羽枝散开了。",
    "水底有东西闪了一下。翠鸟扎下去，撞在冰沿上。碎冰掉进水里，它扑腾了几下才上来。什么都没叼到。",
    "胸脯的起伏快了一阵，又慢下去。它把喙埋进胸前的羽毛里，只露出一只眼睛。那只眼睛还盯着水面。",
    "光快没了。翠鸟从枯枝上滑下去，飞得很低。翅膀尖扫过冰面，留下一道细细的痕迹。",
  ];
  $KINGFISHER_WINTER_LEAVE = [
    "枯枝空了。冰面上有几粒碎冰，是爪尖蹬掉的。",
    "风把雪屑吹进那道冰缝里。水下的鱼影子晃了一下，又沉下去了。",
    "翠鸟飞过池塘上空，蓝羽在灰白的天光里闪了最后一下。没回头。",
    "冰面重新封紧。枯枝上积了一层薄雪。什么也没来过一样。",
    "池塘在等。等冰裂，等光回来。但那个蓝影不会回来了。",
  ];
  $KINGFISHER_WINTER_DAILY_NAMED = $_named_versions($KINGFISHER_WINTER_DAILY, [
    ["翠鸟", "{nickname}"],
    ["扎进水里", "{nickname}扎进水里"],
    ["它甩掉", "{nickname}甩掉"],
    ["翠鸟", "{nickname}"],
    ["翠鸟", "{nickname}"],
  ]);
  $KINGFISHER_WINTER_HUNGRY_NAMED = $_named_versions(
    $KINGFISHER_WINTER_HUNGRY,
    [
      ["已经是", "{nickname}已经是"],
      ["翠鸟", "{nickname}"],
      ["蓝羽不再亮了", "{nickname}的蓝羽不再亮了"],
      ["它在枝上", "{nickname}在枝上"],
      ["最后一次扎水", "{nickname}最后一次扎水"],
    ],
  );
  $KINGFISHER_WINTER_CRITICAL_NAMED = $_named_versions(
    $KINGFISHER_WINTER_CRITICAL,
    [
      ["翠鸟", "{nickname}"],
      ["它试着", "{nickname}试着"],
      ["翠鸟", "{nickname}"],
      ["它把喙", "{nickname}把喙"],
      ["翠鸟", "{nickname}"],
    ],
  );
  $KINGFISHER_WINTER_LEAVE_NAMED = [
    "枯枝空了。冰面上有几粒碎冰，是{nickname}的爪尖蹬掉的。",
    "风把雪屑吹进那道冰缝里。水下的鱼影子晃了一下，又沉下去了。{nickname}已经不在枝头。",
    "{nickname}飞过池塘上空，蓝羽在灰白的天光里闪了最后一下。没回头。",
    "冰面重新封紧。枯枝上积了一层薄雪。像{nickname}从未来过一样。",
    "池塘在等。等冰裂，等光回来。但{nickname}不会回来了。",
  ];
  $HERON_HIT = [
    "苍鹭在浅水里站成了一截枯木。很久。然后长喙刺下去，水面炸开，一条泥鳅被夹了出来。",
    "它慢慢在岸边走动，长腿抬得极缓。突然停住，颈子绷成弓，喙入水中——一条鲫鱼被横着衔了出来。",
    "黄昏的光里，苍鹭站在深水与浅水的交界处，一动不动。出击只有一次。水花溅起，鱼已经在它喙里了。",
    "苍鹭换了一个位置，又换了一个位置。第三个位置它只等了一小会儿，长喙就扎进了水里，叼起一条扭动的泥鳅。",
    "晨光刚照到水面，苍鹭已经站在浅水里了。它的影子很长。鱼游进影子里的时候，被喙钉住了。",
  ];
  $HERON_HIT_GRASS_CARP = [
    "苍鹭在浅水边等了很久。一条草鱼游到近水面啃浮萍，苍鹭的长喙猛地刺下去——水花炸开，草鱼沉重地甩着尾巴，苍鹭费了很大劲才把它夹稳。",
    "苍鹭刺中了一条草鱼，但鱼太大了。它在喙里翻腾，搅起一团浑雾。苍鹭仰头调整了好几次，才把鱼顺进喉咙，脖子上鼓着一个慢慢下移的包。",
    "草鱼拱翻浮萍的动静暴露了位置。苍鹭慢慢走过去，长腿抬得很高，每一步都轻得没有声音。喙刺入水，一条青灰色的宽背被横着夹了出来。",
    "水面搅浑了。苍鹭在浑水里和一条草鱼角力，翅膀张开保持平衡。过了很久，它终于把鱼拖上岸边的浅滩。",
  ];
  $HERON_MISS = [
    "苍鹭在浅水里站了很久，长喙始终没有刺下去。水底的影子们今天格外警觉，没有一条游进它的射程。",
    "它出击了。水花溅起，喙里只有一嘴水草。苍鹭甩甩头，把水草从喙上抖掉，重新摆好姿势。",
    "苍鹭的长喙刺入水中，激起一圈碎光。什么也没夹到。它慢慢收回脖子，往旁边挪了一步，重新开始等。",
    "一条鱼从它腿边擦过，太近了，苍鹭来不及调整角度。它低头刺下去，喙尖碰到的是泥。鱼已经游远了。",
    "苍鹭换了一个位置，又换了一个。每次都觉得更近了一点，但每次出击都是空的。黄昏的光里，它还在换位置。",
  ];
  $HERON_MISS_GRASS_CARP = [
    "苍鹭刺中了那条草鱼，但鱼太重了。它在喙里剧烈翻腾，甩起一片浑水，从喙缝里滑了出去。苍鹭站在原地，长喙上滴着泥水。",
    "草鱼拱翻浮萍的动静暴露了位置。苍鹭出击——但浮萍遮住了视线，喙刺偏了。草鱼受惊，尾巴猛甩，一团浑雾把它藏了起来。",
    "苍鹭的长喙刺入浑水，碰到了一片滑硬的鳞。然后脱了。草鱼从喙边挤过去，宽尾扫过苍鹭的腿，潜入深处。浑水很久才散。",
    "浑水里什么也看不清。苍鹭刺了两次，两次都是空的。草鱼在浑雾里换了方向，等水清了，它已经在对岸的浮萍底下。",
    "苍鹭在浅水边等了很久，终于等到一条草鱼游近。它刺下去——太早了。喙尖入水时草鱼还没到位，等喙到的时候鱼已经退了。",
  ];
  $KINGFISHER_HIT_NAMED = $_named_versions($KINGFISHER_HIT, [
    ["翠鸟", "{nickname}"],
    ["翠鸟", "{nickname}"],
    ["翠鸟", "{nickname}"],
    ["它盘旋", "{nickname}盘旋"],
    ["翠鸟", "{nickname}"],
  ]);
  $KINGFISHER_HIT_PANGPI_NAMED = $_named_versions($KINGFISHER_HIT_PANGPI, [
    ["翠鸟", "{nickname}"],
    ["翠鸟", "{nickname}"],
    ["翠鸟", "{nickname}"],
    ["枯枝上的翠鸟", "枯枝上的{nickname}"],
    ["翠鸟", "{nickname}"],
  ]);
  $KINGFISHER_MISS_NAMED = $_named_versions($KINGFISHER_MISS, [
    ["翠鸟", "{nickname}"],
    ["它扑", "{nickname}扑"],
    ["翠鸟", "{nickname}"],
    ["翠鸟", "{nickname}"],
    ["翠鸟", "{nickname}"],
  ]);
  $KINGFISHER_MISS_PANGPI_NAMED = $_named_versions($KINGFISHER_MISS_PANGPI, [
    ["翠鸟", "{nickname}"],
    ["翠鸟", "{nickname}"],
    ["翠鸟", "{nickname}"],
    ["翠鸟", "{nickname}"],
    ["翠鸟", "{nickname}"],
  ]);
  $HERON_HIT_NAMED = $_named_versions($HERON_HIT, [
    ["苍鹭", "{nickname}"],
    ["它慢慢", "{nickname}慢慢"],
    ["苍鹭", "{nickname}"],
    ["苍鹭", "{nickname}"],
    ["苍鹭", "{nickname}"],
  ]);
  $HERON_HIT_GRASS_CARP_NAMED = $_named_versions($HERON_HIT_GRASS_CARP, [
    ["苍鹭", "{nickname}"],
    ["苍鹭", "{nickname}"],
    ["苍鹭", "{nickname}"],
    ["苍鹭", "{nickname}"],
  ]);
  $HERON_MISS_NAMED = $_named_versions($HERON_MISS, [
    ["苍鹭", "{nickname}"],
    ["它出击", "{nickname}出击"],
    ["苍鹭", "{nickname}"],
    ["苍鹭", "{nickname}"],
    ["苍鹭", "{nickname}"],
  ]);
  $HERON_MISS_GRASS_CARP_NAMED = $_named_versions($HERON_MISS_GRASS_CARP, [
    ["苍鹭", "{nickname}"],
    ["苍鹭", "{nickname}"],
    ["苍鹭", "{nickname}"],
    ["苍鹭", "{nickname}"],
    ["苍鹭", "{nickname}"],
  ]);
  $SETTLER_BREED = {
    ["翠鸟"]: [
      "枯枝上的巢里多了一枚蛋，白得像小颗的卵石。翠鸟伏在上面，蓝羽毛把蛋盖得严严实实。",
      "蛋壳裂了一道缝。从缝里探出一张嫩黄的喙，张了一下，又缩回去。翠鸟歪着头看。",
      "一个毛茸茸的脑袋从巢沿探出来，喙还是灰的，还没有长出它父母那样的蓝。",
    ],
    ["苍鹭"]: [
      "苍鹭伏在巢上，长颈缩在肩膀里。巢里的蛋被它的体温捂着，在晨光中微微发暖。",
      "一只灰绒绒的幼鸟从巢里站起来，腿太长了，站不稳，晃了两下又跌坐回去。",
      "幼鸟笨拙地展开翅膀，翅膀太大了，它不知道该往哪里放。苍鹭站在旁边，没有帮忙。",
    ],
    ["野鸭"]: [
      "母鸭从巢上起身，底下露出一枚淡青色的蛋。她用喙轻轻拨了拨，又重新伏上去。",
      "小鸭从巢里跌出来，毛茸茸的一团，落在水面上像一小片浮萍。它划了两下蹼，稳住了。",
      "母鸭在前面游，身后跟着一只小鸭。小鸭的蹼太小了，划得水面轻轻发颤。",
    ],
    ["流浪乌龟"]: [
      "乌龟在岸边沙地上刨了一个坑。它把蛋产进去，再用后腿把沙拨回去，拍平。",
      "沙面上有什么在拱。一小块沙塌下去，一只小龟爬出来，壳还是软的，身上沾满沙粒。",
      "一只小龟朝着水面的方向爬去，爬得很慢。水面的光映在它湿漉漉的壳上，壳还没变硬。",
    ],
    ["螃蟹"]: [
      "母蟹翻过身，腹部的甲片张开，露出一团密密麻麻的卵。她用钳子轻轻拨动，让水流冲洗卵团。",
      "卵团散开了。一只透明的小蟹从卵里挣脱出来，在水里浮浮沉沉，细得像沙子。",
      "小蟹沉到水底，找了一块小石头，缩在底下。它还太小，还举不起钳子。",
    ],
    ["水蛇"]: [
      "芦苇丛深处，水蛇产下一枚软壳的卵，粘在枯茎的根部。卵在湿泥里微微发亮。",
      "一枚卵破了。一条细小的水蛇探出头来，吐了吐信子，慢慢滑进浅水里。",
      "一条幼蛇盘在芦苇根部，鳞片还是浅灰色的。它缩成一团，头尾分不清。",
    ],
  };
  $SETTLER_GROWN = {
    ["翠鸟"]: [
      "小翠鸟从枯枝上探出身子，盯了水面很久。它终于俯冲下去——扑了个空，水花溅了一脸。它抖抖羽毛，又飞回枝头。",
      "它第一次叼着一条鲫鱼飞回枝头，鱼太小了，但小翠鸟仰头的姿势跟它父母一模一样。",
      "小翠鸟的喙从灰色变成了黑色。它在枝头整理羽毛，蓝光在翅膀上第一次闪了出来。",
      "它不再回巢过夜了。自己在另一根枯枝上停了一整晚，晨光里，羽毛上凝着细密的露水。",
      "那只幼鸟已经分不出是哪一只了。它蹲在枝头，像一滴蓝墨水滴在枯木上，安静，从容。",
    ],
    ["苍鹭"]: [
      "小苍鹭站在浅水里，第一次独自等待。它站了很久，长喙刺下去——只刺起一嘴水草。它甩甩头，又重新摆好姿势。",
      "幼鸟的灰绒褪尽了，换上一身白灰的羽毛。它在岸边慢慢走动，长腿抬得跟成鸟一样缓。",
      "小苍鹭第一次叼起一条泥鳅，泥鳅扭了太久，差点从喙里滑掉。它仰头吞下，站得更直了。",
      "它不再跟在成鸟后面。自己在池塘的另一头巡视，影子倒映在水里，已经是一副完整的苍鹭轮廓。",
      "那只苍鹭站在浅水里，长颈微曲，一动不动。没有人再能分出它是哪一年来的了。",
    ],
    ["野鸭"]: [
      "小鸭的绒毛褪了，换上一身褐色的羽毛。它第一次独自下水，没有跟在母鸭后面。",
      "幼鸭拍打翅膀，在水面上踩出一长串水花。它飞起来了——只离水半尺，又落回去。但它飞起来了。",
      "小鸭的颈上冒出了第一片绿斑，在光里闪了一下。它学着公鸭的样子，昂起头游过水面。",
      "它开始自己在芦苇丛边找食，把头埋进水里，尾巴朝天翘起，跟成鸟一模一样的姿势。",
      "那群小鸭已经分不出了。它们并排游着，颈子一前一后地摆动，身后两道波纹渐渐合成一片。",
    ],
    ["流浪乌龟"]: [
      "小龟的壳变硬了。它在水底慢慢爬过一块石头，壳擦过石面，发出一声轻响——不再是软的。",
      [
        "小龟第一次爬上那块半露出水面的石头，脖子伸得老长，学着大龟的样子晒太阳。",
        [],
        $SUNLIGHT_WEATHERS,
      ],
      "它在水底找到一片水藻，自己啃了起来。石面上多了一小块干净的灰白。",
      "那只小龟不再躲进石缝里了。它在水底慢慢爬过，身后扬起一小片泥沙，像一个微型的犁。",
      "乌龟趴在那块老石头上，壳上的纹路已经深了一层。谁也记不清它是什么时候从沙坑里爬出来的了。",
    ],
    ["螃蟹"]: [
      "小蟹的钳子长到能夹断水草了。它从石缝里横着挪出来，第一次没有倒退着弹回去。",
      "幼蟹翻开一块小石头，底下的淤泥露出来。它在泥里翻找了一会儿，钳子夹起一小团碎屑。",
      "小蟹蜕了壳。旧壳漂在水里，透明，完整，像一只鬼魂螃蟹。新壳的钳子挥了挥，更有力了。",
      "它不再需要躲着鲫鱼。当一条鲫鱼凑太近，小蟹举起钳子，虚张声势——鲫鱼扭身游开了。",
      "螃蟹在水底横着走，大钳子拖在身后。它翻石头、挖泥、吐泡泡，跟当年那只从浑水里爬出来的大蟹一模一样。",
    ],
    ["水蛇"]: [
      "幼蛇第一次独自滑入水中，细长的身体切开水面，留下一道浅浅的波纹。它游到对岸，又游回来。",
      "小蛇在芦苇丛里蜕了第一次皮，半透明的蛇蜕挂在枯茎上轻轻晃动。它的鳞片变深了一层。",
      "它第一次盯住了猎物。一只青蛙从面前跳过，幼蛇出击——慢了。青蛙逃开了。小蛇收回身子，重新盘好。",
      [
        "幼蛇不再盘在芦苇根部了。它在岸边一块石头上摊开身体，鳞片晒得发亮。",
        [],
        $SUNLIGHT_WEATHERS,
      ],
      "水蛇悄无声息地游过水面，头探向岸边，又慢慢收回去。没有人再能分出它是哪一年破壳的了。",
    ],
  };
  $SETTLER_GROWN_NAMED = {
    ["翠鸟"]: $_named_versions(at($SETTLER_GROWN, "翠鸟"), [
      ["小翠鸟", "{nickname}"],
      ["它第一次", "{nickname}第一次"],
      ["小翠鸟", "{nickname}"],
      ["它不再", "{nickname}不再"],
      ["那只幼鸟", "{nickname}"],
    ]),
    ["苍鹭"]: $_named_versions(at($SETTLER_GROWN, "苍鹭"), [
      ["小苍鹭", "{nickname}"],
      ["幼鸟", "{nickname}"],
      ["小苍鹭", "{nickname}"],
      ["它不再", "{nickname}不再"],
      ["那只苍鹭", "{nickname}"],
    ]),
    ["野鸭"]: $_named_versions(at($SETTLER_GROWN, "野鸭"), [
      ["小鸭", "{nickname}"],
      ["幼鸭", "{nickname}"],
      ["小鸭", "{nickname}"],
      ["它开始", "{nickname}开始"],
      null,
    ]),
    ["流浪乌龟"]: $_named_versions(at($SETTLER_GROWN, "流浪乌龟"), [
      ["小龟", "{nickname}"],
      ["小龟", "{nickname}"],
      ["它在水底", "{nickname}在水底"],
      ["那只小龟", "{nickname}"],
      ["乌龟", "{nickname}"],
    ]),
    ["螃蟹"]: $_named_versions(at($SETTLER_GROWN, "螃蟹"), [
      ["小蟹", "{nickname}"],
      ["幼蟹", "{nickname}"],
      ["小蟹", "{nickname}"],
      ["它不再", "{nickname}不再"],
      ["螃蟹", "{nickname}"],
    ]),
    ["水蛇"]: $_named_versions(at($SETTLER_GROWN, "水蛇"), [
      ["幼蛇", "{nickname}"],
      ["小蛇", "{nickname}"],
      ["它第一次", "{nickname}第一次"],
      ["幼蛇", "{nickname}"],
      ["水蛇", "{nickname}"],
    ]),
  };
  $TURTLE_WAKE_TEXT = [
    [
      "乌龟从淤泥里探出头来，壳上还沾着泥。它慢吞吞爬向有阳光的浅水，冬眠结束了。",
      [],
      $SUNLIGHT_WEATHERS,
    ],
    "乌龟从淤泥里探出头来，壳上还沾着泥。它慢吞吞爬回浅水，冬眠结束了。",
  ];
  $TURTLE_WAKE_TEXT_NAMED = $_named_versions($TURTLE_WAKE_TEXT, [
    ["乌龟", "{nickname}"],
    ["乌龟", "{nickname}"],
  ]);
  $SETTLER_HIBERNATE_TEXT = {
    ["水蛇"]: ["水蛇缓缓盘紧身体，钻进芦苇根部的枯叶堆里，一动不动。"],
    ["流浪乌龟"]: [
      "乌龟缩进壳里，慢慢沉到水底的淤泥中。它不吃也不动，把整个冬天睡了过去。",
    ],
  };
  $SETTLER_HIBERNATE_TEXT_NAMED = {
    ["水蛇"]: [
      "{nickname}缓缓盘紧身体，钻进芦苇根部的枯叶堆里，一动不动。",
      "石缝深处，{nickname}盘成紧紧的一团。信子最后一次探出来，碰到自己的鳞片，然后停住了。",
      "{nickname}滑进芦苇根最密的那一处，身子一圈圈松下来。水面最后一道细纹也散了。",
    ],
    ["流浪乌龟"]: [
      "{nickname}缩进壳里，慢慢沉到水底的淤泥中。它不吃也不动，把整个冬天睡了过去。",
      "水底的淤泥翻起一小团浑浊。{nickname}把四只脚收进去，壳慢慢沉到底。不动了。",
      "{nickname}缩进壳里，最后一只脚收进去的动作很慢。淤泥漫过壳沿，盖住了上面的花纹。",
    ],
  };
  $SETTLER_WAKE_TEXT = {
    ["水蛇"]: [
      "芦苇丛深处有什么在动。水蛇从枯叶堆里探出头，吐了吐信子，慢慢滑向水面。",
    ],
    ["流浪乌龟"]: $TURTLE_WAKE_TEXT,
  };
  $SETTLER_WAKE_TEXT_NAMED = {
    ["水蛇"]: [
      "芦苇丛深处有什么在动。{nickname}从枯叶堆里探出头，吐了吐信子，慢慢滑向水面。",
      "石缝里探出一截信子，颤了几下缩回去。过了一阵，{nickname}的头慢慢滑出来，鳞片碰到石沿，发出很轻的声响。",
      "芦苇根动了动。{nickname}从盘着的状态慢慢松开，一节一节滑进水里。游得很慢，像在试水温。",
    ],
    ["流浪乌龟"]: plus($TURTLE_WAKE_TEXT_NAMED, [
      "淤泥里有什么拱了一下。{nickname}的壳慢慢浮起来，四只脚从壳沿伸出来，软软地搭在水里。",
      "水底的浑浊散开，{nickname}伸长脖子，嘴巴张开合了几下。光打回它壳上的时候，它眨了眨眼。",
    ]),
  };
  $SETTLER_HIBERNATE_CHRON = {
    ["水蛇"]: "水蛇钻进芦苇根部，开始冬眠。",
    ["流浪乌龟"]: "乌龟潜入水底淤泥，开始冬眠。",
  };
  $SETTLER_HIBERNATE_CHRON_NAMED = {
    ["水蛇"]: "{nickname}钻进芦苇根部，开始冬眠。",
    ["流浪乌龟"]: "{nickname}潜入水底淤泥，开始冬眠。",
  };
  $SETTLER_WAKE_CHRON = {
    ["水蛇"]: "水蛇结束冬眠，重新出没在池塘。",
    ["流浪乌龟"]: "乌龟结束冬眠，重新回到池塘。",
  };
  $SETTLER_WAKE_CHRON_NAMED = {
    ["水蛇"]: "{nickname}结束冬眠，重新出没在池塘。",
    ["流浪乌龟"]: "{nickname}结束冬眠，重新回到池塘。",
  };
  $SETTLER_BREED_CHRON = "%s 在池塘繁衍了下一代——池塘有了二代住客。";
  $SETTLER_GROWN_CHRON = "那只幼年的%s长成了，开始独自在池塘讨生活。";
  $SETTLER_GROWN_CHRON_NAMED = {
    ["翠鸟"]: [
      "{nickname}的个头够了。羽上的纹路长齐了。",
      "{nickname}不再跟在别的影子后面了。它自己就是一道完整的影子。",
    ],
    ["苍鹭"]: [
      "{nickname}的个头够了。羽上的纹路长齐了。",
      "{nickname}不再跟在别的影子后面了。它自己就是一道完整的影子。",
    ],
    ["野鸭"]: [
      "{nickname}的个头够了。羽上的纹路长齐了。",
      "{nickname}不再跟在别的影子后面了。它自己就是一道完整的影子。",
    ],
    ["水蛇"]: [
      "{nickname}的个头够了。鳞上的纹路长齐了。",
      "{nickname}不再跟在别的影子后面了。它自己就是一道完整的影子。",
    ],
    ["流浪乌龟"]: [
      "{nickname}的个头够了。壳上的纹路长齐了。",
      "{nickname}不再跟在别的影子后面了。它自己就是一道完整的影子。",
    ],
    ["螃蟹"]: [
      "{nickname}的个头够了。壳上的纹路长齐了。",
      "{nickname}不再跟在别的影子后面了。它自己就是一道完整的影子。",
    ],
  };
  $SETTLER_RESIDENT_LIMIT = 8;
  $SETTLER_WARN_LIGHT = {
    ["翠鸟"]: [
      "翠鸟在枝头偏了好几次头，盯着水面看了很久。水下的影子太少，它一直没有俯冲。",
      "翠鸟的叫声变多了，短促，尖细，像是在对水面发问。水面没有回答。",
      "它从这根枝头飞到那根枝头，又飞回来。喙里空空的，爪子在枯枝上不安地挪动。",
    ],
    ["苍鹭"]: [
      "苍鹭在浅水里站了很久，长喙始终没有刺下去。它换了一个位置，又换了一个。水底的影子太少了。",
      "苍鹭不再慢慢巡视。它走得比平时快，长腿在水里搅出声响，惊散了本就稀少的鱼影。",
      "它站在岸边，长颈伸直，望向池塘深处。收拢的翅膀轻轻抖了一下，像是在犹豫。",
    ],
    ["野鸭"]: [
      "野鸭把头埋进水里，又很快冒出来。换了一个位置，又埋进去。水下的食物在变少。",
      "母鸭在岸边来来回回地走，喙在泥里翻了几下，又抬头看看水面，又低头翻。",
      "野鸭不再悠闲地划水。它们游得很快，从池塘这头到那头，像是在找什么。",
    ],
    ["流浪乌龟"]: [
      "乌龟在水底爬了很久，石面上再也没有啃出来的那一小块灰白。它停在一块石头前，很久没动。",
      "乌龟从这块石头爬到那块石头，脖子伸得长长的。石头上只有薄薄一层苔，啃不饱。",
      "它浮上水面换气，停了很久才沉下去。不是悠闲的那种停，是累了。",
    ],
    ["螃蟹"]: [
      "螃蟹翻遍水底的石头，翻一块，停一下，再翻下一块。石头底下什么都没有了。",
      "螃蟹的钳子举着，却没有可以夹的东西。它在水底转了几圈，又回到石缝里，缩了进去。",
      "它挖了一个很浅的坑就停住了。泥沙从钳子里漏下去，螃蟹没有继续挖。",
    ],
    ["水蛇"]: [
      "水蛇在芦苇丛里盘了又散，散了又盘。猎物没有经过，它把头重新埋进身体里。",
      "水蛇滑入水中巡视了一圈，又空着回来。它在水边的石头上摊开，头搁在石沿，很久没有动。",
      "水蛇的鳞片不如以前亮了。它蜷在芦苇根部，信子吐得很慢，像是在尝空气里的味道。",
    ],
  };
  $SETTLER_WARN_HEAVY = {
    ["翠鸟"]: [
      "翠鸟站在池塘边缘的枯枝上，那根枝头离水面最远。它看着远方，翅膀微微张开又收拢。",
      "它很久没有回巢了。巢里的幼鸟在叫，翠鸟停在远处的水边，喙里什么也没有。",
      "翠鸟在枝头站了一整天。傍晚时它展开翅膀，朝远处飞了一段，又折回来。枯枝上空了一夜。",
    ],
    ["苍鹭"]: [
      "苍鹭站在池塘边缘，一只脚已经踏上了岸。它回望了一眼水面，又转回去，翅膀半张着。",
      "它衔起巢边一根枯枝，又放下了。苍鹭在巢边踱了几步，然后把长喙指向了远方的天空。",
      "苍鹭展开宽大的翅膀，飞了起来。它在池塘上空盘旋了一圈，两圈。然后朝远处飞去，没有再回头。",
    ],
    ["野鸭"]: [
      "野鸭站在岸边，头转向远方。母鸭叫了几声，声音短促。小鸭挤在她身边，不再下水。",
      "它们站在池塘边缘，翅膀不时拍打几下。水面上再没有并排游过的波纹，只有风吹的。",
      "清晨，野鸭起飞了。翅膀扇动的声音在水面上空响了很久，然后越来越远，终于听不见了。",
    ],
    ["流浪乌龟"]: [
      "乌龟爬上了岸边。它停在泥岸上，头朝着草丛的方向，一动不动，像是在判断什么。",
      "它在岸边徘徊了整整一个下午，沿着水线慢慢爬，壳上沾满干泥，始终没有回到水里。",
      "乌龟最后一次爬上那块晒了那么久的石头，停了一会儿。然后它爬下来，朝草丛深处慢慢挪去，再也没有回来。",
    ],
    ["螃蟹"]: [
      "螃蟹横着爬到池塘边缘，一只钳子搭上了岸边。它在那里停住，像是在等什么。",
      "它不再回石缝了。在水底漫无目的地横着走，吐出的气泡越来越少。",
      "螃蟹爬出了池塘。它横着爬上泥岸，身后留下一行歪歪的爪印，一直延伸到草丛深处。",
    ],
    ["水蛇"]: [
      "水蛇滑到池塘最边缘的芦苇丛里，头探向岸上。它在那里停了很久，身体慢慢展开。",
      "它不再盘踞原来的芦苇丛。水蛇游到池塘出水口的方向，那里的水流向外面的世界。",
      "水蛇缓缓滑进芦苇深处，身体在枯茎间一闪一闪，越来越远，终于看不到了。",
    ],
  };
  $SETTLER_WARN_LIGHT_NAMED = {
    ["翠鸟"]: $_named_versions(at($SETTLER_WARN_LIGHT, "翠鸟"), [
      ["翠鸟", "{nickname}"],
      ["翠鸟", "{nickname}"],
      ["它从", "{nickname}从"],
    ]),
    ["苍鹭"]: $_named_versions(at($SETTLER_WARN_LIGHT, "苍鹭"), [
      ["苍鹭", "{nickname}"],
      ["苍鹭", "{nickname}"],
      ["它站", "{nickname}站"],
    ]),
    ["野鸭"]: plus(
      $_named_versions(at($SETTLER_WARN_LIGHT, "野鸭"), [
        ["野鸭", "{nickname}"],
        null,
        null,
      ]),
      [
        "{nickname}把喙探进水里，搅了几下就抬起来。这次什么都没滤到，它往深处游了一点。",
        "水面下的{nickname}倒立了很久。尾羽翘得高高的，却总也没见它叼上来什么。",
        "{nickname}沿着池塘边绕了一圈，喙不时点进水里。每次抬起来，都是空的。",
      ],
    ),
    ["流浪乌龟"]: $_named_versions(at($SETTLER_WARN_LIGHT, "流浪乌龟"), [
      ["乌龟", "{nickname}"],
      ["乌龟", "{nickname}"],
      ["它浮", "{nickname}浮"],
    ]),
    ["螃蟹"]: $_named_versions(at($SETTLER_WARN_LIGHT, "螃蟹"), [
      ["螃蟹", "{nickname}"],
      ["螃蟹", "{nickname}"],
      ["它挖", "{nickname}挖"],
    ]),
    ["水蛇"]: $_named_versions(at($SETTLER_WARN_LIGHT, "水蛇"), [
      ["水蛇", "{nickname}"],
      ["水蛇", "{nickname}"],
      ["水蛇", "{nickname}"],
    ]),
  };
  $SETTLER_WARN_HEAVY_NAMED = {
    ["翠鸟"]: $_named_versions(at($SETTLER_WARN_HEAVY, "翠鸟"), [
      ["翠鸟", "{nickname}"],
      ["它很久", "{nickname}很久"],
      ["翠鸟", "{nickname}"],
    ]),
    ["苍鹭"]: $_named_versions(at($SETTLER_WARN_HEAVY, "苍鹭"), [
      ["苍鹭", "{nickname}"],
      ["苍鹭", "{nickname}"],
      ["苍鹭", "{nickname}"],
    ]),
    ["野鸭"]: plus(
      $_named_versions(at($SETTLER_WARN_HEAVY, "野鸭"), [
        null,
        null,
        ["野鸭", "{nickname}"],
      ]),
      [
        "{nickname}浮在水上，胸脯起伏得又浅又快。喙探进水里只湿了个尖，就再没力气伸下去了。",
        "{nickname}的羽毛贴在身上，没了从前那层油亮。它在水面漂着，风吹到哪算哪。",
        "水底有东西闪了一下。{nickname}伸了伸脖子，最终还是没把喙放进水里。",
      ],
    ),
    ["流浪乌龟"]: $_named_versions(at($SETTLER_WARN_HEAVY, "流浪乌龟"), [
      ["乌龟", "{nickname}"],
      ["它在", "{nickname}在"],
      ["乌龟", "{nickname}"],
    ]),
    ["螃蟹"]: $_named_versions(at($SETTLER_WARN_HEAVY, "螃蟹"), [
      ["螃蟹", "{nickname}"],
      ["它不再", "{nickname}不再"],
      ["螃蟹", "{nickname}"],
    ]),
    ["水蛇"]: $_named_versions(at($SETTLER_WARN_HEAVY, "水蛇"), [
      ["水蛇", "{nickname}"],
      ["它不再", "{nickname}不再"],
      ["水蛇", "{nickname}"],
    ]),
  };
  $SETTLER_WARN_CHRON_LIGHT = "%s 开始吃不饱了。";
  $SETTLER_WARN_CHRON_HEAVY = "%s 濒临饿死，命悬一线。";
  $SETTLER_WARN_CHRON_LIGHT_NAMED = {
    ["翠鸟"]: [
      "{nickname}开始花更多时间盯住水面。喙探下去的次数多了，抬上来的动静少了。",
      "{nickname}的觅食时间拉长了。水面留下的细纹比从前密，但搅起的泥星很少。",
    ],
    ["苍鹭"]: [
      "{nickname}开始花更多时间盯住水面。喙探下去的次数多了，抬上来的动静少了。",
      "{nickname}的觅食时间拉长了。水面留下的细纹比从前密，但搅起的泥星很少。",
    ],
    ["野鸭"]: [
      "{nickname}开始花更多时间盯住水面。喙探下去的次数多了，抬上来的动静少了。",
      "{nickname}的觅食时间拉长了。水面留下的细纹比从前密，但搅起的泥星很少。",
    ],
    ["水蛇"]: [
      "{nickname}开始花更多时间盯住水面。嘴探下去的次数多了，抬上来的动静少了。",
      "{nickname}的觅食时间拉长了。水面留下的细纹比从前密，但搅起的泥星很少。",
    ],
    ["流浪乌龟"]: [
      "{nickname}开始花更多时间盯住水面。嘴探下去的次数多了，抬上来的动静少了。",
      "{nickname}的觅食时间拉长了。水面留下的细纹比从前密，但搅起的泥星很少。",
    ],
    ["螃蟹"]: [
      "{nickname}开始花更多时间盯住水面。嘴探下去的次数多了，抬上来的动静少了。",
      "{nickname}的觅食时间拉长了。水面留下的细纹比从前密，但搅起的泥星很少。",
    ],
  };
  $SETTLER_WARN_CHRON_HEAVY_NAMED = {
    ["翠鸟"]: [
      "{nickname}的肋骨显出来了。它还在觅食，只是动作越来越慢。",
      "{nickname}把剩下的力气都用在了水边。但水里能回应它的东西不多了。",
    ],
    ["苍鹭"]: [
      "{nickname}的肋骨显出来了。它还在觅食，只是动作越来越慢。",
      "{nickname}把剩下的力气都用在了水边。但水里能回应它的东西不多了。",
    ],
    ["野鸭"]: [
      "{nickname}的肋骨显出来了。它还在觅食，只是动作越来越慢。",
      "{nickname}把剩下的力气都用在了水边。但水里能回应它的东西不多了。",
    ],
    ["水蛇"]: [
      "{nickname}的身条显出来了。它还在觅食，只是动作越来越慢。",
      "{nickname}把剩下的力气都用在了水边。但水里能回应它的东西不多了。",
    ],
    ["流浪乌龟"]: [
      "{nickname}的壳沿显出来了。它还在觅食，只是动作越来越慢。",
      "{nickname}把剩下的力气都用在了水边。但水里能回应它的东西不多了。",
    ],
    ["螃蟹"]: [
      "{nickname}的壳沿显出来了。它还在觅食，只是动作越来越慢。",
      "{nickname}把剩下的力气都用在了水边。但水里能回应它的东西不多了。",
    ],
  };
  $CHOICE_EVENTS = {
    ["蛇"]: {
      ["desc"]: "一条水蛇无声地切开水面，头探向岸边的草丛。",
      ["desc_tmpl"]: "一条水蛇无声地切开水面，头探向草丛里的%s。",
      ["requires"]: ["青蛙", "田鼠"],
      ["choices"]: ["把它赶走", "不去干预", "保持距离观察"],
      ["title"]: "水蛇来访",
    },
    ["苍鹭"]: {
      ["desc"]: "一只苍鹭立在浅水里，脖颈弯成一道弓，长喙对准水面。",
      ["requires"]: ["鲫鱼"],
      ["choices"]: ["挥手吓走它", "让它捕食"],
      ["title"]: "苍鹭来访",
    },
    ["流浪乌龟"]: {
      ["desc"]: "池边多了一团暗影。龟壳覆着干泥，脖子慢慢伸出来，朝向水面。",
      ["requires"]: [],
      ["choices"]: ["收留它", "让它离开"],
      ["title"]: "流浪乌龟来访",
    },
    ["水獭"]: {
      ["desc"]: "一道油亮的影子滑入水中，水獭的眼睛在水面下闪动。",
      ["requires"]: ["鲫鱼", "鲤鱼"],
      ["choices"]: ["想办法留住它", "任其离开"],
      ["title"]: "水獭来访",
    },
    ["暴雨"]: {
      ["desc"]:
        "天暗下来，云层压得很低，空气里满是雨腥气。水面一动不动，像在屏住呼吸等。",
      ["desc_pool"]: [
        "天暗下来，云层压得很低，空气里满是雨腥气。水面一动不动，像在屏住呼吸等。",
        "远天滚过一声闷雷。风突然停了，水面上最后几圈涟漪也消失了。空气闷得发黏。",
        "云堆在天边，一层叠一层，越叠越厚。光线暗下来，水面变成一片灰亮的铅色。",
        "第一滴雨砸在水面上，激起一小圈纹。然后是第二滴、第三滴。水面开始发颤。",
        "风先到了，把芦苇压得伏低。水面起了细密的疙瘩，空气里那股雨腥气越来越浓。",
      ],
      ["requires"]: [],
      ["choices"]: ["提前加固堤岸", "顺其自然"],
      ["title"]: "暴雨",
    },
    ["干旱"]: {
      ["desc"]:
        "日光一天接一天地晒着。水面缓缓退下去，泥岸上裂出细密的纹路，像一张渴了很久的嘴。",
      ["desc_pool"]: [
        [
          "日光一天接一天地晒着。水面缓缓退下去，泥岸上裂出细密的纹路，像一张渴了很久的嘴。",
          [],
          $SUNLIGHT_WEATHERS,
        ],
        "水位线在石头上留下一道干涸的印记，那道印一天比一天高。石头露出水面的部分越来越多。",
        [
          "池塘在缩小。岸边的泥被晒得发白，边缘卷起来，踩上去会脆生生地裂开。",
          [],
          $SUNLIGHT_WEATHERS,
        ],
        [
          "水面离岸越来越远，露出一圈干裂的泥滩。几片枯叶贴在泥上，被太阳晒得卷了边。",
          [],
          $SUNLIGHT_WEATHERS,
        ],
        "风吹过时不再带着水汽，而是干热的，夹着细尘。池塘在一天天熬着。",
      ],
      ["requires"]: [],
      ["choices"]: ["下雨", "静观其变"],
      ["title"]: "干旱",
    },
    ["热浪"]: {
      ["desc"]:
        "热空气压着池塘。水面纹丝不动，光直直打在上面，反射出一片晃眼的白。",
      ["desc_pool"]: [
        [
          "热空气压着池塘。水面纹丝不动，光直直打在上面，反射出一片晃眼的白。",
          [],
          $SUNLIGHT_WEATHERS,
        ],
        "水面蒸着薄薄的热气，远看像一层透明的纱。水下的影子都沉在最深处，一动不动。",
        "连蝉都叫得发闷。池塘像是被扣在一口热锅里，空气黏稠，水汽散不出去。",
        "鱼浮上来换气，嘴张得比平时大，又慢。水面起了一层细密的气泡，聚在岸边。",
        [
          "烈日把水晒得温热，连阴影里都躲着暑气。池塘在喘，水草软软地垂着，不再冒泡。",
          [],
          $SUNLIGHT_WEATHERS,
        ],
      ],
      ["requires"]: [],
      ["choices"]: ["为池塘遮荫降温", "硬扛过去"],
      ["title"]: "热浪",
    },
    ["白鹭"]: {
      ["desc"]:
        "一只白鹭踏入浅水，长腿抬得很慢，目光扫过泥底。它在找泥鳅和河蚌。",
      ["requires"]: ["泥鳅", "河蚌"],
      ["choices"]: ["驱赶", "放任"],
      ["title"]: "白鹭来访",
    },
    ["洪水"]: {
      ["desc"]:
        "上游的水翻涌而下，裹着断枝和碎叶，浑浊的洪流撞进池塘，水面猛地涨了一截。",
      ["desc_pool"]: [
        "上游的水翻涌而下，裹着断枝和碎叶，浑浊的洪流撞进池塘，水面猛地涨了一截。",
        "泥沙在水中翻搅，清水和浑水在水面交界处旋成一道弧线。池塘正在被冲成另一种颜色。",
        "洪水带着泥沙灌进来，水底的一切都被搅了起来。石头在翻滚，水草被连根拔起。",
        "水位猛涨，岸边的界线被淹没了。洪水冲刷着泥岸，大块大块的土塌进水里。",
        "水流裹挟着不知从哪里冲来的东西——断枝、碎叶、一团纠缠的草根。池塘正被重新拼凑。",
      ],
      ["requires"]: [],
      ["choices"]: ["加固堤岸", "开放引入"],
      ["title"]: "洪水",
    },
    ["水华"]: {
      ["desc"]:
        "水面被一层黏稠的绿藻封住了，光透不下去。水下闷得发慌，气泡从藻缝里艰难地冒出来。",
      ["requires"]: [],
      ["choices"]: ["紧急清理", "等待自然恢复"],
      ["title"]: "水华",
    },
    ["螃蟹"]: {
      ["desc"]:
        "一只螃蟹从浑水里横着爬了出来，挥着一对大钳子，站在岸边，像是在打量这个新世界。",
      ["requires"]: [],
      ["choices"]: ["收留它", "让它离开"],
      ["title"]: "螃蟹来访",
    },
    ["野鸭"]: {
      ["desc"]:
        "一只野鸭在池塘降落，绕着水面游了好几圈。它没有飞走的意思，像是在找地方留下来。",
      ["requires"]: [],
      ["choices"]: ["欢迎留下", "让它继续迁徙"],
      ["title"]: "野鸭定居",
    },
    ["翠鸟定居"]: {
      ["desc"]:
        "翠鸟又一次停在那根枯枝上。今天它没有急着俯冲，而是歪着头，打量着枝杈间的位置。",
      ["requires"]: [],
      ["choices"]: ["让它留下筑巢", "让它自行决定"],
      ["title"]: "翠鸟定居",
    },
    ["苍鹭定居"]: {
      ["desc"]:
        "苍鹭第三次来的时候没有捕鱼。它衔着一根枯枝，放在岸边的高草丛里。然后它又衔来第二根。",
      ["requires"]: [],
      ["choices"]: ["欢迎它安家", "赶走它"],
      ["title"]: "苍鹭定居",
    },
    ["巴西龟入侵"]: {
      ["desc"]: "一只陌生的龟伏在晒台边，头侧有一抹红色，目光一直盯着水面。",
      ["requires"]: [],
      ["choices"]: ["驱赶", "放任"],
      ["title"]: "巴西龟入侵",
    },
    ["福寿螺入侵"]: {
      ["desc"]: "岸边出现一串粉色卵块，水下的螺影比平时更密。",
      ["requires"]: [],
      ["choices"]: ["投放螃蟹", "手动捞"],
      ["title"]: "福寿螺入侵",
    },
    ["水葫芦飘入"]: {
      ["desc"]: "一丛水葫芦靠在岸边，叶柄鼓起，浮在水面上不肯散开。",
      ["requires"]: [],
      ["choices"]: ["拔掉", "放任"],
      ["title"]: "水葫芦飘入",
    },
  };
  $CHOICE_COOLDOWN = 10;
  $CHOICE_GLOBAL_COOLDOWN = 3;
  $STARTER_SPECIES = ["水藻", "浮萍", "芦苇"];
  // engine.py:1284
  function $_discovery_rules(): any {
    // engine.py:1285
    function $maxs($s: any, $n: any): any {
      return method(at($s, "max_seen"), "get", $n, 0);
    }
    return [
      [
        "水蚤",
        ($s: any) => $maxs($s, "水藻") > 200,
        "水藻深处，有什么极小的东西在跳动，影子碎碎地晃。",
      ],
      [
        "田螺",
        ($s: any) => $maxs($s, "水藻") > 200,
        "石头上多出几道浅浅的爬痕，蜗壳缓缓移动。",
      ],
      [
        "孑孓",
        ($s: any) => $maxs($s, "有机碎屑") > 20,
        "水面浮着一群细小的扭动，被光一照，投下怪异的影。",
      ],
      [
        "鲫鱼",
        ($s: any) => $maxs($s, "水蚤") > 150,
        "水蚤群中，一道银光一闪，旋即隐去。",
      ],
      [
        "蜻蜓幼虫",
        ($s: any) =>
          and(
            () => method(at($s, "populations"), "get", "水蚤", 0) > 10,
            () => method(at($s, "populations"), "get", "孑孓", 0) > 10,
          ),
        "淤泥里伏着一样东西，只有眼睛露出来。",
      ],
      [
        "青蛙",
        ($s: any) =>
          or(
            () => method(at($s, "populations"), "get", "蚊子", 0) > 0,
            () => method(at($s, "populations"), "get", "蜻蜓成虫", 0) > 0,
          ),
        "暮色中，一声短促的蛙鸣试探般响起，随后沉默了。",
      ],
      [
        "田鼠",
        ($s: any) => $maxs($s, "芦苇") > 15,
        "芦苇间多出几条细细的通道，草茎被压弯又弹回。",
      ],
      [
        "鲤鱼",
        ($s: any) => $maxs($s, "鲫鱼") > 30,
        "深水里荡开一圈涟漪，宽大、缓慢，底下有什么在转身。",
      ],
      [
        "草鱼",
        ($s: any) => $maxs($s, "浮萍") > 180,
        "浮萍密不透风地盖着水面。突然，绿毯从底下被拱开一个洞，一张宽嘴探出来，咬住浮萍，又沉下去。洞口久久没有合拢。",
      ],
      [
        "鳑鲏",
        ($s: any) =>
          and(
            () => $maxs($s, "水藻") > 250,
            () =>
              or(
                () => method(at($s, "populations"), "get", "河蚌", 0) >= 1,
                () => method(at($s, "flags"), "get", "clear_ever", false),
              ),
          ),
        "清浅的水里有什么闪了一下。一小群银亮的小鱼，贴着水草游过，鳞片在光里翻起细碎的亮。",
      ],
      [
        "泥鳅",
        ($s: any) => $maxs($s, "有机碎屑") > 40,
        "水底一团浑雾散去，泥里钻出几条滑溜溜的影子，又钻进另一片浑雾里。",
      ],
      [
        "淡水虾",
        ($s: any) =>
          and(
            () => method(at($s, "populations"), "get", "田螺", 0) > 20,
            () => method(at($s, "populations"), "get", "水蚤", 0) > 20,
          ),
        "石缝里有什么透明的东西弹了一下。又一下。一只淡水虾倒退着隐回暗处。",
      ],
      [
        "河蚌",
        ($s: any) =>
          and(
            () => method(at($s, "flags"), "get", "clear_ever", false),
            () => method(at($s, "flags"), "get", "clear_streak", 0) >= 20,
          ),
        "淤泥上隆起一小块，壳缝微张。水从那里流进去，又从另一边流出来，变得更清。",
      ],
      [
        "水黾",
        ($s: any) =>
          and(
            () => $_surface_cover($s) < 0.5,
            () =>
              or(
                () => method(at($s, "populations"), "get", "蚊子", 0) > 0,
                () => method(at($s, "populations"), "get", "蜻蜓成虫", 0) > 0,
              ),
          ),
        "水面被踩出一圈圈细密的水印，几只长腿的虫子在水上滑行，如履平地。",
      ],
      [
        "睡莲",
        ($s: any) => method(at($s, "flags"), "get", "lily_streak", 0) >= 30,
        "水面冒出一片圆叶，卷着边，慢慢摊开。几天后，一朵白花开在圆叶旁边。",
      ],
      [
        "蟾蜍",
        ($s: any) =>
          method(at($s, "flags"), "get", "experienced_drought", false),
        "干裂的泥地里，一道裂缝在慢慢扩大。一只蟾蜍从裂缝里爬出来，满身是干土，眨了眨眼。",
      ],
      [
        "水蚯蚓",
        ($s: any) => $maxs($s, "有机碎屑") > 60,
        "淤泥表面蠕动着一团红色的细丝。凑近看，是无数的水蚯蚓，密密麻麻地扭动。",
      ],
    ];
  }
  $DISCOVERY_RULES = $_discovery_rules();
  $FOLIO_CLUES = {
    ["水蚤"]: "水里的绿意足够浓时，它们才会现身。",
    ["田螺"]: "身负重壳，贴着水底行走。",
    ["孑孓"]: "浑水里，它们悬在表面扭动。",
    ["鲫鱼"]: "许多细小的活物是它的食粮。",
    ["蜻蜓幼虫"]: "在水下潜伏，出击快如弹射。",
    ["青蛙"]: "当空中有飞虫，蛙声才会响起。",
    ["田鼠"]: "岸上的草丛要密到能藏住它。",
    ["鲤鱼"]: "它需要一层又一层的食物垫在下面。",
    ["草鱼"]: "当绿色盖满水面，宽背的食草鱼才有足够的食物。",
    ["鳑鲏"]: "清水和沉默的壳旁，常有细小银鱼一闪而过。",
    ["泥鳅"]: "据说底层的腐土里，藏着一种善钻的影子。",
    ["淡水虾"]: "它藏在水底的石缝间，要等碎屑堆积才会成群现身。",
    ["河蚌"]: "水底埋着沉默的壳，水经过它便清了几分。",
    ["水黾"]: "它需要一片不被浮萍盖满的水面，才能在水上行走。",
    ["睡莲"]: "它需要浮萍和绿藻在水里共存久了，才会从水底升起。",
    ["蟾蜍"]: "经历过干旱的池塘，才会从裂缝里爬出这种比青蛙更能忍的住客。",
    ["水蚯蚓"]: "腐物堆积的水底，会有红色的细虫成团蠕动。",
  };
  $VISITOR_DEX = [
    ["翠鸟", ["翠鸟", "翠鸟定居", "翠鸟离开"]],
    ["蝙蝠群", ["蝙蝠群"]],
    ["流浪猫", ["流浪猫"]],
    ["池鹭", ["池鹭"]],
    ["燕子", ["燕子"]],
    ["水蛇", ["水蛇来访"]],
    ["刺猬", ["刺猬"]],
    ["黄鼠狼", ["黄鼠狼"]],
    ["白鹭", ["白鹭来访"]],
    ["鹿", ["鹿"]],
    ["苍鹭", ["苍鹭来访", "苍鹭定居", "苍鹭离开"]],
    ["流浪乌龟", ["流浪乌龟来访"]],
    ["萤火虫大爆发", ["萤火虫大爆发"]],
    ["水獭", ["水獭来访"]],
    ["迁徙野鸭群", ["迁徙野鸭群"]],
    ["仙鹤", ["仙鹤"]],
  ];
  $VISITOR_HINTS = {
    ["翠鸟"]: "一道影子扎进水里，再升起来时，嘴里多了点什么。",
    ["蝙蝠群"]: "暮色里，水面上空的飞虫忽然少了。",
    ["流浪猫"]: "岸边蹲着一个沉默的过客，看了一会儿水，又走了。",
    ["池鹭"]: "浅水里站着一个耐心的影子，盯着水下的泥里。",
    ["燕子"]: "贴着水面来，又贴着水面去，快得像一阵风。",
    ["水蛇"]: "草丛里有什么滑过去了，青蛙忽然不叫了。",
    ["刺猬"]: "夜里，落叶堆里传来细碎的翻找声。",
    ["黄鼠狼"]: "一道细长的影子窜过，芦苇跟着晃了。",
    ["白鹭"]: "比苍鹭小一号的白影子，在浅水里来来回回。",
    ["鹿"]: "偶尔，会有一个影子俯颈饮水，然后无声离开。",
    ["苍鹭"]: "它站在水里，久得像一尊雕塑，然后忽然动了。",
    ["流浪乌龟"]: "你叫不出它的名字，但它每年都会来池塘边看看。",
    ["萤火虫大爆发"]:
      "夏夜最静的时候，水面偶尔会映出不该有的光。要有苇丛，要有清水，要在最深的夜色里等。",
    ["水獭"]:
      "鱼群最密的那一年，水底会多出一道油亮的影子。它不属于这里，但水够肥，它就来了。",
    ["迁徙野鸭群"]:
      "春和秋的天空里，有一些翅膀不是为了池塘停留的。但如果它们降落了，水面会一夜之间变热闹。",
    ["仙鹤"]:
      "雾最浓的清晨，水面偶尔会立着一个不该那么高的影子。它不动，你不确定它是不是真的。",
  };
  $FIREFLY_LEGEND_TEXT = [
    [
      "满月之夜，无数萤火从草丛升起，水面落满流动的光。",
      [],
      $SUNLIGHT_WEATHERS,
    ],
    "夜色最深时，无数萤火从草丛升起，水面落满流动的光。",
  ];
  $GAZE_SEASON = {
    ["春"]: [
      ["春日的光斜斜铺下，水面碎成一片金光。", [], $SUNLIGHT_WEATHERS],
      "水还凉着，岸边的嫩芽带一点透明的绿。",
      "湿润的草气浮在空气里，涟漪懒懒地散开又消失。",
    ],
    ["夏"]: [
      "正午的热气压着水面，蒸出黏糊糊的水汽。",
      ["烈日把水晒得温热，阴影里也躲着暑气。", [], $SUNLIGHT_WEATHERS],
      ["蝉声从草丛涌起，水面白得晃眼。", [], $DAYLIGHT_WEATHERS],
    ],
    ["秋"]: [
      "枯叶旋落，水面接住它，秋光淡了。",
      "凉风擦过水面，把最后一丝热也带走了。",
      ["午后光线如蜜，水面静止，像一面旧铜镜。", [], $SUNLIGHT_WEATHERS],
    ],
    ["冬"]: [
      "池边凝着冰凌，吐息在空中结成白气。",
      "天光灰白，池水沉暗，冰冷刺骨。",
      "寒意自水底升起，池塘的呼吸慢了下来。",
    ],
  };
  $GAZE_ENV = {
    ["low_do"]: [
      "水面浮着细密的气泡，沉闷像一层膜盖着。",
      "水色发暗，鱼嘴探出水面，急促地张合。",
      "水底积着浊气，水草低垂，无精打采。",
    ],
    ["cover"]: [
      "浮萍盖满水面，底下是幽绿的昏暗。",
      ["浮萍遮住阳光，水下只剩几点浑浊的光斑。", [], $SUNLIGHT_WEATHERS],
      "绿毯铺满，深处的黑暗纹丝不动。",
    ],
    ["turbid"]: [
      "水浑如米汤，水下的动静模糊不清。",
      "泥沙悬着，光线只透得下半尺。",
      "浑黄里，影子都软了，轮廓模糊。",
    ],
    ["clear"]: [
      "水清见底，水草的每一丝摆动都看得分明。",
      ["阳光探到水底，沙石上小生命游过。", [], $SUNLIGHT_WEATHERS],
      "水像通透的琥珀，把万物凝固其中。",
    ],
  };
  $GAZE_SUBJECT = {
    ["水藻"]: [
      "水藻成片摇曳，光线穿过它们，碎成绿影。像水底的森林。",
      "绿丝上挂着气泡，一串串，向水面升去。",
      ["日光照透，水藻泛着幽幽翠色，缓缓舒展。", [], $SUNLIGHT_WEATHERS],
    ],
    ["浮萍"]: [
      "浮萍挤挤挨挨，随细浪碰撞，分开，又聚拢。",
      ["几片浮萍打旋，影子在水面碎成光斑。", [], $DAYLIGHT_WEATHERS],
      "绿毯上水珠滚动，偶尔一闪。",
    ],
    ["芦苇"]: [
      "风梳过芦苇，它们齐齐伏低。",
      "芦苇沙沙响，空茎在风里低咽。",
      "长影落水，随波纹轻轻晃动。",
    ],
    ["水蚤"]: [
      "水蚤成群跳动，细小的身子一弹一弹。",
      ["光柱里，水蚤浮沉，密得水都活了。", [], $DAYLIGHT_WEATHERS],
      "它们撞上水草，匆忙散开，又聚回。",
    ],
    ["田螺"]: [
      "田螺爬过石面，黏液痕微微发亮。",
      "田螺慢慢刮食苔藓，石头露出一小块灰白。",
      "几只螺凝固不动，像嵌在时间里的石子。",
    ],
    ["孑孓"]: [
      "孑孓倒悬水下，一受惊，陡然扭动下沉。",
      "成片孑孓屈伸游动，浅水微微发颤。",
      "水面上，无数小尾巴轻轻摆动。",
    ],
    ["蝌蚪"]: [
      "黑豆般的蝌蚪挤在暖水边，尾巴甩动。",
      "一团墨迹似的蝌蚪在水中缓缓移动。",
      "蝌蚪笨拙拐弯，圆脑袋轻碰。",
    ],
    ["蜻蜓幼虫"]: [
      "淤泥里，一双凸眼警觉地转动。",
      "捕肢弹出，水蚤消失，只余一点浑迹。",
      "它贴着水草缓缓挪动，影子拖在身后。",
    ],
    ["鲫鱼"]: [
      "一群鲫鱼倏地转向，银亮的鳞片同时翻起一片光。",
      "鲫鱼们贴着水草穿梭，时聚时散，警觉又灵活。",
      "几条鲫鱼在水中悬停，鳃盖一开一合地轻轻搏动。",
      "鲫鱼侧扁的身子一闪，银鳞在光线里亮了一下，又暗了。",
      "一条鲫鱼啃着水藻，嘴唇一张一合，尾鳍轻轻摆着。",
    ],
    ["草鱼"]: [
      "草鱼从浮萍底下游过，宽厚的背擦着绿毯的底部，浮萍跟着它的方向轻轻隆起又落下。",
      [
        "它仰头咬住一片浮萍，嘴唇一张一合，浮萍被扯进嘴里。缺口处漏下一柱光，照在它青灰色的鳞上。",
        [],
        $DAYLIGHT_WEATHERS,
      ],
      "草鱼的尾巴扫了一下，搅起一小团浑雾。它不慌不忙地游开，身后浮萍缺了一块，像拼图被取走了一片。",
      "浮萍被啃出一道弧形的缺口，边缘整齐，还在慢慢扩大。草鱼在缺口下方巡游，嘴时不时探上来再咬一口。",
      "它把半张脸探出浮萍的缝隙，嘴张了一下，又合上。几片浮萍碎屑从嘴边漂开，它慢慢沉下去，宽背重新没入暗处。",
    ],
    ["鳑鲏"]: [
      "一小群鳑鲏倏地转向，银鳞同时翻起一片碎光。光散了，它们已经换了一个方向。",
      "几条鳑鲏贴着水草游过，细小的身子在水草叶间穿来穿去，鳞片偶尔亮一下，又暗了。",
      "河蚌的壳缝微张，一条鳑鲏凑近，在蚌壳吐出的水流里停了一瞬。然后它游开了，另一条又凑过来。",
      "受惊的鳑鲏四散开来，像一把碎银撒进水里。过了很久，它们才从各处慢慢聚回水草丛边。",
      "浅水里，鳑鲏的银鳞在光下闪成一片细密的亮斑。它们小小的，游得很快，像水面下的一阵流星。",
    ],
    ["青蛙"]: [
      "青蛙蹲在浮萍上，鼓着腮，目光定在水面。",
      "低沉的蛙鸣荡开水面，圆纹一圈圈散去。",
      "青蛙蹬腿入水，几秒后冒出两只眼睛。",
    ],
    ["鲤鱼"]: [
      "一条鲤鱼的暗影从深处缓缓掠过，鲫鱼群散开又聚拢。",
      "鲤鱼拱进底泥，尾巴翘出水面，搅起一团浑雾，良久才散。",
      "深水里，鲤鱼翻了个身，鳞光一闪，又沉进浑暗里。",
    ],
    ["田鼠"]: [
      "草丛窸窣，一颗小脑袋探出来，又缩回去。",
      "田鼠沿苇根窜过，细碎的脚印留在湿泥上。",
      "深处的草茎轻轻晃动，田鼠正在啃咬。",
    ],
    ["蚊子"]: [
      "蚊子贴水面打转，嗡鸣细若游丝。",
      "暮色中，蚊蚋升腾，如薄雾织在水面之上。",
      "蚊子歇在芦苇尖，风一过，惊飞。",
    ],
    ["蜻蜓成虫"]: [
      "蜻蜓掠过水面，翅翼闪出虹光。",
      "它在芦苇间盘旋，轻点水面，倏然远去。",
      ["蜻蜓停在枝头，纹丝不动，晒着薄翅。", [], $SUNLIGHT_WEATHERS],
    ],
    ["泥鳅"]: [
      "泥鳅从淤泥里探出半截身子，胡须轻轻摆动，又倏地缩回去。",
      "一条泥鳅扭着身子钻进泥里，留下一串细密的气泡。",
      "几条泥鳅在腐叶间穿梭，搅起一小团浑雾，又缓缓沉降。",
    ],
    ["淡水虾"]: [
      "一只淡水虾倒着弹了一下，透明的身子在水里几乎看不见。",
      "石缝里探出两根细长的触须，轻轻扫过水流。",
      "几只虾聚在腐叶上，小钳子忙碌地夹取着什么。",
    ],
    ["河蚌"]: [
      "河蚌半埋在泥里，壳缝微微张开，吐出一线清水。",
      "一只河蚌缓缓沉入更深的泥里，只露一道弧形的壳沿。",
      "蚌壳翕动，一闭一合之间，泥面上多了几粒细小的假粪。",
    ],
    ["水黾"]: [
      "水黾的长腿在水面压出几个浅浅的凹坑，身子悬在光与水的交界。",
      "一只落水的蚊虫挣扎，水黾滑过去，转眼就收了它的挣扎。",
      "几只水黾同时转向，水面上一圈圈涟漪碰撞、交错、散开。",
    ],
    ["睡莲"]: [
      "睡莲的圆叶铺在水面，边缘微微卷起，水珠在上面滚动。",
      ["一朵白花开在莲叶间，花瓣张开，迎着午后的光。", [], $SUNLIGHT_WEATHERS],
      "青蛙蹲在睡莲叶上，一动不动，叶子只是微微沉了一下。",
    ],
    ["蟾蜍"]: [
      "蟾蜍趴在泥地里，粗糙的皮肤和干泥几乎分不清。",
      "夜色里，一声闷闷的呱叫从岸边传来，短促，低沉。",
      "蟾蜍慢慢爬过干裂的泥岸，身后留下一行浅浅的拖痕。",
    ],
    ["水蚯蚓"]: [
      "水蚯蚓成团地在泥面上蠕动，红色的细丝缠在一起，又散开。",
      "一条水蚯蚓从泥里探出，轻轻摆动，像是在试探水里的味道。",
      "淤泥表面覆着一层细密的红，微微颤动，仿佛水底在呼吸。",
    ],
  };
  $GAZE_FISH_HIDE = {
    ["鲫鱼"]: [
      "鲫鱼藏在暗处，偶见一道银光闪过又消失。水草轻轻晃动，又归于静止。",
      "水草丛深处，几尾鲫鱼挤在一起，鳃盖翕动，却不游出来。",
      "浅水里空了。只有几道影子在暗处移动，小心翼翼的。",
    ],
    ["鲤鱼"]: [
      "鲤鱼沉在池底最深处，一动不动，暗影融进了更暗的水底。",
      "那条大鲤鱼把自己埋进淤泥里，只露出脊背的轮廓。",
      "深水里什么也看不见。鲤鱼的暗影消失了，仿佛它也成了水底的一部分。",
    ],
  };
  $LOOK_DESC = {
    ["鲫鱼"]: "杂食鱼，吃水蚤也啃水藻。身子侧扁，银鳞闪亮，成群游动。",
    ["鲤鱼"]: "大型杂食鱼，拱翻底泥找食，也吃小鱼。每一次翻身都搅浑一片水。",
    ["草鱼"]:
      "大型草食鱼，吃浮萍和各类嫩叶，也会啃漂来的厚叶嫩茎。能清开被绿毯封死的水面，但吃得多排得也多——水会因此更肥、更闷。",
    ["鳑鲏"]:
      "小型浅水鱼，吃水藻。喜欢在水草和河蚌附近活动。银鳞闪亮，翠鸟最容易叼到的就是它。",
    ["泥鳅"]: "底栖鱼，在淤泥里钻行，吃有机碎屑和孑孓。身子滑溜，胡须探路。",
    ["淡水虾"]: "底栖杂食，躲石缝，碎屑多时现身。身子透明，遇险就弹走。",
    ["河蚌"]: "过滤者，沉在水底滤食浮游生物。让水变清，假粪沉入淤泥喂底层。",
    ["水黾"]: "水面昆虫，长腿在水面滑行，吃落水的小虫。浮萍太密就没有路可走。",
    ["睡莲"]:
      "水面植物，圆叶铺开，夏开白花。跟浮萍争水面，给青蛙一个歇脚的地方。",
    ["蟾蜍"]: "两栖，比青蛙耐旱，趴在泥地里。夜里闷声叫，吃蚊子和飞虫。",
    ["水蚯蚓"]: "分解者，在淤泥里蠕动，加速碎屑分解。碎屑越多，它们越多。",
  };
  $PANGPI_MUSSEL_HINTS = [
    "河蚌壳缝张开的时候，附近的小银鱼比平时多了几条。它们在蚌壳吐出的水流里轻轻晃着，像被什么看不见的东西牵住了。",
    "水草丛边，河蚌半埋在泥里。几条鳑鲏在它周围游动，绕的圈子越来越小，有一条几乎贴着壳沿擦了过去。",
    "蚌壳一开一合之间，一条鳑鲏钻进了壳缝附近的水流里。它停了一会儿，然后游出来，另一条紧跟着进去。",
    "河蚌附近的鱼影比其他地方密。不是凑巧——那些小银鱼总在蚌壳周围打转，像是在等什么，又像是在给什么。",
    "你发现一个规律：哪块泥里有河蚌，哪块水面上方的银光就更密。蚌壳开合得越频繁，周围的鱼群越不肯散。",
  ];
  $SETTLER_HABIT = {
    ["流浪乌龟"]: "缓慢的底栖住客，啃水藻、偶尔捞条小鱼，晒太阳是正经事。",
    ["螃蟹"]: "横行水底，翻石头找食，搅起泥沙让水变浑。",
    ["水蛇"]: "芦苇丛里最安静的猎手，吃鱼也吃蛙；它在时田鼠不敢出洞。",
    ["野鸭"]: "终年游弋的一对，吃浮萍和孑孓，粪便会让水底碎屑增多。",
    ["翠鸟"]: "枯枝上的蓝色弹射手，俯冲入水捕鲫鱼，捕到才长膘。",
    ["苍鹭"]:
      "浅水里的伏击者，长喙一刺，鲫鱼泥鳅都难逃；它定居后鱼群学会了躲藏。",
  };
  $GAZE_SUBJECT_ORDER = $list(method($GAZE_SUBJECT, "keys"));
  $GAZE_SETTLER = {
    ["流浪乌龟"]: [
      [
        "乌龟趴在半露出水面的石头上，脖子伸得老长，一动不动地晒着太阳。",
        [],
        $SUNLIGHT_WEATHERS,
      ],
      "它慢吞吞地啃着石面上的水藻，一下一下，石头露出一小块干净的灰白。",
      "乌龟把头缩进壳里，四爪也收了进去。水面荡过来一圈涟漪，它只是轻轻晃了一下。",
      "乌龟在水底慢慢爬过，壳擦过石块，发出一声轻闷的响。泥沙在它身后微微扬起又沉降。",
      "水面破开，乌龟探出头来换气，鼻子露了一下又沉下去，留下几圈逐渐扩大的圆纹。",
    ],
    ["螃蟹"]: [
      "螃蟹从石缝里横着挪出来，一只大钳子举在前面，像在试探风向。",
      "它翻开一块小石头，底下的淤泥露出来。螃蟹在泥里翻找了一会儿，又横着挪向下一块石头。",
      "螃蟹挥起大钳子，对着一条凑太近的泥鳅虚张声势。泥鳅扭身逃开，螃蟹慢慢放下了钳子。",
      "它在水底挖出一个浅浅的坑，把自己嵌进去，只露出两只柄眼和一个吐着泡泡的嘴。",
      "一串细密的气泡从石缝里冒上来。螃蟹正在底下清理自己的壳，钳子够到背上，一下一下地刮。",
    ],
    ["水蛇"]: [
      [
        "水蛇盘在芦苇根部，头枕在自己的身体上。鳞片在斜阳里泛着湿润的暗光。",
        [],
        $SUNLIGHT_WEATHERS,
      ],
      "一道细长的波纹划过水面，水蛇的头探出来，又沉下去，留下一道渐渐消散的水痕。",
      [
        "水蛇把自己摊在岸边一块晒暖的石头上，全身舒展，鳞片慢慢变干，颜色浅了一层。",
        [],
        $SUNLIGHT_WEATHERS,
      ],
      "芦苇丛里，半透明的蛇蜕挂在枯茎上轻轻晃动。不远处，水蛇换了一身新鳞，安静地蜷着。",
      "水蛇的下颌张开，慢慢吞下一只青蛙。吞了很久。然后它缓缓滑入水中，身体鼓着一个缓慢移动的结。",
    ],
    ["野鸭"]: [
      "一对野鸭并排游过水面，颈子一前一后地摆动，身后两道波纹渐渐合成一片。",
      "野鸭把头埋进水里，尾巴朝天翘起，蹬了两下蹼才冒出来，甩出一圈晶亮的水珠。",
      "芦苇丛边的巢上，母鸭伏着一动不动，只有眼睛在慢慢眨。公鸭在附近的水面上慢慢游着。",
      [
        "野鸭站在岸边，扭过头用喙梳理翅膀下的羽毛，一根一根地理，阳光把它颈上的绿斑照得发亮。",
        [],
        $SUNLIGHT_WEATHERS,
      ],
      "两只野鸭同时拍打翅膀，在水面上踩出一串水花，然后收了翅，抖抖身子，重新浮在水上。",
    ],
    ["翠鸟"]: [
      [
        "翠鸟蹲在枯枝上，缩着脖子，羽毛被逆光打出一圈蓝边。",
        [],
        $DAYLIGHT_WEATHERS,
      ],
      "一道蓝影垂直扎入水面，碎光溅起。翠鸟叼着银亮的小鱼冲回枝头。",
      "翠鸟歪过头，用喙梳理胸前的羽毛，一下一下，不紧不慢。",
    ],
    ["苍鹭"]: [
      "苍鹭站在浅水里，长颈微曲，整个身子像一尊静物。水面纹丝不动，它的影子也纹丝不动。",
      "苍鹭缩起一条腿，独自立在岸边，风吹过羽毛也不抖一下。",
      "苍鹭在岸边慢慢走动，长腿抬起、落下，每一步都像经过计算。水里的倒影跟着它无声地移动。",
    ],
  };
  $GAZE_SETTLER_NAMED = {
    ["流浪乌龟"]: $_named_versions(at($GAZE_SETTLER, "流浪乌龟"), [
      ["乌龟", "{nickname}"],
      ["它慢", "{nickname}慢"],
      ["乌龟", "{nickname}"],
      ["乌龟", "{nickname}"],
      ["乌龟", "{nickname}"],
    ]),
    ["螃蟹"]: $_named_versions(at($GAZE_SETTLER, "螃蟹"), [
      ["螃蟹", "{nickname}"],
      ["螃蟹", "{nickname}"],
      ["螃蟹", "{nickname}"],
      ["它在", "{nickname}在"],
      ["螃蟹", "{nickname}"],
    ]),
    ["水蛇"]: $_named_versions(at($GAZE_SETTLER, "水蛇"), [
      ["水蛇", "{nickname}"],
      ["水蛇", "{nickname}"],
      ["水蛇", "{nickname}"],
      ["水蛇", "{nickname}"],
      ["水蛇", "{nickname}"],
    ]),
    ["野鸭"]: $_named_versions(at($GAZE_SETTLER, "野鸭"), [
      null,
      ["野鸭", "{nickname}"],
      null,
      ["野鸭", "{nickname}"],
      null,
    ]),
    ["翠鸟"]: $_named_versions(at($GAZE_SETTLER, "翠鸟"), [
      ["翠鸟", "{nickname}"],
      ["翠鸟", "{nickname}"],
      ["翠鸟", "{nickname}"],
    ]),
    ["苍鹭"]: $_named_versions(at($GAZE_SETTLER, "苍鹭"), [
      ["苍鹭", "{nickname}"],
      ["苍鹭", "{nickname}"],
      ["苍鹭", "{nickname}"],
    ]),
  };
  $GAZE_EMPTY = [
    ["池塘空着。天光落在水面，没有动静。", [], $DAYLIGHT_WEATHERS],
    ["静水无生命，只有微尘在光柱里浮沉。", [], $DAYLIGHT_WEATHERS],
    "水如镜，深处沉默，还在等第一个住客。",
  ];
  $GAZE_HIBERNATE = [
    "岸边的泥底下，埋着几只冬眠的青蛙，一动不动，只等开春。",
    "淤泥深处，冬眠的青蛙缩成一团，呼吸慢得几乎停了。",
    "泥层底下藏着越冬的青蛙，皮肤贴着冷泥，做着漫长的梦。",
  ];
  $OBSERVE_AMBIENT = {
    ["high_cover"]: [
      [
        "浮萍铺满了水面。光从几处缝隙漏下去，在水底投下细碎的光斑，其余都是暗的。",
        ["浮萍"],
        $DAYLIGHT_WEATHERS,
      ],
      [
        "绿毯把水面封死了。看不见鱼，看不见底，浮萍在微风里轻轻挤着，发出细小的摩擦声。",
        ["浮萍"],
      ],
      [
        "浮萍厚厚地压着，风也推不开。水底闷得发不出声，偶尔一串气泡从缝隙里钻上来，又碎了。",
        ["浮萍"],
      ],
      [
        "浮萍密到连水都看不见了。偶尔有鱼顶了一下浮萍，绿毯鼓起一个小包，又慢慢平下去。",
        ["浮萍"],
      ],
      [
        "绿色的覆盖从岸边一直铺到对岸，水面彻底消失了。只有风吹过时，浮萍的缝隙里才露出一线深色的水。",
        ["浮萍"],
      ],
      "水面被一层圆叶封得严严实实，光只在叶隙间漏下零星几缕，水底沉在暗里。",
    ],
    ["low_do"]: [
      [
        "水面上浮着一层细密的气泡，久久不散。几条鲫鱼把嘴探出来，急促地张合。",
        ["鲫鱼"],
      ],
      [
        "水底积着一口吐不出的浊气。水草软软地垂着，田螺缩进壳里，一动不动。",
        ["田螺"],
      ],
      [
        "池塘闷住了。连水蚤都挤到了近水面，密密麻麻，在那一层薄薄的氧气里争着喘息。",
        ["水蚤"],
      ],
      [
        "水底暗沉沉的，连水藻都不怎么冒气泡了。鱼群浮在近水面，鳍划得很慢，像是在稠稠的液体里搅动。",
        ["水藻"],
      ],
      "池塘的呼吸越来越浅。水面那一层气泡聚了又散，散了又聚，底下的生命在一点一点往上挤。",
    ],
    ["critical_low_do"]: [
      "水面浮着一层细密的气泡，聚在岸边和水草周围，久久不散。水色比平时暗了一层。",
      "几条鲫鱼把嘴探出水面，急促地张合。不是那种悠闲的换气，而是一下接一下，像是在跟空气抢时间。",
      "水蚤升到了近水面，密密麻麻挤在那一层氧气稍微多一点的地方。它们弹跳的幅度变小了，像被什么压着。",
      "田螺从石头上滑下来，翻倒在泥里，没有翻回去。壳口微张，里面的软体轻轻抽搐了一下。",
      "池塘闷住了。连水草都不怎么冒泡了，平时那串细细的气泡断了，很久才冒上来一颗。",
    ],
    ["high_nutrients"]: [
      "水色发绿，浓得有些黏稠。光只穿得进一半，水底的一切都模糊了轮廓。",
      [
        "水藻疯长，绿丝缠成一团一团，在水里轻轻拉扯，像在争抢最后的光。",
        ["水藻"],
      ],
      "池水绿得不正常，空气里浮着一股生腥气。水草上挂满了黏糊糊的绿絮，随波晃着。",
      [
        "水藻的绿浓得发暗，不再是翠的，而是一种沉甸甸的墨绿。它们在水中膨胀，挤占了所有能挤的空间。",
        ["水藻"],
      ],
      "水草上挂满了黏糊糊的绿絮，越长越长，随波晃荡。有几缕从茎上断开，慢慢漂向更浑的地方。",
    ],
    ["high_detritus"]: [
      "水底积着一层厚厚的腐叶，踩上去会陷下去。腐气从淤泥里往上冒，在水面碎成细密的气泡。",
      [
        "池底黏糊糊的，碎屑堆成了团。水蚯蚓在底下蠕动，密密麻麻的红丝时隐时现。",
        ["水蚯蚓"],
      ],
      "水面漂着碎叶和半腐的草茎，水色发黄。稍一搅动，沉底的碎屑就翻上来，水更浑了。",
      [
        "池底积了厚厚一层腐叶，水蚯蚓在里面钻来钻去，把碎屑拱得不停翻动。泥面上密密麻麻全是它们扭动的红丝。",
        ["水蚯蚓"],
      ],
      "水面不时冒出一串气泡，带着腐泥的味道。碎屑在水底慢慢分解，释放出看不见的东西。",
    ],
    ["biodiverse"]: [
      "池塘从来没有这样挤过。从水底到水面，每一层都有生命在忙自己的事。",
      [
        "鱼群在水草间穿梭，田螺在石面上缓缓爬过，岸边草丛里窸窣作响。池塘活了。",
        ["田螺"],
      ],
      [
        "眼睛不知道该往哪里放。水蚤在光柱里跳动，远处野鸭划开水面，到处都有动静。",
        ["水蚤", "野鸭"],
        $DAYLIGHT_WEATHERS,
      ],
      [
        "水黾在水面压出一圈圈细纹，鲫鱼在中间水层穿梭，田螺在水底慢慢犁过石头。池塘的每一层都有人值班。",
        ["水黾", "鲫鱼", "田螺"],
      ],
      [
        "青蛙蹲在睡莲叶上叫了一声，蜻蜓从芦苇尖上弹出去，翠鸟在枯枝上偏了偏头。到处都有眼睛盯着水面，到处都有影子在被盯。",
        ["青蛙", "睡莲", "蜻蜓成虫", "芦苇", "翠鸟"],
      ],
      [
        "食物链一刻不停地转着。水蚤啃水藻，鲫鱼追水蚤，鲤鱼在深处等它的那份。一环咬着另一环，谁也没闲着。",
        ["水蚤", "水藻", "鲫鱼", "鲤鱼"],
      ],
    ],
    ["settler"]: [
      [
        "乌龟趴在那块老石头上，闭着眼。周围的喧嚣跟它没关系，它一动不动。",
        ["流浪乌龟"],
      ],
      [
        "枯枝上蹲着那道蓝影。翠鸟守着池塘，像守着自己的领地，很久了。",
        ["翠鸟"],
      ],
      [
        "苍鹭站在浅水里，长颈微曲。它不动，整个池塘的时间都跟着慢了半拍。",
        ["苍鹭"],
      ],
      [
        "芦苇丛里静得不太对劲。水蛇盘在根部，青蛙都绕到对岸去了，田鼠也不敢从那片苇根旁边过。",
        ["水蛇"],
      ],
      [
        "野鸭并排划过水面，身后两道波纹渐渐合成一片。它们游过的地方，浮萍缺了几块，边缘参差。",
        ["野鸭"],
      ],
      [
        "螃蟹在水底横着走，大钳子拖过泥沙，留下一道歪歪的痕。石缝外面堆着新挖出来的碎泥，一小堆一小堆。",
        ["螃蟹"],
      ],
    ],
    ["default"]: [
      [
        "水面平静，光线在水底缓缓移动。一切都按着自己的节奏，不快不慢。",
        [],
        $DAYLIGHT_WEATHERS,
      ],
      "池塘安静地呼吸着。没有大事发生，细小的生命在各自的角落里忙着。",
      [
        "天光落在水上，碎成一片细鳞。水底的世界不紧不慢，自顾自地转着。",
        [],
        $DAYLIGHT_WEATHERS,
      ],
      [
        "池塘没有什么特别的事。水蚤在光柱里跳，田螺在石头上爬，一切和昨天差不多，大概明天也一样。",
        ["水蚤", "田螺"],
        $DAYLIGHT_WEATHERS,
      ],
      "风轻轻推了一下水面，涟漪从东岸荡到西岸，碰到岸边又荡回来。鱼在水草间打了个转，又游回原来的位置。",
      [
        "天光落在水上，碎成一片细鳞。水底的世界不紧不慢，自顾自地转着。今天没有大事发生，这就很好。",
        [],
        $DAYLIGHT_WEATHERS,
      ],
    ],
  };
  $OBSERVE_SETTLER_NAMED = {
    ["流浪乌龟"]: plus(
      $_named_versions(
        [at(at($OBSERVE_AMBIENT, "settler"), 0)],
        [["乌龟", "{nickname}"]],
      ),
      [
        "{nickname}趴在那块石头上，四只脚摊开。光斑从壳上慢慢移过去，它连头都没转。",
        "石头上{nickname}伸长脖子，对准太阳的方向。眼睛闭着，嘴巴微微张开一条缝。",
        "{nickname}从石头上滑进水里，划了几下又爬上另一块石头。壳上的水痕很快就干了。",
        "下午的光斜过来，{nickname}把头和脚都缩进壳里一半。石头上就剩一个安静的圆。",
      ],
    ),
    ["翠鸟"]: plus(
      $_named_versions(
        [at(at($OBSERVE_AMBIENT, "settler"), 1)],
        [["翠鸟", "{nickname}"]],
      ),
      [
        "{nickname}在枯枝上理了理翅膀，蓝羽顺下去又翘起来。水面没什么动静，它就那么待着。",
        "光打在{nickname}背上，蓝得发绿。它偏头看了看水下，没动，又把头转回去了。",
        "{nickname}甩掉羽尖的水珠，爪子在枯枝上蹭了几下。风过来的时候，它眯了眯眼。",
        "水面静了很久。{nickname}在枝头把喙藏进胸前的羽毛里，只露出一小截蓝色。",
      ],
    ),
    ["苍鹭"]: plus(
      $_named_versions(
        [at(at($OBSERVE_AMBIENT, "settler"), 2)],
        [["苍鹭", "{nickname}"]],
      ),
      [
        "{nickname}单腿立在浅水处，脖子缩成一道弯。水没过它的细腿，纹丝不动。",
        "风吹过苇丛，{nickname}的冠羽轻轻晃了一下。它的喙尖离水面只差一点，就那么停着。",
        "{nickname}慢慢把一只腿从水里提起来，换了一边。整个过程水都没响一声。",
        "暮色漫下来的时候，{nickname}还站在浅滩上。影子拉得比它本身长了好几倍。",
      ],
    ),
    ["水蛇"]: plus(
      $_named_versions(
        [at(at($OBSERVE_AMBIENT, "settler"), 3)],
        [["水蛇", "{nickname}"]],
      ),
      [
        "{nickname}从石缝探出半个头，信子吐了两下又缩回去。水面只荡开几圈细纹。",
        "芦苇根上缠着一截鳞光。{nickname}盘得很松，头搭在身子上，半天没动过。",
        "{nickname}在水面划了一道细痕，游到池塘中间停了停，又折回原来的石缝。",
        "水底的阴影里，{nickname}把自己盘成了一圈。信子偶尔探出来，又收回去。",
      ],
    ),
    ["野鸭"]: [
      "{nickname}划过水面，身后两道波纹渐渐合成一片。它游过的地方，浮萍缺了几块，边缘参差。",
      "{nickname}在水面漂着，偶尔把喙伸进水里滤几下。涟漪从它身下慢慢荡开。",
      "风推着{nickname}往池塘西角漂。它没划水，就那么浮着，随浪晃。",
      "{nickname}把头埋进翅膀里，在水面上缩成一团褐色。漂了很久，位置都没怎么变。",
      "{nickname}抖了抖尾羽，几滴水珠落回池塘。它伸长脖子看了看四周，又把头收回翅膀里。",
    ],
    ["螃蟹"]: plus(
      $_named_versions(
        [at(at($OBSERVE_AMBIENT, "settler"), 5)],
        [["螃蟹", "{nickname}"]],
      ),
      [
        "{nickname}从洞口侧身挤出来，在沙地上停了一下。螯举到半空，又放下了。",
        "沙地上{nickname}横着走了几步，留下一行浅孔。走到水边沾了沾水，又横着走回去。",
        "{nickname}守在洞口，两只螯搭在沙地上。一片碎浪漫上来，淹过它的壳沿，它没退。",
        "潮线退下去以后，{nickname}从洞里探出螯。左右晃了晃，夹住一缕水草拖进洞里。",
      ],
    ),
  };
  $WEATHER_ONGOING = {
    ["干旱"]: [
      "水位退下去一大截，泥岸干裂出密密的纹路，像一张渴了很久的嘴。池塘还在缩小。",
      "裂缝越来越宽。水线以下的石头露了出来，上面晒着干掉的螺壳，空空地对着天。",
      "水越来越浅，鱼群挤在中央那一小片深水里。已经没有多少地方可以游了。",
    ],
    ["热浪"]: [
      "水面蒸着薄薄的热气，水热得发黏。鱼都沉在最深的阴影里，一动不动。",
      "连蝉都哑了。水面纹丝不动，热气让远处的芦苇看起来在轻轻发抖。",
      "池塘在喘。水底耗尽了氧气，鱼群浮上来，嘴一张一合，向空气讨一口呼吸。",
    ],
    ["暴雨"]: [
      "雨砸在水面上，一刻也不停。浑浊的泥水从四面八方涌进来，水面被砸得粉碎。",
      "池塘涨得认不出来了。岸边的草淹在水下，雨还在灌，水面一寸一寸地往岸上逼。",
      "暴雨不停。水色浑黄，泥沙悬在水中久久不沉，池塘变成了一锅搅不完的浊汤。",
    ],
    ["洪水"]: [
      "上游的水翻涌而下，裹着断枝和碎叶，把池塘冲得面目全非。",
      "水位猛涨，岸的界线消失了。洪水带着泥沙灌进来，水底的一切都被搅了起来。",
      "洪水汹涌，池塘变成浑黄一片。什么都在漂，什么都站不住。",
    ],
    ["下雨"]: [
      "雨丝细细地落进水里，水面泛起密密的涟漪。池塘在慢慢喝饱。",
      "雨还在下。空气凉了下来，水面涨了一点点，鱼群游得比昨天自在了些。",
      "雨声不断。水线一点点爬回泥岸，干裂的纹路重新被水淹没，池塘在恢复。",
    ],
  };
  $WATER_DEGRADE = {
    ["green"]: [
      "水色一天比一天绿，浓得像泡过久的茶。石头和水草都蒙上了一层绿翳。",
      "绿从水底漫上来，不是水藻的翠，而是一种浑浊的、发腥的绿。",
    ],
    ["turbid"]: [
      "水浑得像搅过的泥浆，看不透半寸。水里的动静全凭猜。",
      "泥沙悬着，久久不沉。所有轮廓都泡软了，池塘变成了一池模糊的暗影。",
    ],
    ["smell"]: [
      "空气里浮着一股腥气，不是草腥，是腐的腥。水面偶尔冒出一串黏稠的气泡。",
      "池水闻起来闷闷的，带着一股臭味。水底在慢慢腐败，连野鸭都游到了上风处。",
    ],
    ["foam"]: [
      "水面浮着一层细密的白泡，聚在岸边和水草周围，风吹不散。",
      "气泡从水底一串串升上来，在水面堆成一小片浮沫，黏稠，微微发亮。",
    ],
  };
  $EUTROPHICATION_TEXT = [
    "水色有些不对了。不是清澈的，带着一点隐约的绿。",
    "岸边的石头上多了一层滑腻的绿膜，薄得几乎看不出来，但手指一摸就是。",
    "水底泛着淡淡的绿意，像是有什么正在从看不见的地方慢慢长出来。",
    "水草上挂了一层黏糊糊的绿絮，极薄，在水里轻轻晃着，拉成细长的丝。",
    "水面不再是透亮的了。光穿下去的时候，在半途就被染成了淡绿色。",
  ];
  $RECOVERY_TEXT = {
    ["水藻"]:
      "石头上又冒出了一层薄薄的绿。不知道从哪里来的，光一照，就铺开了。",
    ["浮萍"]:
      "水面漂来几片浮萍，小小的，嫩绿嫩绿的。像是风吹来的，又像是水自己生出来的。",
    ["芦苇"]:
      "岸边冒出一个尖，卷得紧紧的。几天后它就会展开，谁也不记得这里曾经有过芦苇。",
    ["睡莲"]:
      "水底有什么在往上长。一根嫩茎，卷着叶尖，从淤泥里慢慢升起来。它回来了。",
    ["水蚤"]:
      "光柱里又有了跳动的影子。先是几只，然后是一小群，细小的身子一顿一顿地弹着。",
    ["田螺"]:
      "石头上多了一道浅浅的爬痕，湿湿的，亮了一下就干了。一颗田螺正慢慢挪过石面。",
    ["孑孓"]: "水面下又有了扭动的小身子，一屈一伸，尾巴朝上轻轻摆着。",
    ["蝌蚪"]:
      "浅水边多了几颗黑豆似的小东西，挤在一起，圆圆的脑袋笨拙地撞来撞去。",
    ["淡水虾"]:
      "石缝里有什么弹了一下。透明的身子一闪，又缩回去了。一只淡水虾，小小的。",
    ["蜻蜓幼虫"]:
      "淤泥里，一双凸眼露了出来。一只蜻蜓幼虫伏在那里，一动不动，像等了很久。",
    ["鲫鱼"]:
      "一道银光在水草丛里闪了一下。又闪了一下。一条鲫鱼，小小的，侧着身子游过。",
    ["泥鳅"]:
      "淤泥动了动，钻出一条滑溜溜的影子。胡须探了探，又钻进另一片浑雾里。",
    ["青蛙"]: "暮色里，一声短促的蛙鸣试探般地响了一下。停了很久，又响了一声。",
    ["蟾蜍"]:
      "泥地里蹲着一团粗糙的影子，鼓着眼。像是从泥里自己长出来的，一动不动。",
    ["水黾"]:
      "水面被踩出几个浅浅的凹坑。一只水黾站在水上，长腿压出细密的水印，轻轻晃着。",
    ["鲤鱼"]:
      "深水里荡开一圈涟漪，宽大而缓慢。底下有什么在转身，鳞光一闪，又沉下去了。",
    ["田鼠"]: "草丛里一阵窸窣，一颗小脑袋探出来，胡须抖了抖，又缩回去了。",
    ["蚊子"]:
      "一只蚊子停在芦苇尖上，翅膀轻轻颤着。然后另一只飞过来，在它旁边停下。",
    ["水蚯蚓"]:
      "泥面上扭动着几条红色的细丝。不知道从哪里冒出来的，一团一团，慢慢蠕动着。",
    ["河蚌"]:
      "淤泥上隆起一小块，壳缝微张。水从那里流进去，又从另一边流出来。一只河蚌，不知道什么时候到的。",
  };
  $VISITOR_MISS = {
    ["翠鸟"]: [
      "翠鸟扎进水里，又空空地窜回来。池塘里没有它要找的银亮影子。",
      "它在那根枯枝上等了很久。水面下什么也没有。翠鸟终于飞走了，带着一身空落落的蓝。",
    ],
    ["苍鹭"]: [
      "苍鹭在浅水里站了很久，长喙始终没有刺下去。水里没有鱼经过。它慢慢收拢翅膀，飞远了。",
      "浅水区空空荡荡。苍鹭换了几处位置，最终还是展开宽大的翅膀，朝别处飞去了。",
    ],
    ["池鹭"]: [
      "池鹭踩着浮萍走了几步，低头盯着水下。没有泥鳅。它又盯了一会儿，默默飞走了。",
      "池鹭的长喙悬在水面之上，停住了。淤泥里什么动静也没有。它收回了脖子，轻轻飞起。",
    ],
    ["白鹭"]: [
      "白鹭在浅水里来来回回翻找，什么也没找到。它停了片刻，展开修长的白翅飞远了。",
      "泥底静悄悄的。白鹭的长腿在水中站了很久，终于抬起，一步一步走出了池塘。",
    ],
    ["流浪猫"]: [
      "流浪猫蹲在岸边，爪子在水中捞了又捞。什么也没有。它甩甩爪子，悻悻地走了。",
      "猫盯了很久的水面，尾巴轻轻甩着。水里没有鱼影闪过。它站起来，钻进草丛不见了。",
    ],
  };
  $SETTLER_ABSENT_NAMED = {
    ["翠鸟"]: $_named_versions(at($VISITOR_MISS, "翠鸟"), [
      ["翠鸟", "{nickname}"],
      ["它在", "{nickname}在"],
    ]),
    ["苍鹭"]: $_named_versions(at($VISITOR_MISS, "苍鹭"), [
      ["苍鹭", "{nickname}"],
      ["苍鹭", "{nickname}"],
    ]),
  };
  $_HIDDEN_HINTS = {
    ["mosquito_high"]: [
      "傍晚，一团蚊蚋从芦苇丛上方升起，比昨天密了一倍。它们在水面上空织成一片薄雾，嗡鸣声盖过了蛙叫。",
      "水面上的孑孓密密麻麻，尾巴朝上轻轻摆动，把浅水区搅得微微发颤。它们太挤了，有的被挤到了水草叶子上。",
      "蚊子在暮色里聚成柱状，在水面上方旋转。空气里全是细密的嗡鸣，池塘像是被一层会叫的薄纱罩住了。",
    ],
    ["mosquito_low"]: [
      "傍晚很安静。水面上的孑孓稀稀落落，几只在浅水处扭动，扭动的幅度也小，像是没有力气。",
      "夜色降临，空中没有升起那团熟悉的蚊蚋。水面空荡荡的，只有风在上面画纹。",
      "芦苇丛边没有蚊子盘旋。蜻蜓在水面上空飞了好几圈，喙里始终是空的。",
    ],
    ["dragonfly_high"]: [
      "芦苇枝头停满了蜻蜓，一根枯茎上歇着三四只。风一过，它们同时振翅，空中全是闪光的薄翼。",
      "蜻蜓在水面上空盘旋，密度比平时大了许多。它们互相追逐，偶尔撞在一起，发出细小的翅翼摩擦声。",
      "空中到处是蜻蜓掠过的影子。它们飞得很低，翅膀在光下闪成一片细碎的虹彩，水面被它们的俯冲搅得没有一刻平静。",
    ],
    ["dragonfly_low"]: [
      "芦苇枝头空落落的。往年这个时候总有蜻蜓停在上面晒翅膀，今年只有风穿过枯茎的声音。",
      "水面上空很冷清。一只蜻蜓孤零零地盘旋了半圈，落在芦苇尖上，翅膀合拢，很久没有飞起来。",
      "蜻蜓幼虫在水底伏了很久，但水面上再也没有出现它们羽化后的影子。空中那片闪光的薄翼消失了。",
    ],
    ["bacteria_high"]: [
      "底泥里不停地冒着气泡，一串接一串，在水面碎成黏稠的浮沫。水底像在发酵，腐气从淤泥深处往上翻涌。",
      "水色发浑，不是泥沙的那种浑，而是一种黏糊糊的白浊。石头和水草上都蒙着一层滑腻的膜。",
      "水面聚着一层细密的白泡，堆在岸边和水草周围，风吹不散。水底积着厚厚一层絮状的沉淀，微微颤动。",
    ],
    ["bacteria_low"]: [
      "水底的碎屑积了很久，还是原来的样子。落叶沉在泥里，边缘完整，没有被分解的痕迹。",
      "水色清得不正常。不是清澈的清，是一种没有生命的清——水底什么都在，但什么都不在变化。",
      "泥面上静悄悄的。那些细小的分解者似乎消失了，腐叶堆在那里，不再继续腐烂，像是在等什么。",
    ],
  };
  $EXTINCT_MEMORY = {
    ["水藻"]: "池塘曾经绿意盎然，水藻如林，如今石面上空空荡荡。",
    ["浮萍"]: "水面上那层细碎的绿毯散尽了，风再吹来，只有空荡的水光。",
    ["芦苇"]: "岸边那些在风里沙沙作响的苇秆，一棵也看不到了。",
    ["水蚤"]: "曾几何时，水蚤密密麻麻，光柱里全是跳动的影子。",
    ["田螺"]: "水底的石头上不再有那些缓慢移动的壳，黏液痕早已干涸。",
    ["孑孓"]: "水面下那些一扭一扭的小虫消失了，静水恢复了彻底的安静。",
    ["鲫鱼"]:
      "池塘曾经银光闪闪，鲫鱼群倏地转向时翻起一片碎光。如今深水空空荡荡。",
    ["蝌蚪"]: "浅水边那些黑豆般挤在一起的蝌蚪，再也不会出现了。",
    ["蜻蜓幼虫"]: "淤泥里的伏击者消失了，水底再也看不到那双警觉的眼。",
    ["青蛙"]: "暮色里再也没有蛙鸣试探般地响起，池塘的黄昏忽然变轻了。",
    ["田鼠"]: "芦苇丛间的兽径渐渐被风吹平，再也没有窸窣的响动从深处传来。",
    ["鲤鱼"]: "深水里曾经掠过巨大的暗影，鲤鱼翻身的浑雾再也不会升起。",
    ["蚊子"]: "水面上的嗡鸣消失了，黄昏变得干净，也变空了。",
    ["蜻蜓成虫"]: "水面上再也不见那道闪光的掠影，芦苇枝头空落落的。",
    ["泥鳅"]: "淤泥里不再有钻来钻去的影子，水底的浑雾从此平息了。",
    ["淡水虾"]: "石缝里空了。那些透明的小东西弹走之后，再也没有弹回来。",
    ["河蚌"]: "水底的壳合上了。再也没有蚌壳翕动，过滤出那一线清水。",
    ["水黾"]: "水面上的细密水印消失了，风平浪静，却少了一层轻功。",
    ["睡莲"]:
      "圆叶枯了，白花谢了。水面重新变得空旷，再也没有青蛙蹲在上面的沉一沉。",
    ["水蚯蚓"]: "淤泥表面那层细密的红蠕消失了，水底不再微微颤动。",
    ["蟾蜍"]:
      "干裂的泥地里再没有那个满身干土的身影，夜里那声闷闷的呱叫也听不到了。",
  };
  $SEASONS = ["春", "夏", "秋", "冬"];
  $SEASON_LEN = 30;
  $YEAR_LEN = times($SEASON_LEN, 4);
  $SEASON_ENV = {
    ["春"]: {
      ["water_temp"]: 18,
      ["light"]: 0.85,
      ["desc"]: "光斜斜照进来，水开始暖了。",
      ["desc_pool"]: [
        ["光斜斜照进来，水开始暖了。", [], $SUNLIGHT_WEATHERS],
        "水开始暖了，岸边的嫩芽舒展开来。",
      ],
    },
    ["夏"]: {
      ["water_temp"]: 28,
      ["light"]: 1.0,
      ["desc"]: "日光白得晃眼，水面蒸起一层薄薄的热气。",
      ["desc_pool"]: [
        ["日光白得晃眼，水面蒸起一层薄薄的热气。", [], $SUNLIGHT_WEATHERS],
        "水温升了，水面蒸起一层薄薄的热气。",
      ],
    },
    ["秋"]: {
      ["water_temp"]: 16,
      ["light"]: 0.7,
      ["desc"]: "一片黄叶落在水面上，光变软了。",
    },
    ["冬"]: {
      ["water_temp"]: 3,
      ["light"]: 0.45,
      ["desc"]: "寒气从水面蔓延到池底，冰凌在岸边聚拢。",
    },
  };
  // engine.py:2036
  function $season_of($turn: any): any {
    return at($SEASONS, mod(floorDiv($turn, $SEASON_LEN), 4));
  }
  $WEATHER_SEASON_PROB = {
    ["春"]: {
      ["晴"]: 25,
      ["多云"]: 22,
      ["阴"]: 18,
      ["小雨"]: 13,
      ["雨"]: 7,
      ["雾"]: 5,
      ["大风"]: 5,
      ["梅雨"]: 5,
    },
    ["夏"]: {
      ["晴"]: 40,
      ["多云"]: 18,
      ["阴"]: 12,
      ["小雨"]: 10,
      ["雨"]: 8,
      ["雾"]: 2,
      ["大风"]: 5,
      ["梅雨"]: 5,
    },
    ["秋"]: {
      ["晴"]: 30,
      ["多云"]: 22,
      ["阴"]: 18,
      ["小雨"]: 10,
      ["雨"]: 5,
      ["雾"]: 8,
      ["大风"]: 7,
    },
    ["冬"]: {
      ["晴"]: 25,
      ["多云"]: 23,
      ["阴"]: 18,
      ["小雨"]: 5,
      ["雾"]: 4,
      ["大风"]: 8,
      ["雪"]: 12,
      ["大雪"]: 5,
    },
  };
  $WEATHER_ENV_MOD = {
    ["晴"]: [1.0, 0.2, 0.0, 0.0, 0.0],
    ["多云"]: [0.85, 0.0, 0.0, 0.0, 0.0],
    ["阴"]: [0.7, -0.1, 0.0, 0.0, 0.0],
    ["小雨"]: [0.6, -0.2, 0.1, 0.3, 0.01],
    ["雨"]: [0.5, -0.3, 0.15, 1.0, 0.03],
    ["雪"]: [0.4, -0.3, 0.0, 0.0, 0.0],
    ["大雪"]: [0.2, -0.5, 0.0, 0.0, 0.0],
    ["大风"]: [1.0, -0.2, 0.25, 0.1, 0.02],
    ["雾"]: [0.6, -0.1, 0.0, 0.0, 0.0],
    ["梅雨"]: [0.55, -0.15, 0.1, 0.8, 0.02],
    ["春寒"]: [0.8, -3.0, 0.0, 0.0, 0.0],
    ["秋霜"]: [0.85, -1.0, 0.0, 0.0, 0.0],
  };
  $WEATHER_BIRTH = {
    ["晴"]: { ["水黾"]: 1.1 },
    ["小雨"]: { ["青蛙"]: 1.12, ["孑孓"]: 1.1, ["蟾蜍"]: 1.1 },
    ["雨"]: { ["青蛙"]: 1.15, ["孑孓"]: 1.12 },
  };
  $WEATHER_DEATH = {
    ["晴"]: { ["蜻蜓成虫"]: 0.92 },
    ["阴"]: { ["蚊子"]: 0.95 },
    ["雨"]: { ["水黾"]: 1.1 },
    ["雪"]: { ["浮萍"]: 1.1 },
    ["大雪"]: { ["浮萍"]: 1.15 },
    ["大风"]: { ["蚊子"]: 1.08, ["水黾"]: 1.1 },
    ["雾"]: { ["蜻蜓成虫"]: 1.05 },
  };
  $WEATHER_TEXT = {
    ["晴"]: [
      "阳光直直落在水面上。",
      "日头很好，水面亮得晃眼。",
      "光一路照到水底，影子清清楚楚。",
    ],
    ["多云"]: [
      "云在天上慢慢走，光一阵明一阵暗。",
      "日头被云遮了半边。",
      "水面的光斑忽明忽灭。",
    ],
    ["阴"]: [
      "天色灰沉沉的。",
      "云压得很低，水面没什么光。",
      "整天都没见着太阳。",
    ],
    ["小雨"]: [
      "细雨落在水面上，一圈圈散开。",
      "雨丝很轻，落下去几乎没有声音。",
      "水面上密密麻麻的小坑。",
    ],
    ["雨"]: [
      "雨点密密地落进水里。",
      "雨下得很实，水面一直在响。",
      "雨水顺着岸边流进池塘。",
    ],
    ["雾"]: [
      "薄雾笼在水面上，岸边的轮廓模糊了。",
      "雾很厚，看不见对岸。",
      "水汽浮起来，把什么都裹住了。",
    ],
    ["大风"]: [
      "风掠过水面，涟漪层层荡开。",
      "风把水面吹皱了，浮萍挤到了一边。",
      "岸边的芦苇被压得很低。",
    ],
    ["雪"]: [
      "细雪落在冰面上。",
      "雪一片片落进水里，转眼就没了。",
      "岸边积了一层薄薄的白。",
    ],
    ["大雪"]: [
      "大雪把池塘盖住了，只剩一片白。",
      "雪下得看不清水面。",
      "雪压在冰上，光透不下去。",
    ],
    ["梅雨"]: [
      "雨断断续续下了好些天，天一直没放晴。",
      "空气里全是水，什么都是潮的。",
      "云压了很多天，没有要散的意思。",
    ],
    ["春寒"]: [
      "倒春寒来了，水面浮着一层寒气。",
      "本该暖起来的日子，风又冷了回去。",
      "水比昨天更凉，草芽缩着不动。",
    ],
    ["秋霜"]: [
      "夜里落了霜，岸边草叶结着白边。",
      "霜降在池边，草色一夜转白。",
      "清早的霜气还没散。",
    ],
  };
  $ACHIEVEMENTS = {
    ["初生之池"]: "首次投放物种",
    ["食物链初成"]: "同时存在生产者、消费者、捕食者",
    ["稳定生态"]: "连续 30 天无物种归零",
    ["生物多样性"]: "同时存在 8 种以上物种",
    ["大丰收"]: "鲤鱼数量达到 5 条以上",
    ["蛙鸣之夜"]: "青蛙数量达到 10 只以上",
    ["蚊灾"]: "蚊子数量失控超过阈值",
    ["翻塘"]: "经历一次溶氧暴跌导致的大规模死亡",
    ["四季轮回"]: "经历完整的一年（120 回合）",
    ["萤光之夜"]: "触发萤火虫大爆发事件",
    ["不速之客"]: "流浪乌龟定居池塘",
    ["造物主的耐心"]: "连续 100 天不做任何干预",
    ["仙鹤降临"]: "在薄雾中见到了仙鹤",
    ["水下花园"]: "睡莲和水藻共存超过 30 天",
    ["底栖王国"]: "泥鳅、水蚯蚓、河蚌同时存在",
    ["水华危机"]: "经历了一次水华",
    ["共生之池"]: "同时存在 15 种以上物种",
    ["睡莲花开"]: "盛夏里睡莲第一次开花",
    ["疫病爆发"]: "经历了一次疫病",
    ["池塘二代"]: "第一次在池塘见证定居者的后代",
    ["第一次翻塘"]: "经历过 DO<1.5 的翻塘事件",
    ["驱逐者"]: "成功赶走巴西龟",
    ["生态平衡"]: "通过引入天敌解决了一次生物灾害",
    ["后会有期"]: "第一次有定居者离开",
    ["留不住的"]: "累计3位定居者离开",
    ["空巢"]: "所有定居者同时为0（曾有过定居者）",
    ["蛇去楼空"]: "水蛇离开累计3次",
    ["不辞而飞"]: "翠鸟离开累计3次",
    ["鹭过无痕"]: "苍鹭离开累计3次",
    ["龟去来兮"]: "流浪乌龟离开累计3次",
    ["嘎然而止"]: "野鸭离开累计3次",
    ["蟹蟹再见"]: "螃蟹离开累计3次",
    ["如期而至"]: "旧影落回老地方。",
    ["回头客"]: "第三次旧影归位。",
    ["宾至如归"]: "六种故人都来过。",
    ["旧巢新燕"]: "新来的那位，动作很像。",
    ["🍊特供 · 蛇我而去"]: "纪念静静与面条，感谢你发现了水蛇冬眠的Bug。",
    ["小荷才露"]: "池塘初见起色。",
    ["鱼跃鸢飞"]: "满池生机。",
    ["明镜止水"]: "水清明如镜。",
    ["水清鱼读月"]: "水清鱼读月，山静鸟谈天。",
    ["一潭死水"]: "这潭水，死了。",
    ["眼看他楼塌了"]: "眼看他起朱楼，眼看他宴宾客。",
    ["破罐破摔"]: "塘臭了，你还每天来看。",
  };
  $EXCLUSIVE_ACHIEVEMENTS = { ["🍊特供 · 蛇我而去"]: "783" };
  // engine.py:2164
  function $_visible_achievements($state: any): any {
    let $player_id: any;
    let $unlocked: any;
    $unlocked = $set(method($state, "get", "achievements", []));
    $player_id = method($state, "get", "player_id");
    $player_id = truth($player_id != null) ? $str($player_id) : null;
    return Array.from(
      (function* (): Generator<any> {
        for (const [$name, $condition] of iter(method($ACHIEVEMENTS, "items")))
          if (
            truth(
              or(
                () => !inside($name, $EXCLUSIVE_ACHIEVEMENTS),
                () => eq(at($EXCLUSIVE_ACHIEVEMENTS, $name), $player_id),
                () => inside($name, $unlocked),
              ),
            )
          )
            yield [$name, $condition];
      })(),
    );
  }
  $SETTLER_LEAVE_ACHIEVEMENTS = {
    ["水蛇"]: "蛇去楼空",
    ["翠鸟"]: "不辞而飞",
    ["苍鹭"]: "鹭过无痕",
    ["流浪乌龟"]: "龟去来兮",
    ["野鸭"]: "嘎然而止",
    ["螃蟹"]: "蟹蟹再见",
  };
  // engine.py:2192
  function $fresh_state($seed: any): any {
    let $pops: any;
    $pops = Object.fromEntries(
      (function* (): Generator<any> {
        for (const $name of iter($SPECIES)) yield [$name, 0.0];
      })(),
    );
    $pops["细菌"] = $float(at(at($SPECIES, "细菌"), "init"));
    return {
      ["version"]: 2,
      ["seed"]: $int($seed),
      ["rng_state"]: band($int($seed), 4294967295),
      ["turn"]: 0,
      ["populations"]: $pops,
      ["env"]: {
        ["water_temp"]: 18.0,
        ["dissolved_oxygen"]: 9.0,
        ["light"]: 0.85,
        ["nutrients"]: 15.0,
        ["detritus"]: 0.0,
        ["turbidity"]: 0.05,
      },
      ["cohorts"]: Object.fromEntries(
        (function* (): Generator<any> {
          for (const $name of iter($SPECIES))
            if (truth(method(at($SPECIES, $name), "get", "lifecycle")))
              yield [$name, []];
        })(),
      ),
      ["season"]: "春",
      ["weather"]: "晴",
      ["meiyu_remaining"]: 0,
      ["meiyu_days"]: 0,
      ["meiyu_sub"]: null,
      ["seen"]: [],
      ["achievements"]: [],
      ["flags"]: {
        ["days_no_extinction"]: 0,
        ["days_no_intervention"]: 0,
        ["turtle_resident"]: false,
        ["clear_streak"]: 0,
        ["clear_ever"]: false,
        ["lily_streak"]: 0,
        ["garden_streak"]: 0,
        ["experienced_drought"]: false,
        ["duck_visits"]: 0,
        ["score_ge85_streak"]: 0,
        ["score_lt15_streak"]: 0,
        ["score_peak"]: 0,
        ["ice_on"]: false,
        ["had_lily"]: false,
        ["lily_bloom_year"]: -1,
        ["do_alerted"]: false,
        ["crack_count"]: 0,
        ["shelter_used"]: false,
        ["brazilian_turtle"]: null,
        ["apple_snail"]: null,
        ["water_hyacinth"]: null,
        ["ai_expel_count"]: 0,
        ["human_expel_count"]: 0,
        ["human_snail_catch_count"]: 0,
        ["human_crack_count"]: 0,
        ["ice_suffocation"]: 0,
        ["ice_total_days"]: 0,
        ["ice_attempt_day"]: -1,
        ["ice_human_attempted"]: false,
        ["ice_ai_attempted"]: false,
        ["ice_attempt_roll"]: null,
        ["ice_attempt_success"]: false,
      },
      ["log"]: [],
      ["pending_pause"]: null,
      ["settlers"]: [],
      ["next_settler_id"]: 1,
      ["breed_year"]: {},
      ["unlocked_species"]: $list($STARTER_SPECIES),
      ["max_seen"]: {},
      ["folio"]: {
        ["species"]: {},
        ["settlers"]: {},
        ["visitors"]: {},
        ["events"]: {},
        ["disasters"]: {},
      },
      ["chronicle"]: [],
      ["key_chronicle"]: [],
      ["pending_choice"]: null,
      ["pending_wait_days"]: 0,
      ["pending_human_notices"]: [],
      ["choice_cooldowns"]: {},
      ["extinct_alerted"]: [],
      ["extinct_turn"]: {},
      ["last_clean_turn"]: -999,
      ["chain"]: {},
      ["last_unlock_turn"]: -999,
      ["active_weather"]: null,
      ["disaster_count_this_season"]: 0,
      ["achievements_alerted"]: [],
      ["hibernate"]: {},
      ["diseases"]: {},
      ["disease_immune"]: {},
      ["prev_env"]: null,
      ["last_delta"]: {},
      ["history"]: [],
    };
  }
  $_STATE = null;
  // engine.py:2332
  function $_migrate($state: any): any {
    let $apple: any;
    let $base: any;
    let $bio: any;
    let $book: any;
    let $cod: any;
    let $green: any;
    let $hy: any;
    let $k: any;
    let $name: any;
    let $rat: any;
    let $s: any;
    let $v: any;
    $base = $fresh_state(method($state, "get", "seed", 12345));
    for ([$k, $v] of iter(method($base, "items"))) {
      if (truth(!inside($k, $state))) {
        $state[$k] = $v;
      }
    }
    for ($name of iter($SPECIES)) {
      method(
        at($state, "populations"),
        "setdefault",
        $name,
        $float(at(at($SPECIES, $name), "init")),
      );
    }
    for ([$k, $v] of iter(method(at($base, "env"), "items"))) {
      method(at($state, "env"), "setdefault", $k, $v);
    }
    for ([$k, $v] of iter(method(at($base, "flags"), "items"))) {
      method(at($state, "flags"), "setdefault", $k, $v);
    }
    $apple = method(at($state, "flags"), "get", "apple_snail");
    if (truth(eq($apple, "active"))) {
      at($state, "flags")["apple_snail"] = {
        ["status"]: "active",
        ["count"]: 12,
        ["human_helped"]: false,
      };
    } else {
      if (
        truth(
          and(
            () => instance($apple, "dict"),
            () =>
              inside(method($apple, "get", "status"), ["active", "clearing"]),
          ),
        )
      ) {
        method($apple, "setdefault", "count", 12);
        method($apple, "setdefault", "human_helped", false);
      }
    }
    $hy = method(at($state, "flags"), "get", "water_hyacinth");
    if (truth(instance($hy, "dict"))) {
      method(
        $hy,
        "setdefault",
        "outbreak_cover",
        method($hy, "get", "cover", 0.04),
      );
      method($hy, "setdefault", "human_helped", false);
    }
    $bio = method(at($state, "flags"), "get", "bio_disasters", {});
    $rat = truth(instance($bio, "dict")) ? method($bio, "get", "鼠患") : null;
    if (truth(instance($rat, "dict"))) {
      method(
        $rat,
        "setdefault",
        "outbreak_count",
        method(at($state, "populations"), "get", "田鼠", 0.0),
      );
      method($rat, "setdefault", "human_helped", false);
    }
    $green = truth(instance($bio, "dict")) ? method($bio, "get", "绿潮") : null;
    if (truth(instance($green, "dict"))) {
      method($green, "setdefault", "human_helped", false);
      method($green, "setdefault", "human_skim_total", 0.0);
      method($green, "setdefault", "skim_day_reduced", false);
    }
    if (
      truth(
        and(
          () =>
            eq(
              method(at($state, "flags"), "get", "brazilian_turtle"),
              "expelled_once",
            ),
          () => !truth(method(at($state, "flags"), "get", "ai_expel_count")),
          () => !truth(method(at($state, "flags"), "get", "human_expel_count")),
        ),
      )
    ) {
      at($state, "flags")["ai_expel_count"] = 1;
    }
    for ($name of iter(at($base, "cohorts"))) {
      method(at($state, "cohorts"), "setdefault", $name, []);
    }
    method($state, "setdefault", "settlers", []);
    method($state, "setdefault", "unlocked_species", $list($STARTER_SPECIES));
    method($state, "setdefault", "max_seen", {});
    $cod = method($state, "setdefault", "folio", {});
    for ($book of iter([
      "species",
      "settlers",
      "visitors",
      "events",
      "disasters",
    ])) {
      method($cod, "setdefault", $book, {});
    }
    method($state, "setdefault", "chronicle", []);
    method($state, "setdefault", "key_chronicle", []);
    method($state, "setdefault", "pending_choice", null);
    method($state, "setdefault", "pending_wait_days", 0);
    if (
      truth(
        !truth(
          instance(method($state, "get", "pending_human_notices"), "list"),
        ),
      )
    ) {
      $state["pending_human_notices"] = [];
    }
    method($state, "setdefault", "choice_cooldowns", {});
    method($state, "setdefault", "extinct_alerted", []);
    method($state, "setdefault", "extinct_turn", {});
    method($state, "setdefault", "chain", {});
    method($state, "setdefault", "last_unlock_turn", -999);
    method($state, "setdefault", "active_weather", null);
    method($state, "setdefault", "disaster_count_this_season", 0);
    method($state, "setdefault", "weather", "晴");
    method($state, "setdefault", "meiyu_remaining", 0);
    method($state, "setdefault", "meiyu_days", 0);
    method($state, "setdefault", "meiyu_sub", null);
    method(
      $state,
      "setdefault",
      "achievements_alerted",
      $list(method($state, "get", "achievements", [])),
    );
    method($state, "setdefault", "hibernate", {});
    method($state, "setdefault", "diseases", {});
    method($state, "setdefault", "disease_immune", {});
    method($state, "setdefault", "prev_env", null);
    method($state, "setdefault", "last_delta", {});
    method($state, "setdefault", "history", []);
    for ($s of iter(method($state, "get", "settlers", []))) {
      method(
        $s,
        "setdefault",
        "arrive_day",
        $max(0, at($state, "turn") - method($s, "get", "age", 0)),
      );
      method($s, "setdefault", "return_records", []);
      method($s, "setdefault", "descendant_of", null);
      method($s, "setdefault", "high_health_days", 0);
    }
    $_migrate_settler_residents($state);
    $_migrate_settler_kinship($state);
  }
  // engine.py:2414
  function $_settler_reason_code($reason: any): any {
    if (truth(inside($reason, ["food", "starve"]))) {
      return "food";
    }
    if (truth(inside($reason, ["old_age", "age"]))) {
      return "old_age";
    }
    return or(
      () => $reason,
      () => "other",
    );
  }
  // engine.py:2422
  function $_parse_legacy_settler_leave($state: any, $species: any): any {
    let $body: any;
    let $day: any;
    let $entry: any;
    let $hits: any;
    let $key: any;
    let $keys: any;
    let $m: any;
    let $patterns: any;
    let $reason: any;
    let $text: any;
    let $txt: any;
    $txt = method($SETTLER_TEXT, "get", $species, {});
    $patterns = [];
    for ([$reason, $keys] of iter([
      ["food", ["starve_chron", "starve"]],
      ["old_age", ["age_chron", "age"]],
    ])) {
      for ($key of iter($keys)) {
        $body = method($txt, "get", $key);
        if (truth($body)) {
          method($patterns, "append", [$body, $reason]);
        }
      }
    }
    $hits = [];
    for ($entry of iter(
      plus(
        method($state, "get", "chronicle", []),
        method($state, "get", "key_chronicle", []),
      ),
    )) {
      $m = regex("search", "第(\\d+)天：(.*)$", $entry);
      if (truth(!truth($m))) {
        continue;
      }
      $day = $int(method($m, "group", 1));
      $body = method(method($m, "group", 2), "strip");
      for ([$text, $reason] of iter($patterns)) {
        if (truth(eq($body, $text))) {
          method($hits, "append", [$day, $reason]);
          break;
        }
      }
    }
    method($hits, "sort", { key: ($x: any) => at($x, 0) });
    return $hits;
  }
  // engine.py:2446
  function $_migrate_settler_residents($state: any): any {
    let $folio: any;
    let $life: any;
    let $match: any;
    let $parsed: any;
    let $rec: any;
    let $species: any;
    let $used: any;
    $folio = method(method($state, "get", "folio", {}), "get", "settlers", {});
    for ([$species, $rec] of iter(method($folio, "items"))) {
      method($rec, "setdefault", "residents", []);
      $parsed = $_parse_legacy_settler_leave($state, $species);
      $used = 0;
      for ($life of iter(method($rec, "get", "residents", []))) {
        method($life, "setdefault", "name", $species);
        method(
          $life,
          "setdefault",
          "species",
          method($life, "get", "name", $species),
        );
        if (truth(eq(method($life, "get", "nickname"), ""))) {
          $life["nickname"] = null;
        }
        if (
          truth(
            and(
              () => method($life, "get", "leave_day") == null,
              () => $used < $len($parsed),
            ),
          )
        ) {
          [$life["leave_day"], $life["reason"]] = at($parsed, $used);
          $used = plus($used, 1);
        } else {
          if (
            truth(
              and(
                () => method($life, "get", "reason") == null,
                () => method($life, "get", "leave_day") != null,
              ),
            )
          ) {
            $match = $next(
              (function* (): Generator<any> {
                for (const $p of iter($parsed))
                  if (truth(eq(at($p, 0), method($life, "get", "leave_day"))))
                    yield $p;
              })(),
              null,
            );
            if (truth($match)) {
              $life["reason"] = at($match, 1);
            }
          }
        }
        $life["reason"] = $_settler_reason_code(method($life, "get", "reason"));
        if (
          truth(
            and(
              () => !inside("leave_age", $life),
              () => inside("age", $life),
            ),
          )
        ) {
          $life["leave_age"] = method($life, "get", "age");
        }
        if (
          truth(
            and(
              () => !inside("age", $life),
              () => inside("leave_age", $life),
            ),
          )
        ) {
          $life["age"] = method($life, "get", "leave_age");
        }
        if (truth(method($life, "get", "leave_day") == null)) {
          $life["return_eligible"] = false;
        } else {
          if (
            truth(
              and(
                () => eq(method($life, "get", "reason"), "food"),
                () => method($life, "get", "leave_age") != null,
              ),
            )
          ) {
            method($life, "setdefault", "return_eligible", true);
          } else {
            $life["return_eligible"] = false;
          }
        }
        method($life, "setdefault", "return_records", []);
        method($life, "setdefault", "descendant_of", null);
        method($life, "setdefault", "high_health_days", 0);
      }
    }
  }
  // engine.py:2480
  function $_settler_id_number($value: any): any {
    let $match: any;
    if (truth(!truth(instance($value, "str")))) {
      return 0;
    }
    $match = regex("fullmatch", "S(\\d+)", $value);
    return truth($match) ? $int(method($match, "group", 1)) : 0;
  }
  // engine.py:2487
  function $_allocate_settler_id($state: any): any {
    let $next_id: any;
    $next_id = $max(1, $int(method($state, "get", "next_settler_id", 1)));
    $state["next_settler_id"] = plus($next_id, 1);
    return mod("S%d", $next_id);
  }
  // engine.py:2493
  function $_ensure_settler_id($state: any, $settler: any): any {
    let $settler_id: any;
    $settler_id = method($settler, "get", "settler_id");
    if (truth(!truth($settler_id))) {
      $settler_id = $_allocate_settler_id($state);
      $settler["settler_id"] = $settler_id;
    } else {
      $state["next_settler_id"] = $max(
        $int(method($state, "get", "next_settler_id", 1)),
        plus($_settler_id_number($settler_id), 1),
      );
    }
    return $settler_id;
  }
  // engine.py:2506
  function $_find_return_source_life($state: any, $settler: any): any {
    let $matches: any;
    let $named: any;
    let $nickname: any;
    let $residents: any;
    let $source: any;
    let $species: any;
    $source = method($settler, "get", "return_from");
    if (truth(!truth(instance($source, "dict")))) {
      return null;
    }
    $species = method($settler, "get", "name");
    $residents = method(
      method(
        method(method($state, "get", "folio", {}), "get", "settlers", {}),
        "get",
        $species,
        {},
      ),
      "get",
      "residents",
      [],
    );
    $matches = Array.from(
      (function* (): Generator<any> {
        for (const $life of iter($residents))
          if (
            truth(
              and(
                () =>
                  eq(
                    method($life, "get", "arrive_day"),
                    method($source, "get", "arrive_day"),
                  ),
                () =>
                  eq(
                    method($life, "get", "leave_day"),
                    method($source, "get", "leave_day"),
                  ),
              ),
            )
          )
            yield $life;
      })(),
    );
    $nickname = method($settler, "get", "nickname");
    if (truth($nickname)) {
      $named = Array.from(
        (function* (): Generator<any> {
          for (const $life of iter($matches))
            if (truth(eq(method($life, "get", "nickname"), $nickname)))
              yield $life;
        })(),
      );
      if (truth($named)) {
        $matches = $named;
      }
    }
    return truth($matches) ? at($matches, -1) : null;
  }
  // engine.py:2525
  function $_find_descendant_ancestor($state: any, $descendant: any): any {
    let $ancestor_id: any;
    let $marker: any;
    let $matches: any;
    let $residents: any;
    let $species: any;
    $marker = method($descendant, "get", "descendant_of");
    if (truth(!truth(instance($marker, "dict")))) {
      return null;
    }
    $species = or(
      () => method($marker, "get", "species"),
      () => method($descendant, "get", "name"),
    );
    $residents = method(
      method(
        method(method($state, "get", "folio", {}), "get", "settlers", {}),
        "get",
        $species,
        {},
      ),
      "get",
      "residents",
      [],
    );
    $ancestor_id = method($marker, "get", "ancestor_id");
    if (truth($ancestor_id)) {
      return $next(
        (function* (): Generator<any> {
          for (const $life of iter($residents))
            if (truth(eq(method($life, "get", "settler_id"), $ancestor_id)))
              yield $life;
        })(),
        null,
      );
    }
    $matches = Array.from(
      (function* (): Generator<any> {
        for (const $life of iter($residents))
          if (
            truth(
              and(
                () =>
                  eq(
                    method($life, "get", "leave_day"),
                    method($marker, "get", "ancestor_leave_day"),
                  ),
                () =>
                  eq(
                    method($life, "get", "nickname"),
                    method($marker, "get", "ancestor"),
                  ),
              ),
            )
          )
            yield $life;
      })(),
    );
    return truth($matches) ? at($matches, -1) : null;
  }
  // engine.py:2542
  function $_migrate_settler_kinship($state: any): any {
    let $ancestor: any;
    let $ancestor_id: any;
    let $archived: any;
    let $candidates: any;
    let $life: any;
    let $marker: any;
    let $matching_arrival: any;
    let $max_seen_id: any;
    let $named: any;
    let $nickname: any;
    let $previous: any;
    let $rec: any;
    let $records: any;
    let $residents: any;
    let $return_records: any;
    let $settler: any;
    let $source: any;
    let $source_record: any;
    let $species: any;
    $records = [];
    for ($rec of iter(
      method(
        method(method($state, "get", "folio", {}), "get", "settlers", {}),
        "values",
      ),
    )) {
      method($records, "extend", method($rec, "get", "residents", []));
    }
    method($records, "extend", method($state, "get", "settlers", []));
    $max_seen_id = $max(
      (function* (): Generator<any> {
        for (const $s of iter($records))
          yield $_settler_id_number(method($s, "get", "settler_id"));
      })(),
      { default: 0 },
    );
    $state["next_settler_id"] = $max(
      $int(method($state, "get", "next_settler_id", 1)),
      plus($max_seen_id, 1),
    );
    $archived = truth(method($state, "get", "settlers"))
      ? slice(
          $records,
          null,
          -$len(method($state, "get", "settlers", [])),
          null,
        )
      : $records;
    for ($life of iter($archived)) {
      $_ensure_settler_id($state, $life);
      method($life, "setdefault", "parent_ids", []);
      if (truth(!inside("legacy_kinship_unknown", $life))) {
        $life["legacy_kinship_unknown"] = and(
          () => eq(method($life, "get", "origin"), "born"),
          () => !truth(at($life, "parent_ids")),
        );
      }
    }
    for ([$species, $rec] of iter(
      method(
        method(method($state, "get", "folio", {}), "get", "settlers", {}),
        "items",
      ),
    )) {
      $residents = method($rec, "get", "residents", []);
      for ($life of iter($residents)) {
        if (truth(!eq(method($life, "get", "origin"), "returned"))) {
          continue;
        }
        $return_records = Array.from(
          (function* (): Generator<any> {
            for (const $record of iter(
              or(
                () => method($life, "get", "return_records"),
                () => [],
              ),
            ))
              if (
                truth(
                  and(
                    () => instance($record, "dict"),
                    () => method($record, "get", "from_leave_day") != null,
                  ),
                )
              )
                yield $record;
          })(),
        );
        if (truth(!truth($return_records))) {
          continue;
        }
        $matching_arrival = Array.from(
          (function* (): Generator<any> {
            for (const $record of iter($return_records))
              if (
                truth(
                  eq(
                    method($record, "get", "day"),
                    method($life, "get", "arrive_day"),
                  ),
                )
              )
                yield $record;
          })(),
        );
        $source_record = at(
          or(
            () => $matching_arrival,
            () => $return_records,
          ),
          -1,
        );
        $candidates = Array.from(
          (function* (): Generator<any> {
            for (const $previous of iter($residents))
              if (
                truth(
                  and(
                    () => $previous != $life,
                    () =>
                      eq(
                        method($previous, "get", "leave_day"),
                        method($source_record, "get", "from_leave_day"),
                      ),
                  ),
                )
              )
                yield $previous;
          })(),
        );
        $nickname = method($life, "get", "nickname");
        if (truth($nickname)) {
          $named = Array.from(
            (function* (): Generator<any> {
              for (const $previous of iter($candidates))
                if (truth(eq(method($previous, "get", "nickname"), $nickname)))
                  yield $previous;
            })(),
          );
          if (truth($named)) {
            $candidates = $named;
          }
        }
        if (truth(!truth($candidates))) {
          continue;
        }
        $previous = at($candidates, -1);
        $life["settler_id"] = $_ensure_settler_id($state, $previous);
        if (truth(!truth(method($life, "get", "parent_ids")))) {
          $life["parent_ids"] = $list(
            method($previous, "get", "parent_ids", []),
          );
        }
        if (truth(method($previous, "get", "legacy_kinship_unknown"))) {
          $life["legacy_kinship_unknown"] = true;
        }
      }
    }
    for ($settler of iter(method($state, "get", "settlers", []))) {
      $source = truth(eq(method($settler, "get", "origin"), "returned"))
        ? $_find_return_source_life($state, $settler)
        : null;
      if (
        truth(
          and(
            () => !truth(method($settler, "get", "settler_id")),
            () => $source,
          ),
        )
      ) {
        $settler["settler_id"] = method($source, "get", "settler_id");
      }
      $_ensure_settler_id($state, $settler);
      if (truth(!inside("parent_ids", $settler))) {
        $settler["parent_ids"] = truth($source)
          ? $list(method($source, "get", "parent_ids", []))
          : [];
      }
      if (truth(!inside("legacy_kinship_unknown", $settler))) {
        $settler["legacy_kinship_unknown"] = truth($source)
          ? $bool(method($source, "get", "legacy_kinship_unknown"))
          : and(
              () => eq(method($settler, "get", "origin"), "born"),
              () => !truth(at($settler, "parent_ids")),
            );
      }
    }
    for ($settler of iter($records)) {
      $ancestor = $_find_descendant_ancestor($state, $settler);
      if (truth(!truth($ancestor))) {
        continue;
      }
      $ancestor_id = $_ensure_settler_id($state, $ancestor);
      $marker = method($settler, "get", "descendant_of");
      $marker["ancestor_id"] = $ancestor_id;
      if (truth(!truth(method($settler, "get", "parent_ids")))) {
        $settler["parent_ids"] = [$ancestor_id];
        $settler["legacy_kinship_unknown"] = false;
      }
    }
  }
  // engine.py:2627
  function $rng_from($state: any): any {
    let $r: any;
    $r = rng(0);
    $r.state = band($int(at($state, "rng_state")), 4294967295);
    return $r;
  }
  // engine.py:2633
  function $commit_rng($state: any, $r: any): any {
    $state["rng_state"] = band($int($r.state), 4294967295);
  }
  // engine.py:2641
  function $_clamp($x: any, $lo: any, $hi: any): any {
    return $max($lo, $min($hi, $x));
  }
  // engine.py:2645
  function $_surface_cover($state: any): any {
    let $c: any;
    let $hy: any;
    let $pop: any;
    $pop = at($state, "populations");
    $c = plus(
      method($pop, "get", "浮萍", 0) / at(at($SPECIES, "浮萍"), "max_capacity"),
      method($pop, "get", "睡莲", 0) / at(at($SPECIES, "睡莲"), "max_capacity"),
    );
    $hy = method(method($state, "get", "flags", {}), "get", "water_hyacinth");
    if (
      truth(
        and(
          () => instance($hy, "dict"),
          () =>
            method($state, "get", "turn", 0) >=
            plus(method($hy, "get", "day", 0), 3),
        ),
      )
    ) {
      $c = plus($c, method($hy, "get", "cover", 0.0));
    }
    return $_clamp($c, 0.0, 1.0);
  }
  // engine.py:2656
  function $_chain_set($state: any, $key: any, $days: any): any {
    method($state, "setdefault", "chain", {})[$key] = plus(
      at($state, "turn"),
      $days,
    );
  }
  // engine.py:2661
  function $_chain_active($state: any, $key: any): any {
    return (
      at($state, "turn") <
      method(method($state, "get", "chain", {}), "get", $key, -1)
    );
  }
  $DISASTER_TEXT = {
    ["巴西龟入侵"]: {
      ["start"]: [
        "水面浮着一小块深色的背甲，不是石头，不是落叶，不认得。",
        "绿萍之间有东西在划水，笨重，缓慢，壳的边缘有一道黄线。",
        "那只龟趴在晒暖的石头上，闭着眼，像是已经住了很久。",
      ],
      ["daily"]: [
        "它又咬断一株浮萍的根，绿色的碎片漂在水面上。",
        "石头上多了几枚空螺壳，壳口朝下，里面干干净净。",
        "鳑鲏群比昨天更散了，有几条的尾巴缺了一小块。",
      ],
      ["fail"]: [
        "捞起来放到岸边，第二天它又趴在那块石头上。",
        "明明端到远处的水沟里去了，傍晚水面又浮出那道黄线。",
        "翻过围栏送走的，不知道什么时候回来的，已经在晒太阳了。",
      ],
      ["gone"]: [
        "这次没有再回来。石头上那处晒太阳的位置，空了两天。",
        "水面的浮萍慢慢又连成片，那道黄线再也没有出现过。",
        "螺壳不再增加了，石头还是那块石头，只是安静了些。",
      ],
      ["starve"]: [
        "浮萍被啃得太薄，它在那儿趴了一整天，第二天不见了。",
        "螺壳堆在石缝里，那只龟的身影没再出现在任何一片水光里。",
        "水太干净了，没什么可吃了，它自己翻过塘沿走了。",
      ],
      ["chronicle"]:
        "这年有一只黄纹龟住进来，后来走了。浮萍少了一半，螺也少了。",
    },
    ["福寿螺入侵"]: {
      ["start"]: [
        "石头上多了几团粉红色的东西，一粒粒挤在一起，不像鱼卵。",
        "螺壳比本地的大一圈，壳口偏圆，颜色也淡，不认得。",
        "水线附近的茎秆上黏着不认识的大螺，排成一排，像在等什么。",
      ],
      ["daily"]: [
        "那块石头上原本密密的水藻，被啃出一条条浅色的痕迹。",
        "附着面的绿意越来越薄，露出了底下灰白的石头本色。",
        "新长出的水藻刚冒头就没了，岸边石头光秃秃的。",
      ],
      ["crab"]: [
        "螃蟹来了之后，那些大螺的壳开始碎了，沉在水底的碎壳越来越多。",
        "石头上的粉红卵块不见了，螺也不见了，只剩下螃蟹趴在那里。",
      ],
      ["hand"]: [
        "把能看见的大螺都捡走了，石头上终于安静了些。",
        "捞了好一阵，水搅浑了，螺都清掉之后，那片石面慢慢又绿了回来。",
      ],
      ["chronicle"]:
        "这年来了些不认识的大螺，后来没了。是被吃掉的还是被捡走的，不好说。",
    },
    ["鸬鹚群过境"]: {
      ["start"]: [
        "水面忽然掠过几道黑影，快得像被风削出来的，没有声音。",
        "一群黑鸟从天边压下来，翅膀齐齐收拢，箭一样扎进水里。",
        "水花还没落下，它们已经叼着银色的东西飞起来了。",
      ],
      ["after"]: [
        "水面空了大半，那些平时游来游去的影子不见了，安静得有些过头。",
        "水下好久没有动静，只有几片鳞沉在泥上，亮了一下就不亮了。",
        "鲫鱼群散了，那些总在浅水打转的小鱼也看不见了。",
      ],
      ["chronicle"]: "这年有一群黑鸟过境，鱼少了很多。水静了好些日子。",
    },
    ["水葫芦飘入"]: {
      ["hidden"]: [
        "水边角落多了几片不认识的圆叶，还很小，不仔细看以为是浮萍。",
        "这两天水面有些不对，边角处的绿意比别处厚了一点，说不清是什么。",
      ],
      ["start"]: [
        "第四天才看清了，是一种没见过的植物，叶片厚实，挤在一起铺开了。",
        "那些圆叶已经连成一小片，不是浮萍，根须比浮萍长得多。",
        "水葫芦来了。叶柄膨大得像个小气囊，稳稳地浮着，赶不走的样子。",
      ],
      ["daily"]: [
        "每天醒来它都多占一块水面，浮萍被挤到边上，缩成一团。",
        "叶片之间的缝隙越来越小，几乎看不到下面的水了。",
        "它还在铺，把光都拦在自己身上，水下暗沉沉的。",
      ],
      ["remove"]: [
        "拔的时候根须带起一团泥，水浑了好一阵，旁边的浮萍也被扯断不少。",
        "清掉了大半，水面重新露出来，但水浑得厉害，底下什么也看不见。",
      ],
      ["overgrown"]: [
        "水葫芦盖住了大半水面，像一层厚实的绿毡子，光几乎透不下去。",
        "只剩塘心还露着一小块水面，周围全是它的叶子，密不透风。",
      ],
      ["chronicle"]: "这年水葫芦来了，长得很快，拔了很久。也许应该早一点动手。",
    },
    ["孑孓爆发"]: {
      ["start"]: [
        "水底角落有什么在扭动，密密麻麻的，细看全是细小的灰白色影子。",
        "浅水处的泥面上聚着一团一团的活物，在水中一屈一伸。",
        "没什么来吃它们，它们就越来越多，水底几乎没有安静的地方了。",
      ],
      ["daily"]: [
        "数量还在涨，水面只要有落叶停住，下面就聚起一片扭动的影子。",
        "水底的碎屑似乎比平时多了，那些细小的东西就在碎屑之间翻腾。",
        "还是没有天敌来，它们就这样占满了每一寸安静的水底。",
      ],
      ["chronicle"]: "这年水底生了很多虫。不知道是什么让它们多起来的。",
    },
    ["绿潮"]: {
      ["start"]: [
        "水藻铺满了水面，看不见底，看不见鱼，只有厚厚一层绿。",
        "不是浮萍，是藻，细密密的，把光全挡在上面，水下暗得像黄昏。",
        "水面不再反光，绿藻像一床旧褥子盖住了整个池塘。",
      ],
      ["daily"]: [
        "水底闷闷的，气泡比往日少了很多，泥面上的螺也缩着不动。",
        "绿藻底下的水有些发黏，划开之后过一会儿又合上了。",
        "光透不下去，水底的草黄了一片，软塌塌地伏在泥上。",
      ],
      ["chronicle"]: "这年水藻疯长，把水面封了。水底暗了很久。",
    },
    ["鼠患"]: {
      ["start"]: [
        "岸边多了几个洞，洞口新鲜的泥土散在枯草之间。",
        "芦苇根部的土松了，有几株斜斜地倒向水面，根部被什么东西咬过。",
        "洞口越来越多，沿着塘岸排了一排，像是什么东西在这里安了家。",
      ],
      ["daily"]: [
        "芦苇又倒下了一片；鼠越多，根上的新咬痕就越密。",
        "岸边的土被鼠群越掏越松，泥水沿着新洞口一点点渗出来。",
        "它们还在啃，窸窣声连成一片，芦苇随着鼠群的数量往下倒。",
      ],
      ["chronicle"]: "这年老鼠闹得凶，芦苇被咬断不少，岸也松了。",
    },
    ["孩童投石"]: {
      ["start"]: [
        "一颗石子越过草丛，砸在水面上，水花溅得很高，鱼群四散。",
        "石头落在塘心，闷闷地响了一声，涟漪推着浮萍向四周荡开。",
        "又一颗石头飞进来，这次砸在近岸处，泥水翻上来，搅浑了一小片水面。",
      ],
    },
  };
  $HUMAN_HELP_HINT = {
    ["巴西龟入侵"]: " 你的人类可以在前端帮忙驱赶巴西龟。",
    ["福寿螺入侵"]: " 你的人类可以在前端帮忙按只捞走福寿螺。",
    ["水葫芦飘入"]: " 你的人类可以在前端帮忙按株拔水葫芦。",
    ["绿潮"]: " 你的人类可以在前端帮忙捞藻，减轻这场绿潮的耗氧。",
    ["鼠患"]: " 你的人类可以在前端帮忙打田鼠。",
    ["结冰"]: " 你的人类可以在前端帮忙凿冰；你们同一天都尝试，成功把握会更大。",
  };
  // engine.py:2768
  function $_folio_bump_disaster(
    $state: any,
    $key: any,
    $note: any = null,
  ): any {
    let $d: any;
    $d = method(
      method(at($state, "folio"), "setdefault", "disasters", {}),
      "setdefault",
      $key,
      {
        ["count"]: 0,
        ["first_day"]: at($state, "turn"),
        ["days"]: [],
        ["notes"]: [],
      },
    );
    $d["count"] = plus(at($d, "count"), 1);
    method($d, "setdefault", "first_day", at($state, "turn"));
    method(method($d, "setdefault", "days", []), "append", at($state, "turn"));
    if (
      truth(
        and(
          () => $note,
          () => !inside($note, method($d, "setdefault", "notes", [])),
        ),
      )
    ) {
      method(at($d, "notes"), "append", $note);
    }
  }
  // engine.py:2778
  function $_active_invasion($state: any): any {
    let $apple: any;
    let $f: any;
    $f = at($state, "flags");
    if (truth(eq(method($f, "get", "brazilian_turtle"), "active"))) {
      return "巴西龟入侵";
    }
    $apple = method($f, "get", "apple_snail");
    if (
      truth(
        and(
          () => instance($apple, "dict"),
          () => inside(method($apple, "get", "status"), ["active", "clearing"]),
        ),
      )
    ) {
      return "福寿螺入侵";
    }
    return null;
  }
  // engine.py:2788
  function $_can_start_counted_disaster($state: any): any {
    return method($state, "get", "disaster_count_this_season", 0) < 3;
  }
  // engine.py:2792
  function $_mark_counted_disaster(
    $state: any,
    $key: any,
    $note: any = null,
  ): any {
    $state["disaster_count_this_season"] = plus(
      method($state, "get", "disaster_count_this_season", 0),
      1,
    );
    $_folio_bump_disaster($state, $key, $note);
  }
  $WEATHER_SPEC = {
    ["干旱"]: { ["min"]: 5, ["max"]: 7 },
    ["热浪"]: { ["min"]: 3, ["max"]: 5 },
    ["暴雨"]: { ["min"]: 1, ["max"]: 2 },
    ["洪水"]: { ["min"]: 2, ["max"]: 3 },
    ["下雨"]: { ["min"]: 3, ["max"]: 5 },
  };
  $_WEATHER_END = {
    ["干旱"]:
      "雨终于落了下来。水线一点点往上爬，干裂的泥岸重新没入水中，池塘缓了过来。",
    ["热浪"]: "热浪过去了。夜里起了风，水面第一次有了凉意，水温一点点退下来。",
    ["暴雨"]:
      "雨停了。浑浊的水面慢慢沉淀，泥沙落回水底，只是营养盐留在了水里。",
    ["洪水"]:
      "洪水退去了。水位落回原处，岸边的界线重新显现，只是池塘已经不是原来的样子。",
    ["下雨"]:
      "雨停了。水面涨回来一些，空气里还留着潮湿的泥土气息，池塘安静了下来。",
  };
  // engine.py:2818
  function $_start_weather($state: any, $kind: any, $mitigated: any): any {
    let $duration: any;
    let $span: any;
    let $spec: any;
    $spec = at($WEATHER_SPEC, $kind);
    $span = plus(at($spec, "max") - at($spec, "min"), 1);
    $duration = plus(at($spec, "min"), mod(at($state, "turn"), $span));
    $state["active_weather"] = {
      ["kind"]: $kind,
      ["elapsed"]: 0,
      ["duration"]: $duration,
      ["mitigated"]: $bool($mitigated),
    };
    if (truth(eq($kind, "干旱"))) {
      $_chain_set($state, "drought", $duration);
    } else {
      if (truth(eq($kind, "热浪"))) {
        $_chain_set($state, "heatwave", $duration);
      }
    }
  }
  // engine.py:2832
  function $_weather_turnover($state: any, $events: any): any {
    let $env: any;
    let $killed: any;
    let $lost: any;
    let $name: any;
    let $pop: any;
    $pop = at($state, "populations");
    $env = at($state, "env");
    $killed = 0.0;
    for ($name of iter($SPECIES)) {
      if (truth(method(at($SPECIES, $name), "get", "needs_oxygen"))) {
        $lost = times(at($pop, $name), 0.4);
        $pop[$name] = at($pop, $name) - $lost;
        $env["detritus"] = plus(at($env, "detritus"), times($lost, 0.5));
        $killed = plus($killed, $lost);
      }
    }
    if (truth($killed >= 1)) {
      method(
        $events,
        "append",
        "crisis:热浪烤干了水里最后的呼吸，鱼接连翻起白肚，浮在发烫的水面上。",
      );
      $_unlock($state, $events, "翻塘");
    }
  }
  // engine.py:2848
  function $_process_weather($state: any, $events: any): any {
    let $aw: any;
    let $day: any;
    let $drop: any;
    let $ended: any;
    let $env: any;
    let $gain: any;
    let $kind: any;
    let $sev: any;
    $aw = method($state, "get", "active_weather");
    if (truth(!truth($aw))) {
      return null;
    }
    $env = at($state, "env");
    $kind = at($aw, "kind");
    $sev = truth(at($aw, "mitigated")) ? 0.5 : 1.0;
    $aw["elapsed"] = plus(at($aw, "elapsed"), 1);
    $day = at($aw, "elapsed");
    if (truth(eq($kind, "干旱"))) {
      $env["water_temp"] = $_clamp(
        plus(at($env, "water_temp"), times(0.4, $sev)),
        0.0,
        40.0,
      );
      $drop = times(truth($day <= 2) ? 0.15 : 0.5, $sev);
      $env["dissolved_oxygen"] = $max(
        0.0,
        at($env, "dissolved_oxygen") - $drop,
      );
      $env["nutrients"] = plus(at($env, "nutrients"), times(1.0, $sev));
    } else {
      if (truth(eq($kind, "热浪"))) {
        $env["water_temp"] = $_clamp(
          plus(
            at($env, "water_temp"),
            times(plus(1.0, times(0.3, $day)), $sev),
          ),
          0.0,
          42.0,
        );
        $env["dissolved_oxygen"] = $max(
          0.0,
          at($env, "dissolved_oxygen") - times(1.5, $sev),
        );
      } else {
        if (truth(eq($kind, "暴雨"))) {
          $env["turbidity"] = $_clamp(
            plus(at($env, "turbidity"), times(0.2, $sev)),
            0.0,
            1.0,
          );
          $env["nutrients"] = plus(at($env, "nutrients"), times(22, $sev));
        } else {
          if (truth(eq($kind, "洪水"))) {
            $env["turbidity"] = $_clamp(
              plus(at($env, "turbidity"), times(0.3, $sev)),
              0.0,
              1.0,
            );
            $env["nutrients"] = plus(at($env, "nutrients"), times(30, $sev));
            $env["detritus"] = plus(at($env, "detritus"), times(25, $sev));
          } else {
            if (truth(eq($kind, "下雨"))) {
              $env["water_temp"] = $_clamp(
                at($env, "water_temp") - 0.3,
                0.0,
                40.0,
              );
              $gain = truth($day <= 2) ? 0.15 : 0.25;
              $env["dissolved_oxygen"] = $min(
                10.0,
                plus(at($env, "dissolved_oxygen"), $gain),
              );
              $env["nutrients"] = plus(at($env, "nutrients"), 0.5);
            }
          }
        }
      }
    }
    method(
      $events,
      "append",
      plus("weather:", $_pick_t($state, at($WEATHER_ONGOING, $kind))),
    );
    $ended = $day >= at($aw, "duration");
    if (
      truth(
        and(
          () => eq($kind, "热浪"),
          () => $ended,
          () => at($env, "dissolved_oxygen") < 2.0,
        ),
      )
    ) {
      $_weather_turnover($state, $events);
    }
    if (truth($ended)) {
      method(
        $events,
        "append",
        plus(
          "weather:",
          method($_WEATHER_END, "get", $kind, "天气慢慢平复了下来。"),
        ),
      );
      $state["active_weather"] = null;
    }
  }
  // engine.py:2893
  function $_trigger_brazilian_turtle($state: any, $events: any): any {
    let $f: any;
    $f = at($state, "flags");
    if (truth(!eq(method($f, "get", "brazilian_turtle"), "expelled_once"))) {
      $f["ai_expel_count"] = 0;
      $f["human_expel_count"] = 0;
    }
    $f["brazilian_turtle"] = "active";
    $_mark_counted_disaster($state, "巴西龟入侵", "外来龟常驻");
    method(
      $events,
      "append",
      plus(
        plus(
          "choice:",
          $_pick_t($state, at(at($DISASTER_TEXT, "巴西龟入侵"), "start")),
        ),
        at($HUMAN_HELP_HINT, "巴西龟入侵"),
      ),
    );
    $state["pending_choice"] = {
      ["event"]: "巴西龟入侵",
      ["desc"]: $_pick_t($state, at(at($DISASTER_TEXT, "巴西龟入侵"), "start")),
      ["choices"]: $list(at(at($CHOICE_EVENTS, "巴西龟入侵"), "choices")),
    };
    method($state, "setdefault", "choice_cooldowns", {})["巴西龟入侵"] = at(
      $state,
      "turn",
    );
  }
  // engine.py:2911
  function $_trigger_apple_snail($state: any, $events: any): any {
    at($state, "flags")["apple_snail"] = {
      ["status"]: "incubating",
      ["hatch_day"]: plus(at($state, "turn"), 3),
    };
    method(
      $events,
      "append",
      "disaster:岸边石头上黏着一串鲜粉色的卵，挤得密密的。我自己够不着岸沿；你的人类有空的话，能在孵化前从前端把它们清掉。",
    );
  }
  // engine.py:2923
  function $_hatch_apple_snail($state: any, $events: any): any {
    at($state, "flags")["apple_snail"] = {
      ["status"]: "active",
      ["count"]: 12,
      ["human_helped"]: false,
    };
    $_mark_counted_disaster($state, "福寿螺入侵", "外来螺常驻");
    method(
      $events,
      "append",
      plus(
        plus(
          "choice:",
          $_pick_t($state, at(at($DISASTER_TEXT, "福寿螺入侵"), "start")),
        ),
        at($HUMAN_HELP_HINT, "福寿螺入侵"),
      ),
    );
    $state["pending_choice"] = {
      ["event"]: "福寿螺入侵",
      ["desc"]: $_pick_t($state, at(at($DISASTER_TEXT, "福寿螺入侵"), "start")),
      ["choices"]: $list(at(at($CHOICE_EVENTS, "福寿螺入侵"), "choices")),
    };
    method($state, "setdefault", "choice_cooldowns", {})["福寿螺入侵"] = at(
      $state,
      "turn",
    );
  }
  // engine.py:2938
  function $_process_invasions($state: any, $events: any): any {
    let $age: any;
    let $apple: any;
    let $env: any;
    let $f: any;
    let $hy: any;
    let $pool: any;
    let $pop: any;
    $pop = at($state, "populations");
    $env = at($state, "env");
    $f = at($state, "flags");
    if (truth(eq(method($f, "get", "brazilian_turtle"), "active"))) {
      $pop["浮萍"] = times(at($pop, "浮萍"), 0.9);
      $pop["田螺"] = times(at($pop, "田螺"), 0.85);
      $pop["鳑鲏"] = times(at($pop, "鳑鲏"), 0.9);
      method(
        $events,
        "append",
        plus(
          "disaster:",
          $_pick_t($state, at(at($DISASTER_TEXT, "巴西龟入侵"), "daily")),
        ),
      );
      if (
        truth(
          $all(
            (function* (): Generator<any> {
              for (const $n of iter(["浮萍", "田螺", "鳑鲏"]))
                yield method($pop, "get", $n, 0) < 5;
            })(),
          ),
        )
      ) {
        $f["brazilian_turtle"] = null;
        method(
          $events,
          "append",
          plus(
            "disaster:",
            $_pick_t($state, at(at($DISASTER_TEXT, "巴西龟入侵"), "starve")),
          ),
        );
        $_chronicle($state, at(at($DISASTER_TEXT, "巴西龟入侵"), "chronicle"));
      }
    }
    $apple = method($f, "get", "apple_snail");
    if (
      truth(
        and(
          () => instance($apple, "dict"),
          () => eq(method($apple, "get", "status"), "incubating"),
          () =>
            at($state, "turn") >=
            method($apple, "get", "hatch_day", plus(at($state, "turn"), 1)),
        ),
      )
    ) {
      $_hatch_apple_snail($state, $events);
      $apple = null;
    }
    if (
      truth(
        and(
          () => instance($apple, "dict"),
          () => eq(method($apple, "get", "status"), "active"),
        ),
      )
    ) {
      method(
        $events,
        "append",
        plus(
          "disaster:",
          $_pick_t($state, at(at($DISASTER_TEXT, "福寿螺入侵"), "daily")),
        ),
      );
    } else {
      if (
        truth(
          and(
            () => instance($apple, "dict"),
            () => eq(method($apple, "get", "status"), "clearing"),
          ),
        )
      ) {
        method(
          $events,
          "append",
          plus(
            "disaster:",
            $_pick_t($state, at(at($DISASTER_TEXT, "福寿螺入侵"), "crab")),
          ),
        );
        $apple["count"] = $max(0, $int(method($apple, "get", "count", 12)) - 2);
        if (truth(at($apple, "count") <= 0)) {
          $f["apple_snail"] = "gone";
          $env["detritus"] = plus(at($env, "detritus"), 10);
          method(
            $events,
            "append",
            "disaster:最后两只福寿螺也被螃蟹吃掉了，碎壳沉底，石面终于清光了。",
          );
          $_chronicle(
            $state,
            at(at($DISASTER_TEXT, "福寿螺入侵"), "chronicle"),
          );
        }
      }
    }
    $hy = method($f, "get", "water_hyacinth");
    if (truth(instance($hy, "dict"))) {
      $age = at($state, "turn") - method($hy, "get", "day", at($state, "turn"));
      if (truth(inside($age, [1, 2]))) {
        method(
          $events,
          "append",
          plus(
            "disaster:",
            $_pick_t($state, at(at($DISASTER_TEXT, "水葫芦飘入"), "hidden")),
          ),
        );
      } else {
        if (truth(eq($age, 3))) {
          if (truth(!truth(method($state, "get", "pending_choice")))) {
            method(
              $hy,
              "setdefault",
              "outbreak_cover",
              method($hy, "get", "cover", 0.04),
            );
            method($hy, "setdefault", "human_helped", false);
            method(
              $events,
              "append",
              plus(
                plus(
                  "choice:",
                  $_pick_t(
                    $state,
                    at(at($DISASTER_TEXT, "水葫芦飘入"), "start"),
                  ),
                ),
                at($HUMAN_HELP_HINT, "水葫芦飘入"),
              ),
            );
            $state["pending_choice"] = {
              ["event"]: "水葫芦飘入",
              ["desc"]: $_pick_t(
                $state,
                at(at($DISASTER_TEXT, "水葫芦飘入"), "start"),
              ),
              ["choices"]: $list(
                at(at($CHOICE_EVENTS, "水葫芦飘入"), "choices"),
              ),
            };
            method($state, "setdefault", "choice_cooldowns", {})["水葫芦飘入"] =
              at($state, "turn");
          }
        } else {
          if (truth($age > 3)) {
            $hy["cover"] = $_clamp(
              plus(method($hy, "get", "cover", 0.04), 0.04),
              0.0,
              0.75,
            );
            $pool = truth(at($hy, "cover") >= 0.6) ? "overgrown" : "daily";
            method(
              $events,
              "append",
              plus(
                "disaster:",
                $_pick_t($state, at(at($DISASTER_TEXT, "水葫芦飘入"), $pool)),
              ),
            );
          }
        }
      }
    }
    $env["turbidity"] = $_clamp(at($env, "turbidity"), 0.0, 1.0);
  }
  // engine.py:2992
  function $_apple_snail_algae_factor($state: any): any {
    let $apple: any;
    $apple = method(at($state, "flags"), "get", "apple_snail");
    if (
      truth(
        and(
          () => instance($apple, "dict"),
          () => inside(method($apple, "get", "status"), ["active", "clearing"]),
        ),
      )
    ) {
      return (
        1.0 -
        times($_clamp(method($apple, "get", "count", 12) / 12.0, 0.0, 1.0), 0.3)
      );
    }
    return 1.0;
  }
  // engine.py:3000
  function $_calm_rat_plague(
    $state: any,
    $events: any = null,
    $text: any = null,
  ): any {
    let $bio: any;
    let $calm_line: any;
    let $rat: any;
    $bio = method(at($state, "flags"), "setdefault", "bio_disasters", {});
    $rat = method($bio, "get", "鼠患");
    if (truth(!truth($rat))) {
      return false;
    }
    $calm_line = times(
      method(
        $rat,
        "get",
        "outbreak_count",
        method(at($state, "populations"), "get", "田鼠", 0),
      ),
      0.25,
    );
    if (
      truth(method(at($state, "populations"), "get", "田鼠", 0) > $calm_line)
    ) {
      return false;
    }
    method($bio, "pop", "鼠患", null);
    if (truth($events != null)) {
      method(
        $events,
        "append",
        plus(
          "disaster:",
          or(
            () => $text,
            () => "洞口的响动渐渐停了，田鼠退回远处草丛——鼠患成功平息。",
          ),
        ),
      );
    }
    return true;
  }
  // engine.py:3016
  function $_process_biological_disasters(
    $state: any,
    $events: any,
    $r: any,
  ): any {
    let $bio: any;
    let $drain: any;
    let $env: any;
    let $f: any;
    let $green: any;
    let $larvae: any;
    let $pop: any;
    let $rat: any;
    let $rats: any;
    let $relief: any;
    $pop = at($state, "populations");
    $env = at($state, "env");
    $f = at($state, "flags");
    $bio = method($f, "setdefault", "bio_disasters", {});
    $larvae = and(
      () => method($pop, "get", "孑孓", 0) > 200,
      () => method($pop, "get", "蜻蜓幼虫", 0) < 10,
    );
    if (truth($larvae)) {
      if (truth(!truth(method($bio, "get", "孑孓爆发")))) {
        $bio["孑孓爆发"] = true;
        $_folio_bump_disaster($state, "孑孓爆发", "碎屑多，缺少天敌");
        $_chronicle($state, at(at($DISASTER_TEXT, "孑孓爆发"), "chronicle"));
        method(
          $events,
          "append",
          plus(
            "disaster:",
            $_pick($r, at(at($DISASTER_TEXT, "孑孓爆发"), "start")),
          ),
        );
      } else {
        method(
          $events,
          "append",
          plus(
            "disaster:",
            $_pick($r, at(at($DISASTER_TEXT, "孑孓爆发"), "daily")),
          ),
        );
      }
    } else {
      if (truth(method($bio, "pop", "孑孓爆发", null))) {
        if (
          truth(
            $any(
              (function* (): Generator<any> {
                for (const $n of iter(["青蛙", "蟾蜍", "水黾", "蜻蜓幼虫"]))
                  yield method($pop, "get", $n, 0) >= 1;
              })(),
            ),
          )
        ) {
          $_unlock($state, $events, "生态平衡");
        }
      }
    }
    $green = method($bio, "get", "绿潮");
    if (truth($green)) {
      $green["remaining"] = at($green, "remaining") - 1;
      $relief = $_clamp(
        times(method($green, "get", "human_skim_total", 0.0) / 50.0, 0.3),
        0.0,
        0.3,
      );
      $drain = 0.8 - $relief;
      $env["dissolved_oxygen"] = $max(
        0.0,
        at($env, "dissolved_oxygen") - $drain,
      );
      method(
        $events,
        "append",
        plus("disaster:", $_pick($r, at(at($DISASTER_TEXT, "绿潮"), "daily"))),
      );
      if (truth(at($green, "remaining") <= 0)) {
        method($bio, "pop", "绿潮", null);
      }
    } else {
      if (
        truth(
          and(
            () => method($pop, "get", "水藻", 0) > 500,
            () => at($env, "nutrients") > 150,
          ),
        )
      ) {
        $bio["绿潮"] = {
          ["remaining"]: method($r, "randint", 3, 5),
          ["human_helped"]: false,
          ["human_skim_total"]: 0.0,
          ["skim_day_reduced"]: false,
        };
        $_folio_bump_disaster($state, "绿潮", "水藻过盛，水底缺氧");
        $_chronicle($state, at(at($DISASTER_TEXT, "绿潮"), "chronicle"));
        method(
          $events,
          "append",
          plus(
            plus(
              "disaster:",
              $_pick($r, at(at($DISASTER_TEXT, "绿潮"), "start")),
            ),
            at($HUMAN_HELP_HINT, "绿潮"),
          ),
        );
      }
    }
    $rat = method($bio, "get", "鼠患");
    if (truth($rat)) {
      if (truth($_calm_rat_plague($state, $events))) {
        return null;
      }
      $rat["remaining"] = at($rat, "remaining") - 1;
      $rats = method($pop, "get", "田鼠", 0.0);
      $pop["芦苇"] = times(
        at($pop, "芦苇"),
        $max(0.0, 1.0 - times($rats, 0.012)),
      );
      $env["turbidity"] = $_clamp(
        plus(at($env, "turbidity"), times($rats, 0.008)),
        0.0,
        1.0,
      );
      method(
        $events,
        "append",
        plus("disaster:", $_pick($r, at(at($DISASTER_TEXT, "鼠患"), "daily"))),
      );
      if (truth(at($rat, "remaining") <= 0)) {
        method($bio, "pop", "鼠患", null);
        $pop["田鼠"] = times(at($pop, "田鼠"), 0.75);
        $f["rat_plague_cooldown_until"] = plus(at($state, "turn"), 10);
        method(
          $events,
          "append",
          "disaster:觅食的鼠群分散去了别处，田鼠回落了四分之一；这阵鼠患暂且散场。",
        );
      }
    } else {
      if (
        truth(
          and(
            () => method($pop, "get", "田鼠", 0) > 15,
            () =>
              at($state, "turn") >
              method($f, "get", "rat_plague_cooldown_until", -1),
          ),
        )
      ) {
        $bio["鼠患"] = {
          ["remaining"]: 3,
          ["outbreak_count"]: method($pop, "get", "田鼠", 0.0),
          ["human_helped"]: false,
        };
        $_folio_bump_disaster($state, "鼠患", "田鼠过多");
        $_chronicle($state, at(at($DISASTER_TEXT, "鼠患"), "chronicle"));
        method(
          $events,
          "append",
          plus(
            plus(
              "disaster:",
              $_pick($r, at(at($DISASTER_TEXT, "鼠患"), "start")),
            ),
            at($HUMAN_HELP_HINT, "鼠患"),
          ),
        );
      }
    }
  }
  $SEASON_BIRTH = { ["春"]: 1.3, ["夏"]: 1.5, ["秋"]: 0.8, ["冬"]: 0.3 };
  $FISH = ["鲫鱼", "鲤鱼", "草鱼", "鳑鲏", "泥鳅"];
  $_TEMP_RAMPS = [
    [28, 18, 28],
    [58, 28, 16],
    [88, 16, 3],
    [118, 3, 18],
  ];
  // engine.py:3088
  function $_year_day($turn: any): any {
    return plus(mod($turn - 1, $YEAR_LEN), 1);
  }
  // engine.py:3092
  function $_ramped_target_temp($turn: any): any {
    let $a: any;
    let $b: any;
    let $start: any;
    let $y: any;
    $y = $_year_day($turn);
    for ([$start, $a, $b] of iter($_TEMP_RAMPS)) {
      if (truth($start <= $y && $y <= plus($start, 2))) {
        return plus($a, times($b - $a, plus($y - $start, 1) / 3.0));
      }
    }
    return at(at($SEASON_ENV, $season_of($turn)), "water_temp");
  }
  // engine.py:3101
  function $_season_day($turn: any): any {
    return plus(mod($turn - 1, $SEASON_LEN), 1);
  }
  // engine.py:3109
  function $_meiyu_window($season: any, $sday: any): any {
    return or(
      () =>
        and(
          () => eq($season, "春"),
          () => $sday >= 25,
        ),
      () =>
        and(
          () => eq($season, "夏"),
          () => $sday <= 10,
        ),
    );
  }
  // engine.py:3114
  function $_weather_table($season: any, $in_window: any): any {
    let $t: any;
    $t = $dict(at($WEATHER_SEASON_PROB, $season));
    if (
      truth(
        and(
          () => !truth($in_window),
          () => inside("梅雨", $t),
        ),
      )
    ) {
      $t["阴"] = plus(method($t, "get", "阴", 0), method($t, "pop", "梅雨"));
    }
    return $t;
  }
  // engine.py:3122
  function $_meiyu_step($state: any): any {
    $state["meiyu_remaining"] = at($state, "meiyu_remaining") - 1;
    $state["meiyu_days"] = plus(method($state, "get", "meiyu_days", 0), 1);
    $state["meiyu_sub"] = truth(eq(mod(at($state, "meiyu_days"), 2), 1))
      ? "阴"
      : "小雨";
    $state["weather"] = "梅雨";
  }
  // engine.py:3130
  function $_roll_weather($state: any, $r: any, $season: any): any {
    let $acc: any;
    let $in_window: any;
    let $k: any;
    let $kind: any;
    let $p: any;
    let $roll: any;
    let $sday: any;
    let $table: any;
    if (truth(method($state, "get", "meiyu_remaining", 0) > 0)) {
      $_meiyu_step($state);
      return null;
    }
    $state["meiyu_days"] = 0;
    $state["meiyu_sub"] = null;
    $sday = $_season_day(at($state, "turn"));
    $in_window = $_meiyu_window($season, $sday);
    $table = $_weather_table($season, $in_window);
    $roll = times(method($r, "random"), 100.0);
    $acc = 0.0;
    $kind = at($list($table), -1);
    for ([$k, $p] of iter(method($table, "items"))) {
      $acc = plus($acc, $p);
      if (truth($roll < $acc)) {
        $kind = $k;
        break;
      }
    }
    if (truth(eq($kind, "梅雨"))) {
      $state["meiyu_remaining"] = method($r, "randint", 3, 7);
      $_meiyu_step($state);
      return null;
    }
    if (
      truth(
        and(
          () => eq($season, "春"),
          () => $sday <= 10,
          () => method($r, "chance", 0.05),
        ),
      )
    ) {
      $kind = "春寒";
    } else {
      if (
        truth(
          and(
            () => eq($season, "秋"),
            () => $sday > $SEASON_LEN - 5,
            () => method($r, "chance", 0.1),
          ),
        )
      ) {
        $kind = "秋霜";
      }
    }
    $state["weather"] = $kind;
  }
  // engine.py:3166
  function $_weather($state: any): any {
    return or(
      () => method($state, "get", "weather"),
      () => "晴",
    );
  }
  // engine.py:3170
  function $_weather_env_mod($state: any): any {
    return method(
      $WEATHER_ENV_MOD,
      "get",
      $_weather($state),
      at($WEATHER_ENV_MOD, "晴"),
    );
  }
  // engine.py:3174
  function $_weather_sp($state: any): any {
    let $w: any;
    $w = $_weather($state);
    if (truth(eq($w, "梅雨"))) {
      return or(
        () => method($state, "get", "meiyu_sub"),
        () => "阴",
      );
    }
    return $w;
  }
  // engine.py:3182
  function $_meiyu_long($state: any): any {
    return and(
      () => eq($_weather($state), "梅雨"),
      () => method($state, "get", "meiyu_days", 0) > 5,
    );
  }
  // engine.py:3187
  function $_weather_birth($state: any, $name: any): any {
    return method(
      method($WEATHER_BIRTH, "get", $_weather_sp($state), {}),
      "get",
      $name,
      1.0,
    );
  }
  // engine.py:3191
  function $_weather_death($state: any, $name: any): any {
    return method(
      method($WEATHER_DEATH, "get", $_weather_sp($state), {}),
      "get",
      $name,
      1.0,
    );
  }
  // engine.py:3195
  function $_season_birth_factor($state: any, $name: any, $season: any): any {
    let $env: any;
    let $f: any;
    $env = at($state, "env");
    $f = at($SEASON_BIRTH, $season);
    if (
      truth(
        and(
          () => inside($name, $FISH),
          () => eq($season, "冬"),
        ),
      )
    ) {
      return 0.0;
    }
    if (truth(eq($season, "春"))) {
      if (truth(inside($name, $FISH))) {
        $f = times($f, 1.2);
      }
      if (truth(eq($name, "田鼠"))) {
        $f = times($f, 1.5);
      }
    } else {
      if (truth(eq($season, "夏"))) {
        if (truth(eq($name, "孑孓"))) {
          $f = times($f, 2.0);
        }
        if (truth(eq($name, "浮萍"))) {
          $f = times($f, 1.3);
        }
        if (
          truth(
            and(
              () => eq($name, "水蚯蚓"),
              () => at($env, "detritus") > 40,
            ),
          )
        ) {
          $f = times($f, 2.0);
        }
      } else {
        if (truth(eq($season, "秋"))) {
          if (truth(eq($name, "芦苇"))) {
            return 0.0;
          }
        } else {
          if (truth(eq($season, "冬"))) {
            if (truth(eq($name, "田鼠"))) {
              return 0.0;
            }
            if (truth(eq($name, "蟾蜍"))) {
              return 0.0;
            }
          }
        }
      }
    }
    return $f;
  }
  // engine.py:3224
  function $_season_death_factor(
    $state: any,
    $name: any,
    $season: any,
    $turn: any,
  ): any {
    let $f: any;
    $f = 1.0;
    if (truth(eq($season, "冬"))) {
      if (truth(eq($name, "浮萍"))) {
        $f = times($f, 3.0);
      }
      if (truth(eq($name, "蝌蚪"))) {
        $f = times($f, 3.0);
      }
      if (
        truth(
          and(
            () => inside($name, $SHELTER_PROTECTED),
            () => $_chain_active($state, "shelter"),
          ),
        )
      ) {
        $f = times($f, 0.7);
      }
    } else {
      if (
        truth(
          and(
            () => eq($season, "秋"),
            () => eq($name, "睡莲"),
            () => $_year_day($turn) >= 76,
          ),
        )
      ) {
        $f = times($f, 2.0);
      }
    }
    return $f;
  }
  $SHELTER_PROTECTED = ["田螺", "水蚯蚓", "泥鳅"];
  $CRACK_ACTION = {
    ["op"]: [
      "你凿穿了冰面。一声闷响，碎冰塌进水里，露出一个深色的洞口。冷空气猛地灌了进去。",
      "冰层裂开，一块碎冰翻转着沉下去。洞口的水面在冷空气里冒着白气，像池塘在呼出一口憋了很久的气。",
      "凿子破开冰面，光线从洞口直直灌进去，在水底投下一柱晃动的光。底下的影子们动了动。",
    ],
    ["hint"]: [
      "几天前凿开的冰洞又结了一层薄冰，比周围的冰更透明，像一扇小窗。光从那里照下去，水底多了一小块亮处。",
      "冰洞口的水面上浮着几片碎冰，轻轻碰在一起又分开。洞口周围的水比之前清了一点，底下的泥鳅往这边挪了挪。",
      "那个凿开的洞还在，边缘结了新的冰凌，一圈一圈往里收。水面在那里露着一小块，天光漏下去，照着底下缓慢移动的螺壳。",
    ],
  };
  $SHELTER_ACTION = {
    ["op"]: [
      "你在岸边堆了一层落叶，铺成一张厚厚的床。枯叶挤在一起，在冷风里轻轻颤动，像是在相互取暖。",
      "落叶堆在岸边，一层一层叠上去，软软的，散发着干叶子的味道。冷风从上面吹过，堆子底下是暖的。",
      "你把落叶归拢，堆在水边不远的干处。枯黄的叶子叠在一起，缝隙里藏着不流动的空气。",
    ],
    ["hint"]: [
      "落叶堆的边缘被翻动过，几片叶子散在旁边。底下露出一个小小的洞口，幽深幽深的，有什么住在里面。",
      "落叶堆中间微微凹陷下去，像是被什么压过。有几片叶子被拖进了洞里，只露出半截枯黄的尖。",
      "落叶堆上凝了一层薄霜，白色的霜花覆在枯叶上。霜下面的叶子微微动了一下——底下有什么在翻身。",
    ],
  };
  $GAZE_WINTER_DEEP = [
    "冰面把池塘封成一块浑浊的琥珀。光穿过冰层，变成一种灰蓝色的柔光，照在水底不动了的石头上。",
    "泥鳅把自己埋进淤泥最深处，只留一对胡须露在外面，随着水底微弱的流动轻轻摆着。",
    "水蚯蚓在泥面下扭成一团，红色的细丝缠在一起，动得很慢，像是怕浪费那一点点热量。",
    "田螺停在石头上，壳口封了一层薄薄的膜。它们已经很久没有移动了，壳上积了一层细细的沉泥。",
    "河蚌半埋在泥里，壳缝闭得紧紧的。水从它旁边流过，没有一道被滤清的痕迹。",
    "鲫鱼悬在深水里，几乎不动。尾鳍偶尔摆一下，只是为了不沉下去。鳞片在暗处没有光。",
    "青蛙埋进泥底，只留两个鼻孔露在外面。它的眼睛闭着，身体冷得跟周围的泥一样。",
    "冰层下封着一串气泡，从水底升上来的时候被冻在了半途。它们停在冰里，像一串静止的省略号。",
  ];
  $WINTER_SURVIVAL_REMARK = {
    ["high"]: [
      "池面冰封，冰下的世界却挺了过来。大多数生命都找到了自己过冬的方式，在黑暗里慢慢呼吸。",
      "这个冬天没有带走太多。冰层下的池塘仍在缓缓运转，活下来的比失去的多得多。",
      "春天第一道光劈开冰面的时候，池塘里到处都是等着苏醒的影子。它们熬过来了。",
    ],
    ["mid"]: [
      "冬天的池塘缩减了一圈。有些影子永远留在了冰层下的暗处，但更多的生命还在游动。",
      "冰封是一场筛选。失去了一些，留下的还在。春天来的时候，池塘会从这些留下的开始重新填满。",
      "冰雪覆盖的池塘沉默着，但沉默不等于空了。水底还有螺在爬，泥里还有鳅在钻。",
    ],
    ["low"]: [
      "这个冬天太重了。冰层下空了许多，水底沉寂着，只有少数生命还在挨着最后的日子。",
      "春天回来的时候，池塘会比从前安静很多。但那些从冬天里活下来的，会在空出来的地方重新开始。",
      "池塘被冬天洗了一遍。虽然冷清，但水底还在微微颤动——哪怕只剩几条水蚯蚓，生命的根就没断。",
    ],
  };
  // engine.py:3307
  function $_total_biomass($state: any): any {
    let $pop: any;
    $pop = at($state, "populations");
    return $sum(
      (function* (): Generator<any> {
        for (const $n of iter($RESIDENT_SPECIES))
          yield method($pop, "get", $n, 0.0);
      })(),
    );
  }
  $SEASON_TEXT = {
    ["冰融"]: "冰层从岸边开始裂开，池塘重新呼吸了。",
    ["蛙醒"]: "岸边的泥里传来窸窣，冬眠的青蛙揉了揉眼，重新跳回了水边。",
    ["睡莲抽芽"]: "水底冒出几片卷着的嫩叶，慢慢撑开，铺在水面上。",
    ["睡莲重生"]: "去年的睡莲从根茎里又长了出来，几片新叶浮上水面。",
    ["睡莲开花"]: [
      [
        "盛夏的午后，睡莲开出了今年第一朵白花，花瓣层层张开，迎着光。",
        [],
        $SUNLIGHT_WEATHERS,
      ],
      "睡莲开出了今年第一朵白花，花瓣层层张开，浮在圆叶之间。",
    ],
    ["芦苇枯黄"]: "芦苇穗子变黄了，在风里沙沙作响。",
    ["结冰"]: "水面凝起一层薄冰，从岸边一直冻向池心，池塘的呼吸慢了下来。",
    ["昆虫冻死"]: "一夜寒霜，水面上的蚊蚋和蜻蜓都不见了踪影，冻进了这个冬天。",
  };
  // engine.py:3329
  function $_season_events(
    $state: any,
    $events: any,
    $season: any,
    $prev_season: any,
  ): any {
    let $env: any;
    let $f: any;
    let $hib: any;
    let $ice_days: any;
    let $pop: any;
    let $suffocation_days: any;
    let $waking: any;
    let $waking_loss: any;
    $pop = at($state, "populations");
    $env = at($state, "env");
    $f = at($state, "flags");
    if (truth(eq($season, $prev_season))) {
      return null;
    }
    $state["disaster_count_this_season"] = 0;
    if (truth(eq($season, "春"))) {
      if (truth(method($f, "get", "ice_on"))) {
        $f["ice_on"] = false;
        method(
          $events,
          "append",
          plus("weather:", $_season_text($state, "冰融")),
        );
      }
      $suffocation_days = method($f, "get", "ice_suffocation", 0);
      $ice_days = method($f, "get", "ice_total_days", 0);
      $waking_loss = times(
        $_clamp($suffocation_days / $max(1, $ice_days), 0.0, 1.0),
        0.4,
      );
      $f["crack_count"] = 0;
      $f["human_crack_count"] = 0;
      $f["ice_suffocation"] = 0;
      $f["ice_total_days"] = 0;
      $f["ice_attempt_day"] = -1;
      $f["ice_human_attempted"] = false;
      $f["ice_ai_attempted"] = false;
      $f["ice_attempt_roll"] = null;
      $f["ice_attempt_success"] = false;
      method(
        method($state, "setdefault", "chain", {}),
        "pop",
        "ice_hole",
        null,
      );
      $f["shelter_used"] = false;
      $f["crack_hint_pending"] = false;
      $f["shelter_hint_pending"] = false;
      $hib = method($state, "setdefault", "hibernate", {});
      if (truth(method($hib, "get", "青蛙", 0) > 0)) {
        $waking = method($hib, "pop", "青蛙");
        if (truth($waking_loss > 0)) {
          $waking = times($waking, 1.0 - $waking_loss);
          method(
            $events,
            "append",
            mod(
              "disaster:冰封期有些日子没能透气，苏醒的青蛙比入冬时少了%.0f%%。",
              times($waking_loss, 100),
            ),
          );
        }
        $pop["青蛙"] = plus(method($pop, "get", "青蛙", 0.0), $waking);
        method(
          $events,
          "append",
          plus("season:", $_season_text($state, "蛙醒")),
        );
      }
      if (truth(method($pop, "get", "睡莲", 0) >= 1)) {
        method(
          $events,
          "append",
          plus("season:", $_season_text($state, "睡莲抽芽")),
        );
      } else {
        if (truth(method($f, "get", "had_lily"))) {
          $pop["睡莲"] = 5.0;
          method(
            $events,
            "append",
            plus("season:", $_season_text($state, "睡莲重生")),
          );
        }
      }
    } else {
      if (truth(eq($season, "秋"))) {
        if (truth(method($pop, "get", "芦苇", 0) >= 1)) {
          method(
            $events,
            "append",
            plus("season:", $_season_text($state, "芦苇枯黄")),
          );
        }
      } else {
        if (truth(eq($season, "冬"))) {
          $f["winter_biomass_start"] = $_total_biomass($state);
          if (
            truth(
              or(
                () => method($pop, "get", "蚊子", 0) >= 1,
                () => method($pop, "get", "蜻蜓成虫", 0) >= 1,
              ),
            )
          ) {
            method(
              $events,
              "append",
              plus("season:", $_season_text($state, "昆虫冻死")),
            );
          }
          $pop["蚊子"] = 0.0;
          $pop["蜻蜓成虫"] = 0.0;
        }
      }
    }
  }
  $DISEASE_ONSET = {
    ["鲫鱼"]: [
      "几条鲫鱼游得歪歪扭扭，像是忘了该怎么摆尾。它们离开鱼群，独自漂在浅水处。",
      "一条鲫鱼侧着身子游了一段，又正过来，又侧过去。鳞片上没有光。",
      "水草丛里，一条鲫鱼悬在那里，鳃盖翕动得比平时慢。鱼群从它身边游过，它没有跟上去。",
      "有两条鲫鱼擦着水底的石头游过，蹭掉了鳞片。银亮的碎片沉在泥上，暗了下去。",
    ],
    ["鲤鱼"]: [
      "那条鲤鱼游得比平时慢。它不再拱翻底泥，只是慢慢划过水底，尾巴拖在后面。",
      "鲤鱼浮上来换气，嘴张了很久才合上。然后它沉下去，沉得比平时更深。",
      "深水里，鲤鱼的暗影不再巡游。它停在最暗的角落，一动不动。",
      "鲤鱼的鳞片上蒙了一层灰白的东西。它甩了甩尾，但那层灰白没有掉。",
    ],
    ["泥鳅"]: [
      "几条泥鳅从淤泥里钻出来，瘫在泥面上，不再钻回去。胡须软软地垂着。",
      "泥鳅把自己搁在腐叶上，身体弯成一个奇怪的弧度。泥面上没有它们钻出的新孔了。",
      "一条泥鳅扭了一下，又扭了一下，然后就不动了。它浮在泥面上，像一截断了的绳子。",
      "淤泥表面多了几条瘫着的泥鳅。它们平时只在夜里出来，现在却在光下暴露着。",
    ],
    ["水蚤"]: [
      "水蚤的颜色发暗了。它们不再是透明的，而是带着一层浑浊的灰。",
      [
        "光柱里的水蚤跳动得比平时慢。它们一顿一顿地浮沉，像是在水里挣扎。",
        [],
        $DAYLIGHT_WEATHERS,
      ],
      "几只水蚤沉在水底，细细的附肢还在动，但已经弹不起来了。",
      "成群的水蚤不再聚在光里。它们散开了，零零落落地漂着。",
    ],
    ["田螺"]: [
      "田螺的壳口冒出一团黏糊糊的东西，不是平时那种清亮的黏液痕。",
      "几只田螺停在了石头上，底下没有爬过的痕迹。它们已经很久没有移动了。",
      "田螺的壳口微微张开，里面的软体在轻轻抽搐，没有缩回去。",
      "石头上倒着一只田螺，壳朝天。它没有再翻过来。",
    ],
    ["孑孓"]: [
      "孑孓的扭动变得无力。它们悬在水面下，尾巴摆动的幅度越来越小。",
      "成片的孑孓不再同时沉浮。有的浮着不动，有的沉下去了就没再升上来。",
      "一条孑孓在水里打着转，扭动的节奏乱了。周围的孑孓也没有避开它。",
      "水面下那些倒挂的小身子歪歪斜斜的，有几个已经变成了灰白色。",
    ],
    ["水蚯蚓"]: [
      "曾经成团蠕动的水蚯蚓散开了。红色的细丝各自漂在泥面上，不再缠在一起。",
      "一条水蚯蚓脱离了泥面，在水里慢慢漂着。它不再扭动，只是随波逐流。",
      "泥面上那层红色的蠕动变薄了。更多的红丝散落在各处，一动不动。",
      "水蚯蚓从泥里往外爬，爬出来就停住了，摊在水底，颜色一天比一天暗。",
    ],
    ["淡水虾"]: [
      "淡水虾缩在石缝里，触须也不探出来了。石缝外面安安静静。",
      "一只淡水虾从石缝里跌了出来，弹了一下，没有弹回去。它侧躺在泥面上。",
      "几只虾聚在石缝口，半截身子露在外面，却没有退回去的意思。",
      "淡水虾的透明身子上出现了白色的斑点。它在原地转了几圈，又缩回了暗处。",
    ],
    ["青蛙"]: [
      "青蛙的叫声变哑了。平时清亮的蛙鸣变得沙哑，像是喉咙里塞了什么东西。",
      "一只青蛙蹲在浮萍上，鼓着腮，但始终没有叫出来。它张了张嘴，又合上了。",
      "青蛙跳进水里的动作变慢了。它蹬了一下腿，没蹬动，又蹬了一下，才滑进水里。",
      "岸边的青蛙不再追逐飞虫。它们趴着，眼睛半闭，对从嘴边飞过的蚊子毫无反应。",
    ],
    ["蟾蜍"]: [
      "蟾蜍趴着不动，比平时更久。它的眼睛一直睁着，但眼睑很久才眨一次。",
      "一只蟾蜍拖着后腿爬了一段，又停下来。身后的拖痕歪歪斜斜。",
      "蟾蜍的皮肤比平时更干了，裂出细小的纹。它蹲在泥地里，像一块真正的泥。",
      "夜色里，蟾蜍闷闷地叫了一声，只叫了一声。然后沉默了很久。",
    ],
    ["水黾"]: [
      "水黾在水面上打转，不再像平时那样沿着直线滑行。它的长腿在划着杂乱的圈。",
      "一只水黾停在水面上，长腿压出浅浅的凹坑，却没有移动。风吹过来，它只是轻轻晃了一下。",
      "水黾的滑行慢了。每一步都在水面压出更深的坑，像是水在用力拉着它。",
      "几只水黾撞在一起，没有像往常那样迅速弹开。它们各自歪着，慢慢漂远了。",
    ],
    ["河蚌"]: [
      "河蚌的壳缝不再张开。它紧紧地闭着，泥面上没有新吐出的小颗粒。",
      "一只河蚌从泥里浮出来半截，壳口朝上，像在等着什么。什么也没有流进去。",
      "河蚌的壳沿上积了一层灰暗的东西，不是泥，而是某种黏稠的膜。",
      "几只河蚌同时闭紧了。水从它们旁边流过，却没有一道被滤清的痕迹。",
    ],
    ["蜻蜓幼虫"]: [
      "蜻蜓幼虫伏在淤泥里，猎物从它面前游过，它没有出击。它的眼珠转了一下，又定住了。",
      "一只蜻蜓幼虫从潜伏的位置跌出来，侧躺在泥上。它的腿慢慢划动，没有翻身。",
      "蜻蜓幼虫的颜色变暗了，从灰褐变成了一种不健康的暗黑。它缩在水草根部，一动不动。",
      "捕肢弹了一下，是空的。蜻蜓幼虫没有再收回捕肢，它就这样伸展着，像一件脱了线的武器。",
    ],
  };
  $DISEASE_ONSET_GENERIC = [
    "%s 里出现了萎靡的个体，动作迟缓，体表蒙上一层灰翳。",
    "%s 的群体中，有些开始反应失常，像是染上了什么。",
    "%s 间隐隐有了病气，零星几只脱离了群体，歪斜着漂在一旁。",
  ];
  $DISEASE_SPREAD = [
    "水底多了几具小小的尸体。鲫鱼的白腹在暗色水面上格外显眼，一条、两条、三条。",
    "病不只是停留在一个物种身上了。隔壁的水层里，另一些影子也开始歪斜。",
    [
      "池塘安静了许多。那些平时在光柱里跳动的水蚤，现在稀稀落落，光柱空了大半。",
      [],
      $DAYLIGHT_WEATHERS,
    ],
    "死亡从水底蔓延到水面。孑孓不再扭动，田螺从石头上脱落，水黾的长腿折叠着漂在水上。",
    "青蛙不叫了。鱼群不再穿梭。只有腐气从水底升上来，在水面碎成细密的气泡。",
  ];
  $DISEASE_PEAK = [
    "水面漂着尸体。鲫鱼侧翻着，鳞片失去光泽，随波轻轻晃动。没有谁来清理它们。",
    [
      "曾经热闹的水层空了。光柱里没有跳动的影子，水草间没有穿梭的银光。池塘在沉默。",
      [],
      $DAYLIGHT_WEATHERS,
    ],
    "只有最强壮的还在挣扎。一条鲤鱼缓慢地巡游，从尸体中间穿过，尾鳍搅起的浑雾里带着腐味。",
    "水底铺着一层白色的螺壳，有些空了，有些半张着。螃蟹缩在石缝里，再没有挥过钳子。",
    "疫病像是把池塘的呼吸掐住了。水面不起波澜，水底不生涟漪，一切都压在沉闷里。",
  ];
  $DISEASE_TRANSMIT = [
    "病没有停在一个物种上。它顺着水流，顺着食物链，顺着每一次捕食和每一次接触，悄悄爬了过去。",
    "隔壁的种群开始歪斜。前几天还在活动的那些影子，现在也慢了下来，动作变了形。",
    "一种生命倒下后，吃它的那些也跟着倒了。病沿着食物链往上爬，每一步都踩着尸体。",
    "水面这边还没什么事，水底那边已经不行了。但水面这边也开始有征兆了。",
    "疫病像一道看不见的波纹，从第一个倒下的个体往外扩散，一圈一圈，越扩越远。",
  ];
  $DISEASE_END = [
    "活下来的个体重新开始活动。一条鲫鱼慢慢游过浅水，鳞片上重新有了光。",
    "水质一天比一天清。尸体沉入淤泥，被分解者慢慢消化。池塘在自愈。",
    "安静了很久之后，第一声响动出现了。是一只青蛙，试探般地叫了一声。然后又是一声。",
    [
      "水蚤重新出现在光柱里，先是几只，然后是一小群。它们弹跳着，光柱又活了。",
      [],
      $DAYLIGHT_WEATHERS,
    ],
    "池塘长长地吐了一口气。水面荡开一圈圈涟漪，不是死水了，是在重新呼吸。",
  ];
  $DISEASE_CHRON_START = [
    "池塘里有什么在悄悄蔓延。先是几条鱼游歪了，然后是更多的影子跟着歪斜。",
    "一种看不见的东西潜入了池塘。它在水里扩散，谁也不知道边界在哪里。",
    "池塘开始生病了。第一具尸体浮上水面的时候，谁也没想到这只是一个开始。",
    "水底的泥鳅不再钻泥，水面下的孑孓不再扭动。池塘的节奏乱了。",
    "安静是从水底开始的。然后一层一层往上蔓延，直到整个池塘都沉默了。",
  ];
  $DISEASE_CHRON_SPREAD = [
    "疫病不满足于一种宿主。它找到了新的载体，池塘里另一种生命也开始倒下。",
    "隔壁的种群没有幸免。歪斜的影子从一个物种蔓延到另一个，像一道无声的涟漪。",
    "病在水里转了一圈，又找到了新的落脚处。第二道防线也失守了。",
    "池塘里的死亡不再只属于一个物种。尸体从不同的水层浮上来，白腹、暗壳、透明的翅膀。",
    "疫病沿着食物链爬了上去。吃病体的那些，自己也病倒了。",
  ];
  $DISEASE_CHRON_END = [
    "活下来的重新站了起来。池塘沉默了一会儿，又开始动了。",
    "最后一批尸体沉入淤泥。水面重新映出天光，不再有白腹漂在上面。",
    "池塘瘦了一圈。但活下来的还在游，还在爬，还在叫。生命没有全部熄灭。",
    "疫病退去了。活下来的个体开始繁殖，池塘慢慢填满那些空了的角落。",
    "水重新变清，气泡重新从水底升起。池塘像是发了一场大烧，现在烧退了。",
  ];
  // Freeze CPython set iteration at PYTHONHASHSEED=0 (engine.py:3535).
  function $_disease_adjacent($state: any, $name: any): any {
    return at(
      {
        水藻: ["田螺", "鳑鲏", "蝌蚪", "淡水虾", "水蚤", "孑孓"],
        浮萍: ["田螺", "草鱼"],
        芦苇: ["田鼠"],
        水蚤: ["蜻蜓幼虫", "田螺", "鳑鲏", "蝌蚪", "淡水虾", "孑孓", "鲫鱼"],
        田螺: ["鳑鲏", "草鱼", "蝌蚪", "淡水虾", "水蚤", "孑孓"],
        蝌蚪: ["蜻蜓幼虫", "田螺", "鳑鲏", "淡水虾", "水蚤", "孑孓", "鲤鱼"],
        孑孓: [
          "蜻蜓幼虫",
          "田螺",
          "鳑鲏",
          "蝌蚪",
          "淡水虾",
          "水蚤",
          "泥鳅",
          "鲫鱼",
        ],
        蜻蜓幼虫: ["泥鳅", "鲫鱼", "鲤鱼"],
        鲫鱼: ["蜻蜓幼虫", "泥鳅", "鲤鱼"],
        青蛙: ["蟾蜍", "水黾"],
        鲤鱼: ["蜻蜓幼虫", "泥鳅"],
        草鱼: ["田螺"],
        鳑鲏: ["田螺", "蝌蚪", "淡水虾", "水蚤", "孑孓"],
        泥鳅: ["蜻蜓幼虫", "鲫鱼", "鲤鱼"],
        淡水虾: ["田螺", "鳑鲏", "蝌蚪", "水蚤", "孑孓", "鲤鱼"],
        河蚌: [],
        水黾: ["青蛙", "蟾蜍"],
        睡莲: ["草鱼"],
        蟾蜍: ["青蛙", "水黾"],
        水蚯蚓: ["泥鳅", "鲤鱼"],
        田鼠: [],
        细菌: [],
        蜻蜓成虫: ["青蛙", "蟾蜍"],
        蚊子: ["蟾蜍", "青蛙", "水黾"],
      },
      $name,
    ).slice();
  }
  // engine.py:3550
  function $_start_disease(
    $state: any,
    $events: any,
    $name: any,
    $r: any,
  ): any {
    at($state, "diseases")[$name] = {
      ["elapsed"]: 0,
      ["duration"]: method($r, "randint", 7, 10),
    };
    $_chronicle($state, $_pick($r, $DISEASE_CHRON_START));
    $_unlock($state, $events, "疫病爆发");
  }
  // engine.py:3556
  function $_process_disease($state: any, $events: any, $r: any): any {
    let $cands: any;
    let $d: any;
    let $day: any;
    let $diseases: any;
    let $ended: any;
    let $env: any;
    let $extra: any;
    let $immune: any;
    let $mult: any;
    let $name: any;
    let $new_n: any;
    let $newly: any;
    let $onset_p: any;
    let $phase: any;
    let $pop: any;
    let $sp: any;
    let $spread_p: any;
    let $t: any;
    let $target: any;
    let $turn: any;
    let $txt: any;
    $pop = at($state, "populations");
    $env = at($state, "env");
    $diseases = method($state, "setdefault", "diseases", {});
    $immune = method($state, "setdefault", "disease_immune", {});
    $turn = at($state, "turn");
    $ended = [];
    $newly = [];
    for ($name of iter($list(method($diseases, "keys")))) {
      $d = at($diseases, $name);
      $d["elapsed"] = plus(at($d, "elapsed"), 1);
      if (truth(method($pop, "get", $name, 0) < 0.5)) {
        method($ended, "append", $name);
        continue;
      }
      $day = at($d, "elapsed");
      $sp = at($SPECIES, $name);
      if (truth($day <= 2)) {
        [$phase, $mult] = ["onset", 1.0];
        if (truth(inside($name, $DISEASE_ONSET))) {
          $txt = $_pick_weather($state, $r, at($DISEASE_ONSET, $name));
        } else {
          $txt = mod($_pick_weather($state, $r, $DISEASE_ONSET_GENERIC), $name);
        }
      } else {
        if (truth($day <= 5)) {
          [$phase, $mult] = ["spread", 2.0];
          $txt = $_pick_weather($state, $r, $DISEASE_SPREAD);
        } else {
          [$phase, $mult] = ["peak", 3.0];
          $txt = $_pick_weather($state, $r, $DISEASE_PEAK);
        }
      }
      if (
        truth(
          and(
            () => $mult > 1.0,
            () => method($pop, "get", $name, 0) > 0,
          ),
        )
      ) {
        $extra = times(
          times(at($pop, $name), at($sp, "death_rate")),
          $mult - 1.0,
        );
        $new_n = $max(0.0, at($pop, $name) - $extra);
        $env["detritus"] = plus(
          at($env, "detritus"),
          times(at($pop, $name) - $new_n, 0.5),
        );
        $pop[$name] = $new_n;
      }
      method($events, "append", plus("disease:", $txt));
      $spread_p = truth($_chain_active($state, "sanitized")) ? 0.15 : 0.3;
      if (
        truth(
          and(
            () => eq($phase, "spread"),
            () => method($r, "chance", $spread_p),
          ),
        )
      ) {
        $cands = Array.from(
          (function* (): Generator<any> {
            for (const $a of iter($_disease_adjacent($state, $name)))
              if (
                truth(
                  and(
                    () => method($pop, "get", $a, 0) >= 1,
                    () => !inside($a, $diseases),
                    () => $turn > method($immune, "get", $a, -1),
                  ),
                )
              )
                yield $a;
          })(),
        );
        if (truth($cands)) {
          $target = at($cands, method($r, "randint", 0, $len($cands) - 1));
          method($newly, "append", $target);
          $_chronicle($state, $_pick($r, $DISEASE_CHRON_SPREAD));
          method(
            $events,
            "append",
            plus("disease:", $_pick($r, $DISEASE_TRANSMIT)),
          );
        }
      }
      if (truth($day >= at($d, "duration"))) {
        method($ended, "append", $name);
      }
    }
    for ($name of iter($ended)) {
      method($diseases, "pop", $name, null);
      $immune[$name] = plus($turn, 30);
      $_chronicle($state, $_pick($r, $DISEASE_CHRON_END));
      method(
        $events,
        "append",
        plus("disease:", $_pick_weather($state, $r, $DISEASE_END)),
      );
    }
    for ($t of iter($newly)) {
      method($diseases, "setdefault", $t, {
        ["elapsed"]: 0,
        ["duration"]: method($r, "randint", 7, 10),
      });
    }
    $onset_p = times(0.03, truth($_meiyu_long($state)) ? 1.2 : 1.0);
    for ($name of iter($RESIDENT_SPECIES)) {
      if (
        truth(
          or(
            () => inside($name, $diseases),
            () => $turn <= method($immune, "get", $name, -1),
          ),
        )
      ) {
        continue;
      }
      if (
        truth(
          and(
            () =>
              method($pop, "get", $name, 0) >
              times(0.8, at(at($SPECIES, $name), "max_capacity")),
            () => method($r, "chance", $onset_p),
          ),
        )
      ) {
        $_start_disease($state, $events, $name, $r);
        break;
      }
    }
  }
  // engine.py:3623
  function $tick($state: any): any {
    let $_prev_pop: any;
    let $bac: any;
    let $bac_k: any;
    let $base_light: any;
    let $births: any;
    let $bonus: any;
    let $br: any;
    let $cdp: any;
    let $cn: any;
    let $cname: any;
    let $consumed_detritus: any;
    let $csp: any;
    let $d: any;
    let $death: any;
    let $deaths: any;
    let $decompose: any;
    let $deltas: any;
    let $dem: any;
    let $desc: any;
    let $do_sat: any;
    let $drought_cap: any;
    let $duckweed_cover: any;
    let $eaten: any;
    let $eff: any;
    let $env: any;
    let $events: any;
    let $exchange: any;
    let $extinct_now: any;
    let $f: any;
    let $factor: any;
    let $flybugs: any;
    let $food_demand: any;
    let $food_eff: any;
    let $food_factor: any;
    let $fsrc: any;
    let $growth: any;
    let $hib: any;
    let $hist: any;
    let $ice: any;
    let $k: any;
    let $kill: any;
    let $killed: any;
    let $light_target: any;
    let $lost: any;
    let $n: any;
    let $name: any;
    let $new_n: any;
    let $o2_cost: any;
    let $peff: any;
    let $photo: any;
    let $pond_score: any;
    let $pop: any;
    let $prev_season: any;
    let $prey: any;
    let $r: any;
    let $real_food: any;
    let $sbf: any;
    let $season: any;
    let $share: any;
    let $sp: any;
    let $sp_b: any;
    let $target: any;
    let $temp_factor: any;
    let $turn: any;
    let $w_do: any;
    let $w_light: any;
    let $w_nut: any;
    let $w_temp: any;
    let $w_turb: any;
    $r = $rng_from($state);
    $events = [];
    $pop = at($state, "populations");
    $env = at($state, "env");
    $_prev_pop = Object.fromEntries(
      (function* (): Generator<any> {
        for (const $n of iter($RESIDENT_SPECIES))
          yield [$n, method($pop, "get", $n, 0.0)];
      })(),
    );
    $state["prev_env"] = {
      ["dissolved_oxygen"]: at($env, "dissolved_oxygen"),
      ["nutrients"]: at($env, "nutrients"),
      ["detritus"]: at($env, "detritus"),
    };
    $state["turn"] = plus(at($state, "turn"), 1);
    $turn = at($state, "turn");
    $season = $season_of($turn);
    $prev_season = at($state, "season");
    $state["season"] = $season;
    $_roll_weather($state, $r, $season);
    if (truth(!eq($season, $prev_season))) {
      $desc = $_season_desc($state, $season);
      method($events, "append", plus("season:", $desc));
      $_chronicle($state, mod("入%s，%s", [$season, $desc]));
    }
    $_season_events($state, $events, $season, $prev_season);
    $target = at($SEASON_ENV, $season);
    [$w_light, $w_temp, $w_do, $w_nut, $w_turb] = $_weather_env_mod($state);
    $env["water_temp"] = plus(
      at($env, "water_temp"),
      times($_ramped_target_temp($turn) - at($env, "water_temp"), 0.34),
    );
    $env["water_temp"] = $_clamp(
      plus(at($env, "water_temp"), $w_temp),
      0.0,
      40.0,
    );
    if (
      truth(
        and(
          () => eq($season, "冬"),
          () => at($env, "water_temp") < 4.0,
        ),
      )
    ) {
      if (truth(!truth(method(at($state, "flags"), "get", "ice_on")))) {
        at($state, "flags")["ice_on"] = true;
        method(
          $events,
          "append",
          plus(
            plus("weather:", $_season_text($state, "结冰")),
            at($HUMAN_HELP_HINT, "结冰"),
          ),
        );
      }
    }
    $ice = method(at($state, "flags"), "get", "ice_on", false);
    $duckweed_cover = $_surface_cover($state);
    $light_target = times(
      times(
        times(
          at($target, "light"),
          truth($_chain_active($state, "fog")) ? 0.3 : 1.0,
        ),
        truth($ice) ? 0.3 : 1.0,
      ),
      $w_light,
    );
    $base_light = times(
      times($light_target, 1 - times(0.6, $duckweed_cover)),
      1 - times(0.5, at($env, "turbidity")),
    );
    $env["light"] = plus(
      at($env, "light"),
      times($base_light - at($env, "light"), 0.3),
    );
    $env["light"] = $_clamp(at($env, "light"), 0.0, 1.0);
    $env["turbidity"] = $_clamp(times(at($env, "turbidity"), 0.9), 0.0, 1.0);
    $env["turbidity"] = $_clamp(plus(at($env, "turbidity"), $w_turb), 0.0, 1.0);
    $env["nutrients"] = plus(at($env, "nutrients"), $w_nut);
    if (truth(eq($season, "秋"))) {
      $env["detritus"] = plus(at($env, "detritus"), 0.5);
    }
    $do_sat = $_clamp(14.6 - times(0.35, at($env, "water_temp")), 4.0, 14.6);
    $photo = times(times(0.002, at($pop, "水藻")), at($env, "light"));
    $exchange = truth($duckweed_cover < 0.8) ? 1.0 : 0.2;
    $env["dissolved_oxygen"] = plus(
      at($env, "dissolved_oxygen"),
      plus(
        times(times($do_sat - at($env, "dissolved_oxygen"), 0.3), $exchange),
        times($photo, 0.01),
      ),
    );
    if (truth($ice)) {
      $env["dissolved_oxygen"] = at($env, "dissolved_oxygen") - 0.5;
      at($state, "flags")["ice_total_days"] = plus(
        method(at($state, "flags"), "get", "ice_total_days", 0),
        1,
      );
      if (truth(!truth($_chain_active($state, "ice_hole")))) {
        at($state, "flags")["ice_suffocation"] = plus(
          method(at($state, "flags"), "get", "ice_suffocation", 0),
          1,
        );
      }
    }
    if (
      truth(
        and(
          () => $ice,
          () => $_chain_active($state, "ice_hole"),
        ),
      )
    ) {
      $env["dissolved_oxygen"] = plus(at($env, "dissolved_oxygen"), 0.3);
    }
    if (truth($duckweed_cover >= 0.9)) {
      $env["dissolved_oxygen"] = at($env, "dissolved_oxygen") - 1.0;
      $env["light"] = $min(at($env, "light"), 0.1);
    } else {
      if (truth($duckweed_cover >= 0.7)) {
        $env["dissolved_oxygen"] = at($env, "dissolved_oxygen") - 0.3;
      }
    }
    $env["dissolved_oxygen"] = plus(at($env, "dissolved_oxygen"), $w_do);
    $env["dissolved_oxygen"] = $_clamp(at($env, "dissolved_oxygen"), 0.0, 16.0);
    if (truth(eq($season, "冬"))) {
      if (truth(method($pop, "get", "睡莲", 0) >= 1)) {
        at($state, "flags")["had_lily"] = true;
        $pop["睡莲"] = 0.0;
      }
      $pop["蚊子"] = 0.0;
      $pop["蜻蜓成虫"] = 0.0;
      if (truth(method($pop, "get", "青蛙", 0) > 0)) {
        $hib = method($state, "setdefault", "hibernate", {});
        $hib["青蛙"] = plus(method($hib, "get", "青蛙", 0.0), at($pop, "青蛙"));
        $pop["青蛙"] = 0.0;
      }
    }
    $_process_weather($state, $events);
    $_process_invasions($state, $events);
    $temp_factor = $_clamp(
      1 - $abs(at($env, "water_temp") - 24) / 30,
      0.2,
      1.0,
    );
    $drought_cap = truth($_chain_active($state, "drought")) ? 0.5 : 1.0;
    for ($name of iter(["水藻", "浮萍", "睡莲", "芦苇"])) {
      $sp = at($SPECIES, $name);
      $n = at($pop, $name);
      if (
        truth(
          and(
            () => $n <= 0,
            () => inside($name, ["睡莲"]),
          ),
        )
      ) {
        continue;
      }
      if (truth(eq($name, "水藻"))) {
        $k = times(
          times(at($sp, "max_capacity"), at($env, "light")),
          $_clamp(at($env, "nutrients") / 50, 0.1, 2.0),
        );
      } else {
        if (truth(eq($name, "浮萍"))) {
          $k = times(
            times(
              at($sp, "max_capacity"),
              plus(
                0.7,
                times(0.3, $_clamp(at($env, "nutrients") / 50, 0.0, 1.0)),
              ),
            ),
            plus(0.75, times(0.25, at($target, "light"))),
          );
        } else {
          if (truth(eq($name, "睡莲"))) {
            $k = times(
              times(
                at($sp, "max_capacity"),
                plus(
                  0.6,
                  times(0.4, $_clamp(at($env, "nutrients") / 50, 0.0, 1.0)),
                ),
              ),
              plus(0.7, times(0.3, at($target, "light"))),
            );
          } else {
            $k = times(at($sp, "max_capacity"), $temp_factor);
          }
        }
      }
      $k = $max(1.0, times($k, $drought_cap));
      $sbf = $_season_birth_factor($state, $name, $season);
      if (truth(eq($_weather($state), "春寒"))) {
        $sbf = 0.0;
      }
      if (
        truth(
          and(
            () => eq($name, "水藻"),
            () => $_meiyu_long($state),
          ),
        )
      ) {
        $sbf = times($sbf, 0.8);
      }
      if (truth(eq($name, "水藻"))) {
        $sbf = times($sbf, $_apple_snail_algae_factor($state));
      }
      $growth = times(
        times(times(times(at($sp, "birth_rate"), $sbf), $temp_factor), $n),
        1 - $n / $k,
      );
      $death = times(
        times(
          times(
            at($sp, "death_rate"),
            $_season_death_factor($state, $name, $season, $turn),
          ),
          $_weather_death($state, $name),
        ),
        $n,
      );
      $pop[$name] = $max(0.0, plus($n, $growth) - $death);
      if (
        truth(
          and(
            () => eq($name, "浮萍"),
            () => eq($_weather($state), "大风"),
          ),
        )
      ) {
        $pop[$name] = times(at($pop, $name), 0.97);
      }
      if (
        truth(
          and(
            () => inside($name, ["水藻", "浮萍", "睡莲"]),
            () => $death > 0,
          ),
        )
      ) {
        $env["detritus"] = plus(at($env, "detritus"), times($death, 0.2));
      }
      if (truth(inside($name, ["水藻", "浮萍", "睡莲"]))) {
        $env["nutrients"] = $max(
          0.0,
          at($env, "nutrients") - times($max(0.0, $growth), 0.05),
        );
      }
      if (truth(eq($name, "芦苇"))) {
        $env["nutrients"] = $max(
          0.0,
          at($env, "nutrients") - times($max(0.0, $growth), 0.03),
        );
      }
    }
    $consumed_detritus = 0.0;
    $deltas = Object.fromEntries(
      (function* (): Generator<any> {
        for (const $name of iter($SPECIES)) yield [$name, 0.0];
      })(),
    );
    for ($name of iter($SPECIES)) {
      $sp = at($SPECIES, $name);
      if (
        truth(
          and(
            () => !truth(at($sp, "food_sources")),
            () => !truth(method($sp, "get", "detritus_feeder")),
          ),
        )
      ) {
        continue;
      }
      $n = at($pop, $name);
      if (truth($n <= 0)) {
        continue;
      }
      $eff = times(at($sp, "predation"), $temp_factor);
      $food_eff = method($sp, "get", "food_efficiency", {});
      for ($prey of iter(at($sp, "food_sources"))) {
        if (truth(!inside($prey, $pop))) {
          continue;
        }
        $peff = times($eff, method($food_eff, "get", $prey, 1.0));
        if (
          truth(
            and(
              () => inside($prey, ["鲫鱼", "泥鳅"]),
              () => method(at($state, "flags"), "get", "heron_resident"),
            ),
          )
        ) {
          $peff = times($peff, 0.8);
        }
        $eaten = $_clamp(
          times(times($peff, $n), at($pop, $prey)),
          0,
          times(at($pop, $prey), 0.5),
        );
        $deltas[$prey] = at($deltas, $prey) - $eaten;
        $deltas[$name] = plus(at($deltas, $name), times($eaten, 0.15));
      }
      if (truth(method($sp, "get", "detritus_feeder"))) {
        $d = $_clamp(
          times(times(0.0005, $n), at($env, "detritus")),
          0,
          times(at($env, "detritus"), 0.3),
        );
        $consumed_detritus = plus($consumed_detritus, $d);
        $deltas[$name] = plus(at($deltas, $name), times($d, 0.05));
      }
    }
    $env["detritus"] = $max(0.0, at($env, "detritus") - $consumed_detritus);
    for ([$name, $d] of iter(method($deltas, "items"))) {
      $pop[$name] = $max(0.0, plus(at($pop, $name), $d));
    }
    $food_demand = {};
    for ($cname of iter($SPECIES)) {
      $csp = at($SPECIES, $cname);
      if (truth(eq(at($csp, "trophic"), "producer"))) {
        continue;
      }
      $cn = method($pop, "get", $cname, 0);
      if (truth($cn <= 0)) {
        continue;
      }
      for ($fsrc of iter(at($csp, "food_sources"))) {
        if (truth(eq($fsrc, "飞虫"))) {
          continue;
        }
        $food_demand[$fsrc] = plus(
          method($food_demand, "get", $fsrc, 0.0),
          $cn,
        );
      }
    }
    for ($name of iter($SPECIES)) {
      $sp = at($SPECIES, $name);
      if (truth(eq(at($sp, "trophic"), "producer"))) {
        continue;
      }
      $n = at($pop, $name);
      if (truth($n <= 0)) {
        continue;
      }
      $br = times(
        times(
          at($sp, "birth_rate"),
          $_season_birth_factor($state, $name, $season),
        ),
        $temp_factor,
      );
      if (truth(at($sp, "food_sources"))) {
        $real_food = 0.0;
        for ($f of iter(at($sp, "food_sources"))) {
          if (truth(eq($f, "飞虫"))) {
            continue;
          }
          $dem = method($food_demand, "get", $f, 0.0);
          $share = truth($dem > 0) ? $n / $dem : 0.0;
          $real_food = plus(
            $real_food,
            times(method($pop, "get", $f, 0), $share),
          );
        }
        $factor = plus(
          0.2,
          times(
            0.8,
            $_clamp($real_food / times(at($sp, "max_capacity"), 0.5), 0.0, 1.0),
          ),
        );
        if (truth(inside("飞虫", at($sp, "food_sources")))) {
          $flybugs = or(
            () => method($pop, "get", "水藻", 0) > 0,
            () => method($pop, "get", "浮萍", 0) > 0,
            () => at($env, "detritus") > 0,
          );
          if (truth($flybugs)) {
            $factor = $max($factor, 0.3);
          }
        }
        $br = times($br, $factor);
      }
      if (truth(method($sp, "get", "detritus_breeder"))) {
        $br = times(
          $br,
          plus(1.0, $_clamp(at($env, "detritus") / 100.0, 0.0, 1.5)),
        );
      }
      $bonus = method($sp, "get", "detritus_breed_bonus");
      if (
        truth(
          and(
            () => $bonus,
            () => at($env, "detritus") > at($bonus, "threshold"),
          ),
        )
      ) {
        $br = times($br, at($bonus, "mult"));
      }
      if (
        truth(
          and(
            () => eq($name, "鳑鲏"),
            () => method($pop, "get", "河蚌", 0) >= 1,
          ),
        )
      ) {
        $br = times($br, 1.5);
      }
      if (
        truth(
          and(
            () => eq($name, "河蚌"),
            () => method($pop, "get", "鳑鲏", 0) >= 1,
          ),
        )
      ) {
        $br = times($br, 1.3);
      }
      if (
        truth(
          and(
            () => eq($name, "青蛙"),
            () => method($pop, "get", "睡莲", 0) >= 1,
          ),
        )
      ) {
        $br = times($br, 1.3);
      }
      if (
        truth(
          and(
            () => eq($name, "青蛙"),
            () => $_chain_active($state, "drought"),
            () => !truth(method($sp, "get", "drought_immune")),
          ),
        )
      ) {
        $br = times($br, 0.85);
      }
      if (
        truth(
          and(
            () => method($sp, "get", "drought_immune"),
            () => $_chain_active($state, "drought"),
          ),
        )
      ) {
        $br = times($br, 1.5);
      }
      if (
        truth(
          and(
            () => eq($season, "冬"),
            () => !truth(method($sp, "get", "no_hibernate")),
            () => inside($name, ["青蛙"]),
          ),
        )
      ) {
        $br = times($br, 0.5);
      }
      if (
        truth(
          and(
            () => eq($name, "泥鳅"),
            () => method($pop, "get", "水蚯蚓", 0) > 100,
          ),
        )
      ) {
        $br = times($br, 1.2);
      }
      $br = times($br, $_weather_birth($state, $name));
      if (
        truth(
          and(
            () => eq($name, "孑孓"),
            () => $_meiyu_long($state),
          ),
        )
      ) {
        $br = times($br, 1.2);
      }
      $k = times(at($sp, "max_capacity"), $drought_cap);
      $births = times(times($br, $n), 1 - $n / $max(1.0, $k));
      $deaths = times(
        times(
          times(
            at($sp, "death_rate"),
            $_season_death_factor($state, $name, $season, $turn),
          ),
          $_weather_death($state, $name),
        ),
        $n,
      );
      if (
        truth(
          and(
            () => method($sp, "get", "needs_oxygen"),
            () => at($env, "dissolved_oxygen") < 4.0,
          ),
        )
      ) {
        $deaths = plus(
          $deaths,
          times(times($n, 4.0 - at($env, "dissolved_oxygen")) / 4.0, 0.5),
        );
      }
      if (
        truth(
          and(
            () => inside($name, $FISH),
            () => at($env, "dissolved_oxygen") < 3.0,
          ),
        )
      ) {
        $deaths = times($deaths, 3.0);
      }
      $cdp = method($sp, "get", "cover_death_penalty");
      if (
        truth(
          and(
            () => $cdp,
            () => $_surface_cover($state) > at($cdp, "threshold"),
          ),
        )
      ) {
        $deaths = times($deaths, at($cdp, "mult"));
      }
      if (
        truth(
          and(
            () => eq($name, "青蛙"),
            () => $_chain_active($state, "drought"),
            () => !truth(method($sp, "get", "drought_immune")),
          ),
        )
      ) {
        $deaths = times($deaths, 1.5);
      }
      if (
        truth(
          and(
            () => eq($name, "田鼠"),
            () => $_has_settler($state, "水蛇"),
          ),
        )
      ) {
        $deaths = times($deaths, 0.5);
      }
      if (
        truth(
          and(
            () => eq($season, "冬"),
            () => eq($name, "青蛙"),
          ),
        )
      ) {
        $deaths = times($deaths, 0.5);
      }
      $new_n = $max(0.0, plus($n, $births) - $deaths);
      $env["detritus"] = plus(
        at($env, "detritus"),
        truth($new_n < $n) ? times($n - $new_n, 0.5) : 0.0,
      );
      $pop[$name] = $new_n;
    }
    if (truth(eq($_weather($state), "秋霜"))) {
      for ($name of iter(["蚊子", "蜻蜓成虫"])) {
        if (truth(method($pop, "get", $name, 0) > 0)) {
          $pop[$name] = times(at($pop, $name), 0.8);
        }
      }
    }
    $_apply_special_effects($state, $events, $r);
    $_process_disease($state, $events, $r);
    $_process_biological_disasters($state, $events, $r);
    $_process_lifecycle($state, $events, $r);
    $_process_spawning($state, $events, $season);
    $bac = at($pop, "细菌");
    $sp_b = at($SPECIES, "细菌");
    $food_factor = $_clamp(at($env, "detritus") / 100, 0.0, 2.0);
    $bac_k = times(at($sp_b, "max_capacity"), $food_factor);
    $bac =
      plus(
        $bac,
        times(
          times(at($sp_b, "birth_rate"), $bac),
          1 - $bac / $max(1.0, $bac_k),
        ),
      ) - times(at($sp_b, "death_rate"), $bac);
    $bac = $max(1.0, $bac);
    $decompose = $_clamp(
      times(times(0.002, $bac), at($env, "detritus")),
      0,
      at($env, "detritus"),
    );
    $o2_cost = times($decompose, 0.02);
    $env["detritus"] = at($env, "detritus") - $decompose;
    $env["nutrients"] = plus(at($env, "nutrients"), times($decompose, 0.4));
    $env["dissolved_oxygen"] = $max(
      0.0,
      at($env, "dissolved_oxygen") - $o2_cost,
    );
    $pop["细菌"] = $bac;
    if (
      truth(
        and(
          () => at($env, "dissolved_oxygen") < 2.0,
          () => at($env, "detritus") > 150,
        ),
      )
    ) {
      $kill = 0.4;
      for ($name of iter($SPECIES)) {
        if (truth(method(at($SPECIES, $name), "get", "needs_oxygen"))) {
          $lost = times(at($pop, $name), $kill);
          $pop[$name] = at($pop, $name) - $lost;
          $env["detritus"] = plus(at($env, "detritus"), times($lost, 0.5));
        }
      }
      method(
        $events,
        "append",
        "crisis:水里像被抽走了呼吸，鱼纷纷浮起，白腹朝天。",
      );
      $_unlock($state, $events, "翻塘");
    }
    if (truth(at($env, "dissolved_oxygen") < 1.5)) {
      if (
        truth(!truth(method(at($state, "flags"), "get", "turnover_alerted")))
      ) {
        $killed = 0.0;
        for ($name of iter($FISH)) {
          $lost = times(method($pop, "get", $name, 0), 0.5);
          $pop[$name] = $max(0.0, method($pop, "get", $name, 0) - $lost);
          $env["detritus"] = plus(at($env, "detritus"), times($lost, 0.5));
          $killed = plus($killed, $lost);
        }
        at($state, "flags")["turnover_alerted"] = true;
        if (truth($killed >= 1)) {
          method(
            $events,
            "append",
            "crisis:溶氧跌到了谷底，水面成片翻起白肚。这一夜过后，池塘里的鱼几乎死绝了。",
          );
          $_unlock($state, $events, "第一次翻塘");
          $_unlock($state, $events, "翻塘");
        }
      }
    } else {
      if (truth(at($env, "dissolved_oxygen") >= 3.0)) {
        at($state, "flags")["turnover_alerted"] = false;
      }
    }
    $env["nutrients"] = $_clamp(at($env, "nutrients"), 0.0, 500.0);
    $env["detritus"] = $_clamp(at($env, "detritus"), 0.0, 1000.0);
    if (
      truth(
        and(
          () => at($env, "nutrients") > 180,
          () => method($pop, "get", "水藻", 0) < 1,
        ),
      )
    ) {
      $pop["水藻"] = 10.0;
      method(
        $events,
        "append",
        plus("eutrophication:", $_pick_t($state, $EUTROPHICATION_TEXT)),
      );
      $_chronicle($state, "池塘富营养化，水藻自然萌发。");
    }
    $_process_settlers($state, $events, $r);
    $_calm_rat_plague(
      $state,
      $events,
      "捕食者压住了鼠群，岸边重新安静下来——鼠患成功平息。",
    );
    $_update_max_seen($state);
    $_update_streaks($state);
    $_check_discovery($state, $events);
    $_folio_update_species($state);
    $_natural_recovery($state, $events, $r);
    $_random_events($state, $events, $r, $season);
    $_calm_rat_plague(
      $state,
      $events,
      "来访的猎手把鼠群赶散了，岸边重新安静下来——鼠患成功平息。",
    );
    $_detect_pause($state, $events);
    $pond_score = at($_pond_score($state), 0);
    $_update_score_tracking($state, $pond_score);
    $_check_achievements($state, $events, $pond_score);
    if (truth(eq(mod($turn, $YEAR_LEN), 0))) {
      $_year_report($state, $events);
    }
    for ($name of iter($RESIDENT_SPECIES)) {
      if (
        truth(
          and(
            () => at($pop, $name) >= 1,
            () => !inside($name, at($state, "seen")),
          ),
        )
      ) {
        method(at($state, "seen"), "append", $name);
      }
    }
    $extinct_now = $any(
      (function* (): Generator<any> {
        for (const $n of iter($RESIDENT_SPECIES))
          if (truth(inside($n, at($state, "seen"))))
            yield !truth($_is_present($state, $n));
      })(),
    );
    if (truth($extinct_now)) {
      at($state, "flags")["days_no_extinction"] = 0;
    } else {
      at($state, "flags")["days_no_extinction"] = plus(
        at(at($state, "flags"), "days_no_extinction"),
        1,
      );
    }
    $state["last_delta"] = Object.fromEntries(
      (function* (): Generator<any> {
        for (const $n of iter($RESIDENT_SPECIES))
          if (
            truth(
              !eq(
                $int($round(at($pop, $n) - method($_prev_pop, "get", $n, 0.0))),
                0,
              ),
            )
          )
            yield [
              $n,
              $int($round(at($pop, $n) - method($_prev_pop, "get", $n, 0.0))),
            ];
      })(),
    );
    $hist = method($state, "setdefault", "history", []);
    method($hist, "append", {
      ["turn"]: $turn,
      ["pop"]: Object.fromEntries(
        (function* (): Generator<any> {
          for (const $n of iter($RESIDENT_SPECIES))
            if (truth($_ipop($state, $n) > 0)) yield [$n, $_ipop($state, $n)];
        })(),
      ),
      ["DO"]: $round(at($env, "dissolved_oxygen"), 1),
      ["nutrients"]: $round(at($env, "nutrients"), 0),
      ["detritus"]: $round(at($env, "detritus"), 0),
    });
    if (truth($len($hist) > 30)) {
      $hist.splice(0, $len($hist) - 30);
    }
    $state["log"] = $events;
    $commit_rng($state, $r);
    return $events;
  }
  // engine.py:4053
  function $_has_settler($state: any, $name: any): any {
    return $any(
      (function* (): Generator<any> {
        for (const $s of iter(method($state, "get", "settlers", [])))
          yield eq(at($s, "name"), $name);
      })(),
    );
  }
  // engine.py:4057
  function $_settler_count($state: any, $name: any): any {
    return $sum(
      (function* (): Generator<any> {
        for (const $s of iter(method($state, "get", "settlers", [])))
          if (truth(eq(at($s, "name"), $name))) yield 1;
      })(),
    );
  }
  // engine.py:4061
  function $_settler_pair_compatible(
    $first: any,
    $second: any,
    $mature_only: any = true,
  ): any {
    let $first_id: any;
    let $first_parents: any;
    let $second_id: any;
    let $second_parents: any;
    if (
      truth(
        or(
          () => $first == $second,
          () =>
            !eq(method($first, "get", "name"), method($second, "get", "name")),
        ),
      )
    ) {
      return false;
    }
    if (
      truth(
        and(
          () => $mature_only,
          () =>
            or(
              () => method($first, "get", "juvenile"),
              () => method($second, "get", "juvenile"),
            ),
        ),
      )
    ) {
      return false;
    }
    if (
      truth(
        or(
          () => method($first, "get", "legacy_kinship_unknown"),
          () => method($second, "get", "legacy_kinship_unknown"),
        ),
      )
    ) {
      return false;
    }
    $first_id = method($first, "get", "settler_id");
    $second_id = method($second, "get", "settler_id");
    if (
      truth(
        or(
          () => !truth($first_id),
          () => !truth($second_id),
          () => eq($first_id, $second_id),
        ),
      )
    ) {
      return false;
    }
    $first_parents = $set(
      or(
        () => method($first, "get", "parent_ids"),
        () => [],
      ),
    );
    $second_parents = $set(
      or(
        () => method($second, "get", "parent_ids"),
        () => [],
      ),
    );
    if (
      truth(
        or(
          () => inside($first_id, $second_parents),
          () => inside($second_id, $first_parents),
        ),
      )
    ) {
      return false;
    }
    if (truth(method($first_parents, "intersection", $second_parents))) {
      return false;
    }
    return true;
  }
  // engine.py:4083
  function $_compatible_settler_pairs(
    $settlers: any,
    $name: any,
    $mature_only: any = true,
  ): any {
    let $first: any;
    let $idx: any;
    let $pairs: any;
    let $same_species: any;
    let $second: any;
    $same_species = Array.from(
      (function* (): Generator<any> {
        for (const $s of iter($settlers))
          if (truth(eq(method($s, "get", "name"), $name))) yield $s;
      })(),
    );
    $pairs = [];
    for ([$idx, $first] of iter($enumerate($same_species))) {
      for ($second of iter(slice($same_species, plus($idx, 1), null, null))) {
        if (truth($_settler_pair_compatible($first, $second, $mature_only))) {
          method($pairs, "append", [$first, $second]);
        }
      }
    }
    return $pairs;
  }
  // engine.py:4093
  function $_can_invite_settler($state: any, $name: any): any {
    let $cap: any;
    let $count: any;
    $cap = method(
      method($SETTLER_TYPES, "get", $name, {}),
      "get",
      "max_count",
      2,
    );
    $count = $_settler_count($state, $name);
    if (truth($count >= $cap)) {
      return false;
    }
    if (truth($count < 2)) {
      return true;
    }
    return !truth(
      $_compatible_settler_pairs(
        method($state, "get", "settlers", []),
        $name,
        false,
      ),
    );
  }
  $PAIR_CHOICE_DESC = {
    ["蛇"]: [
      "芦苇丛边多了一条水蛇，细长的身子滑过浅水，停在原来的水蛇盘踞处不远。两条蛇昂起头，互相看了看，然后各自重新盘好，中间隔着一段芦苇根。",
      "浅水里滑过来一道细长的波纹，在芦苇根部停住。盘踞在那里的水蛇昂起头，新来的也昂起头，两条蛇的信子在空中碰了一下，然后同时低下去。",
      "黄昏，芦苇根旁的水面荡开两道波纹。一条水蛇从东边滑过来，另一条从西边。它们在芦苇最密的地方相遇，身体轻轻擦过，然后各自卷进相邻的两丛苇根。",
    ],
    ["流浪乌龟"]: [
      "岸边又爬来一只乌龟，壳上沾着湿泥。原来那只趴在石头上，偏了偏头。新来的慢慢爬进浅水，在老乌龟旁边停了下来。",
      "老乌龟趴的那块石头旁边，多了一颗湿漉漉的脑袋。新来的乌龟壳上还有干泥，正慢慢把前爪搭上石头边缘。老乌龟没有缩进壳里，只是往旁边挪了挪。",
      "浅水里慢慢爬过来一个圆壳，一步一步，水从壳沿淌下去。石头上的乌龟睁开眼，看着新来的慢慢靠近，两只龟的鼻子几乎碰了一下，然后各自把头转向不同的方向。",
    ],
    ["螃蟹"]: [
      "浑水里横着走出一只螃蟹，钳子举着，像是在探路。石缝里那只螃蟹探出半个身子，两只蟹在水底碰了碰钳子，各自退开一点，又靠近了。",
      "石缝里的螃蟹忽然竖起钳子。浑水中，另一只螃蟹正横着朝这边挪，步子不快，每一步都在泥沙上踩出一个浅浅的坑。两只蟹的钳子互相碰了碰，没有夹下去。",
      "水面下，一团浑雾里走出另一只螃蟹，横着身子，大钳子拖过泥沙。原来那只从石缝里探出柄眼，看了很久，终于整个身子挪了出来。两只蟹在浑雾散尽之前碰了头。",
    ],
    ["野鸭"]: [
      "水面落下一只野鸭，游向原来的那只。两只鸭在水上兜了一圈，并排停下来，颈子朝同一个方向转。",
      "午后的水面上，一只野鸭从天空盘旋了两圈，稳稳落在原来那只旁边。两只鸭同时把头埋进水里，又同时冒出来，甩出的水珠溅在一起。",
      "芦苇丛边，原来那只野鸭忽然昂头叫了一声。天上传来回应，另一只野鸭收翅落水，溅起一小片水花。两只鸭面对面游了半圈，然后并肩朝池塘深处划去。",
    ],
    ["翠鸟定居"]: [
      "枯枝上多了一道蓝影。不是原来那只。两只翠鸟各踞枝头一端，中间隔着半截枯枝，谁也没有飞走。",
      "又一道蓝影从水面掠过，落在原来那只翠鸟下方的枝杈上。原来那只低头看了它一眼，没有俯冲驱赶，只是往旁边挪了半寸。",
      "清晨，枯枝上蹲着两只翠鸟。一只在梳理胸前的羽毛，另一只歪头看着水面。它们之间隔着的距离，刚好够放下第三条影子。",
    ],
    ["苍鹭定居"]: [
      "岸边多了一只苍鹭，衔着枯枝，站在高草丛边。原来那只站在浅水里，偏头看了看，没有驱赶，也没有走开。",
      "黄昏的光里，一只苍鹭衔着枯枝降落在岸边。浅水里那只慢慢走上岸，两只苍鹭面对面站了一会儿，长颈交错，像在交换什么秘密。",
      "浅水里那只苍鹭忽然昂起头——岸边走来另一只苍鹭，步子很慢，长腿抬得高高的。两只鸟在浅水与岸的交界处停住，同时望向水面，又同时收回目光。",
    ],
  };
  $PAIR_SETTLE_TEXT = {
    ["水蛇"]: [
      "你默许了它的到来。两条水蛇共享这片芦苇丛，各盘各的，偶尔在水中并排滑行。温暖季节里，这片芦苇深处可能会多出几枚粘在茎根上的卵。",
      "芦苇丛里盘着两条水蛇了。它们共享这片安静的角落，一条巡视浅水，一条守在芦苇深处。猎物充足的时候，它们会在温暖的季节里交缠，在苇根上留下卵。",
      "两条水蛇在这片芦苇丛里安了家。它们有时候盘在同一丛苇根下，有时候分开巡视池塘的两端。温暖的日子里，芦苇深处的枯茎根部也许会多出几枚微微发亮的软壳卵。",
    ],
    ["流浪乌龟"]: [
      [
        "你让它们留了下来。两只乌龟开始在浅水和岸边一起出现，慢慢爬过水底，一起晒太阳。春夏温暖的时候，岸边的沙地上或许会出现一个小小的坑。",
        [],
        $SUNLIGHT_WEATHERS,
      ],
      [
        "两只乌龟一起留下了。晴天的时候，石头上趴着两颗壳，一大一小，都伸着脖子晒太阳。温暖季节里，如果它们爬上沙岸，可能会在那里留下一个刨过的坑。",
        [],
        $SUNLIGHT_WEATHERS,
      ],
      [
        "池塘里有了两只乌龟。它们在水底一前一后地爬，啃同一片水藻，晒同一块石头。春末夏初，岸边沙地上多了一些拖过的痕迹和浅浅的坑——乌龟在这里埋下了以后的事。",
        [],
        $SUNLIGHT_WEATHERS,
      ],
      "两只乌龟一起留了下来。它们一前一后爬过浅水，在同一块石头旁停住。春夏温暖的时候，岸边的沙地上或许会出现一个小小的坑。",
    ],
    ["螃蟹"]: [
      "你留下了这只新螃蟹。两只螃蟹分据石缝两头，偶尔在水底相遇，碰一碰钳子又各自走开。池底的石缝间，以后或许能看到更小的钳子探出来。",
      "两只螃蟹在水底各占了一块地盘。一只守东边的石堆，一只守西边的石缝，偶尔在中间相遇，碰碰钳子又各走各的。到了繁殖季，石缝深处也许会出现一团抱在腹部的卵。",
      "石缝里多了一位住客。两只螃蟹偶尔在水底相遇，交换石缝的位置，或者一起翻同一块石头。池底的碎泥堆越来越密。等到水暖，石缝深处可能会多出一群透明的小蟹。",
    ],
    ["野鸭"]: [
      "你没有驱赶。它们成对了。从此池塘多了一对形影不离的住客。春夏之际，芦苇丛边可能会多出一窝毛茸茸的小鸭。",
      "它们认定了这片池塘。两只野鸭开始一起巡视水面，一起在芦苇丛边翻找食物。春天来时，公鸭的颈斑会亮起来，母鸭会在最密的苇丛里伏下身子。",
      "池塘多了一对住客。它们白天并排游水，夜里挨着睡在芦苇丛边。食物充裕的春夏，母鸭会在巢上伏很久，公鸭在附近慢慢游着——巢里有了它们延续下去的东西。",
    ],
    ["翠鸟"]: [
      "你默许了它的停留。两只翠鸟渐渐靠近，开始在枯枝上交喙。来年春天，如果水里的鲫鱼够多，枯枝的弯处可能会多出一个巢。",
      "新来的翠鸟住下了。两只鸟在枯枝上越靠越近，有时候一只捕了鱼回来，会分给另一只。等春天水暖、鲫鱼成群的时候，枯枝上也许会多几枚白色的蛋。",
      "你没有干预。两只翠鸟开始在池塘上空一起盘旋，一前一后，一高一低。枯枝的弯处已经积了几根细枝——它们在试筑巢。只要水里的鲫鱼不空，春天会有新生命从那里探头。",
    ],
    ["苍鹭"]: [
      "你接纳了这位新来客。两只苍鹭开始分工——一只衔枝搭巢，一只在浅水巡视。它们在高草丛深处安了家。只要猎物充足，巢里就会有新的动静。",
      "两只苍鹭留了下来。它们在浅水区并肩巡视，一只守一头，把池塘的浅水区巡了个遍。高草丛里堆起了更大的巢。鲫鱼和泥鳅够吃的时候，巢上会多出灰绒绒的身影。",
      "苍鹭成双了。它们在池塘边选了最密的一丛高草，轮流衔枝补巢。白天一只在浅水捕食，另一只守在巢边。猎物丰沛的年份，巢里会站起来小小的、笨拙的灰影。",
    ],
  };
  $TRIO_CHOICE_DESC = {
    ["翠鸟定居"]: [
      "枯枝上又落下一道蓝影。原来的两只同时偏头，新来的停在最低的那根岔枝上。三只翠鸟，谁也没有先动。",
      "新蓝影的羽色比那两只深。它盯着水面，但那两只盯的是它。枯枝上三截蓝，中间隔着好几道空枝。",
      "风从旧方向来。两只翠鸟的羽整齐地顺过去，新来的那一只逆风站着，羽尖翘起的形状不一样。",
    ],
    ["苍鹭定居"]: [
      "浅水处多了第三双腿。原来的两只从苇丛深处探出头，新来的站在水边，腿没放进水里。三只苍鹭，各自定住。",
      "新来的苍鹭选了离苇丛最远的那片浅滩。风把它的冠羽吹起来，另外两只在暗处看着。水面三道细长的倒影，各朝各的方向。",
      "苇丛边多了一道灰影。两只老住户把颈子收得更深了，新来的那只把喙慢慢低下水。距离刚好能看清，刚好够不着。",
    ],
    ["蛇"]: [
      "芦苇根丛里多了一截陌生的鳞光。两条水蛇从石缝探出信子，新来的盘在另一侧的根上。三颗头在水面划出三组细纹，方向都朝着彼此。",
      "新来的水蛇从池塘另一侧滑入，绕过旧日的那丛芦苇。石缝里两只蛇信颤动的频率变了。水面三道细痕，慢慢拉近。",
      "水底的石缝满员了。新来的缠上一根单独的水草，另外两条在暗处盘紧了些。信子探出的间隔变长了。",
    ],
    ["流浪乌龟"]: [
      "晒太阳的石头上来了第三只龟。原来的两只趴在石头两端，新来的把前脚搭上石沿，试了两次没上去。壳上的花纹不一样。",
      "两只老住户占满了石头。新来的流浪乌龟在岸边泥地上趴下，伸长脖子看了看石头上的两只，然后把头慢慢缩回去一半。",
      "石头上壳挨壳，中间只够放一只脚。新来的绕到石头背面，找了一块碎光斑趴下来。三只龟，两处晒。",
    ],
    ["野鸭"]: [
      "水面浮起第三圈涟漪。两只老野鸭靠在一起，新来的在几尺外停下。三只鸭子漂着，谁也不先靠近。",
      "新来的野鸭落水时溅起的水花大了些。原来的两只把喙从翅膀下抽出来，看了一会儿。新来的把尾羽翘起来抖了抖。",
      "两只老住户在池塘东角浮着。新来的从西侧滑入，划出的水痕到中间就停了。池塘被分成了两片安静。",
    ],
    ["螃蟹"]: [
      "岸边多了一个新洞口。两只老螃蟹横着走过沙地，在新洞口停了一下，螯微微举起。洞里有东西在动。",
      "新来的螃蟹从水里横着上岸，走几步就停一下。原来的两只在各自的洞口侧身站着，新来的在中间那片空沙地上举起了螯。",
      "沙地上多了第三行步足孔。两行旧的密密麻麻挨在一起，新的那行绕开了。三只螃蟹，各有各的洞口，螯都朝着中间。",
    ],
  };
  $TRIO_SETTLE_TEXT = {
    ["翠鸟"]: [
      "枯枝上三截蓝影，高低错开。最上面的那只梳理羽毛，中间的盯着水面，新来的在最下面一根枝上，爪尖攥得很稳了。",
      "三只翠鸟各守一片水域。扎水的声音此起彼落，谁的空手都不影响谁。枯枝承着三份重量，沉下去一些。",
      "风从旧方向来。两只翠鸟的羽顺过去，新来的那一只终于也转了身。三只蓝影，羽尖朝同一个方向轻轻晃动。",
    ],
    ["苍鹭"]: [
      "苇丛边三双细腿，没在水里深浅不一。一只盯着左边的水，一只盯着右边，新来的那只守着中间。浅滩被分得很匀。",
      "三只苍鹭单腿立在浅水处。风大的时候，新来的不再收腿了。三只同时把喙低下水，又同时抬起来。",
      "苇丛深处窝着两只，浅滩边站着一只。距离还在，但颈子弯的方向开始重合了。水面三道倒影，偶尔叠在一起。",
    ],
    ["水蛇"]: [
      "芦苇根丛分成了三片。两条老水蛇在石缝进出，新来的盘在第三丛根上。水面三道信子的波纹，起伏的节奏慢慢趋近。",
      "三截鳞光滑过水底，各占一片阴影。石缝、老根、新根，信子伸出来探一探，又缩回去。水下有什么被重新划分过了。",
      "水底的石缝和两根芦苇根，各缠着一截身子。三颗头从不同方向探出水面，吐信的间隙一样长了。",
    ],
    ["流浪乌龟"]: [
      "石头上趴了三只壳。晒太阳的方向终于一致了，三颗头伸向同一片天光。壳与壳之间的缝隙，刚好放得下几缕风。",
      "三只龟各找各的晒背处。石头上的两只，岸边泥地上一只。光斑把它们连成一条斜线，谁也没完全缩进壳里。",
      "老石头上的印子深了两道，岸边多了一道浅的。三只壳在不同的高度接住阳光，闭着眼睛的时间一样长了。",
    ],
    ["野鸭"]: [
      "水面三团涟漪靠得不远不近。两只老住户理着彼此的羽，新来的在旁边把自己埋进翅膀。埋的方向，和那两只是一样的。",
      "三只野鸭在水面漂着，偶尔调整位置。新来的不再停在几尺外了，浮水的间距刚好够一只翅膀展开。",
      "池塘安静下来的时候，三只鸭子同时把喙埋进翅膀。风把它们推近了些，又推开。涟漪混在一起，分不清是谁划的。",
    ],
    ["螃蟹"]: [
      "岸边多了一排穴，三个洞口朝向同一片水。潮气重的时候，三对螯同时从洞口探出来。",
      "沙地上的步足孔开始交叠了。三只螃蟹横着走过同一片沙地，新来的不再绕行。螯偶尔碰在一起，又各自收回。",
      "三只螃蟹各有各的洞口，但涨水时都退到同一道潮线上。横行的速度慢了，步足孔越来越密，开始分不出是谁踩的。",
    ],
  };
  // engine.py:4243
  function $_settler_arrival_mode($state: any, $name: any): any {
    let $count: any;
    $count = $_settler_count($state, $name);
    if (truth(eq($count, 1))) {
      return "pair";
    }
    if (
      truth(
        and(
          () => eq($count, 2),
          () => $_can_invite_settler($state, $name),
        ),
      )
    ) {
      return "trio";
    }
    return null;
  }
  // engine.py:4253
  function $_pair_desc(
    $state: any,
    $key: any,
    $name: any,
    $fallback: any = null,
  ): any {
    let $mode: any;
    $mode = $_settler_arrival_mode($state, $name);
    if (truth(eq($mode, "pair"))) {
      return $_pick_t($state, at($PAIR_CHOICE_DESC, $key));
    }
    if (truth(eq($mode, "trio"))) {
      return $_pick_t($state, at($TRIO_CHOICE_DESC, $key));
    }
    return $fallback;
  }
  // engine.py:4262
  function $_settler_settle_text(
    $state: any,
    $arrival_mode: any,
    $name: any,
  ): any {
    if (truth(eq($arrival_mode, "pair"))) {
      return $_pick_t($state, at($PAIR_SETTLE_TEXT, $name));
    }
    if (truth(eq($arrival_mode, "trio"))) {
      return $_pick_t($state, at($TRIO_SETTLE_TEXT, $name));
    }
    return null;
  }
  // engine.py:4270
  function $_is_present($state: any, $name: any): any {
    if (truth(method(at($state, "populations"), "get", $name, 0) >= 0.5)) {
      return true;
    }
    return method(method($state, "get", "hibernate", {}), "get", $name, 0) >= 1;
  }
  // engine.py:4282
  function $_apply_special_effects($state: any, $events: any, $r: any): any {
    let $dec: any;
    let $env: any;
    let $extra: any;
    let $grass: any;
    let $grazed: any;
    let $hy: any;
    let $m: any;
    let $n: any;
    let $name: any;
    let $pop: any;
    let $scale: any;
    let $tpd: any;
    let $w: any;
    $pop = at($state, "populations");
    $env = at($state, "env");
    for ($name of iter($FISH)) {
      $n = method($pop, "get", $name, 0);
      if (truth($n >= 1)) {
        $env["nutrients"] = plus(
          at($env, "nutrients"),
          times($n, method(at($SPECIES, $name), "get", "excretion_rate", 0.01)),
        );
      }
    }
    for ($name of iter($SPECIES)) {
      $tpd = method(at($SPECIES, $name), "get", "turbidity_per_day");
      if (
        truth(
          and(
            () => $tpd,
            () => method($pop, "get", $name, 0) >= 1,
          ),
        )
      ) {
        $env["turbidity"] = $_clamp(
          plus(at($env, "turbidity"), $tpd),
          0.0,
          1.0,
        );
      }
    }
    $m = method($pop, "get", "河蚌", 0);
    if (truth($m >= 1)) {
      $scale = $min(1.0, $m / 10.0);
      $env["turbidity"] = $max(
        0.0,
        at($env, "turbidity") - times(0.02, $scale),
      );
      $pop["水蚤"] = $max(
        0.0,
        method($pop, "get", "水蚤", 0) -
          times(plus(1.0, method($r, "random")), $scale),
      );
      $env["detritus"] = plus(at($env, "detritus"), times(0.5, $scale));
      $env["nutrients"] = $max(0.0, at($env, "nutrients") - times(0.3, $scale));
      $extra = 0.0;
      if (truth(at($env, "turbidity") > 0.5)) {
        $extra = plus(
          $extra,
          times($m, at(at($SPECIES, "河蚌"), "death_rate")),
        );
      }
      if (truth(at($env, "dissolved_oxygen") < 3.0)) {
        $extra = plus(
          $extra,
          times($m, at(at($SPECIES, "河蚌"), "death_rate")),
        );
      }
      if (truth($extra)) {
        $pop["河蚌"] = $max(0.0, $m - $extra);
      }
    }
    $w = method($pop, "get", "水蚯蚓", 0);
    if (truth($w >= 1)) {
      $dec = $min(at($env, "detritus"), times(1.0, $min(1.0, $w / 100.0)));
      $env["detritus"] = at($env, "detritus") - $dec;
      $env["nutrients"] = plus(at($env, "nutrients"), times($dec, 0.5));
    }
    $hy = method(at($state, "flags"), "get", "water_hyacinth");
    $grass = method($pop, "get", "草鱼", 0);
    if (
      truth(
        and(
          () => instance($hy, "dict"),
          () => $grass >= 1,
          () => at($state, "turn") >= plus(method($hy, "get", "day", 0), 3),
        ),
      )
    ) {
      $grazed = $min(
        method($hy, "get", "cover", 0.0),
        times(0.004, $min($grass, 8.0)),
      );
      if (truth($grazed > 0)) {
        $hy["cover"] = $max(0.0, method($hy, "get", "cover", 0.0) - $grazed);
        $pop["草鱼"] = $min(
          at(at($SPECIES, "草鱼"), "max_capacity"),
          plus(at($pop, "草鱼"), times($grazed, 6.0)),
        );
      }
    }
  }
  // engine.py:4327
  function $_update_streaks($state: any): any {
    let $env: any;
    let $f: any;
    let $pop: any;
    $f = at($state, "flags");
    $pop = at($state, "populations");
    $env = at($state, "env");
    if (
      truth(
        and(
          () => at($env, "turbidity") < 0.2,
          () => at($env, "dissolved_oxygen") > 4.0,
        ),
      )
    ) {
      $f["clear_streak"] = plus(method($f, "get", "clear_streak", 0), 1);
    } else {
      $f["clear_streak"] = 0;
    }
    if (truth(at($env, "turbidity") < 0.15)) {
      $f["clear_ever"] = true;
    }
    if (
      truth(
        and(
          () => method($pop, "get", "浮萍", 0) > 0,
          () => method($pop, "get", "水藻", 0) > 0,
        ),
      )
    ) {
      $f["lily_streak"] = plus(method($f, "get", "lily_streak", 0), 1);
    } else {
      $f["lily_streak"] = 0;
    }
    if (
      truth(
        and(
          () => method($pop, "get", "睡莲", 0) > 0,
          () => method($pop, "get", "水藻", 0) > 0,
        ),
      )
    ) {
      $f["garden_streak"] = plus(method($f, "get", "garden_streak", 0), 1);
    } else {
      $f["garden_streak"] = 0;
    }
  }
  // engine.py:4348
  function $_process_lifecycle($state: any, $events: any, $r: any): any {
    let $actual: any;
    let $age: any;
    let $c: any;
    let $cohorts: any;
    let $count: any;
    let $into: any;
    let $lc: any;
    let $matured: any;
    let $matured_total: any;
    let $name: any;
    let $new_cohorts: any;
    let $pop: any;
    let $scale: any;
    let $season: any;
    let $sp: any;
    let $tracked: any;
    $pop = at($state, "populations");
    $season = at($state, "season");
    for ([$name, $cohorts] of iter(method(at($state, "cohorts"), "items"))) {
      $sp = at($SPECIES, $name);
      $lc = at($sp, "lifecycle");
      $tracked = $sum(
        (function* (): Generator<any> {
          for (const $c of iter($cohorts)) yield at($c, 0);
        })(),
      );
      $actual = at($pop, $name);
      if (truth($actual > plus($tracked, 0.5))) {
        method($cohorts, "append", [$actual - $tracked, 0]);
      } else {
        if (truth($actual < $tracked - 0.5)) {
          if (truth($tracked > 0)) {
            $scale = $max(0.0, $actual / $tracked);
            for ($c of iter($cohorts)) {
              $c[0] = times(at($c, 0), $scale);
            }
          }
        }
      }
      $matured_total = 0.0;
      $new_cohorts = [];
      for ([$count, $age] of iter($cohorts)) {
        $age = plus($age, 1);
        if (truth($age >= at($lc, "stage_days"))) {
          if (
            truth(
              and(
                () => method($lc, "get", "season_only"),
                () => !eq($season, at($lc, "season_only")),
              ),
            )
          ) {
            method($new_cohorts, "append", [$count, $age]);
            continue;
          }
          $into = at($lc, "into");
          $matured = times($count, at($lc, "ratio"));
          if (truth(inside($into, $pop))) {
            $pop[$into] = plus(at($pop, $into), $matured);
          }
          $matured_total = plus($matured_total, $matured);
        } else {
          method($new_cohorts, "append", [$count, $age]);
        }
      }
      at($state, "cohorts")[$name] = $new_cohorts;
      if (truth($matured_total >= 1)) {
        $pop[$name] = $max(
          0.0,
          at($pop, $name) - $matured_total / $max(at($lc, "ratio"), 0.01),
        );
        method(
          $events,
          "append",
          mod("lifecycle:%d 只%s悄然变了形态，化作%s", [
            $int($matured_total),
            $name,
            at($lc, "into"),
          ]),
        );
      }
    }
  }
  // engine.py:4390
  function $_process_spawning($state: any, $events: any, $season: any): any {
    let $asp: any;
    let $eggs: any;
    let $fr: any;
    let $into: any;
    let $larvae: any;
    let $pop: any;
    let $turn: any;
    $pop = at($state, "populations");
    $turn = at($state, "turn");
    $fr = method(at($SPECIES, "青蛙"), "get", "spawns");
    if (
      truth(
        and(
          () => $fr,
          () => eq($season, at($fr, "season")),
          () => eq(mod($turn, $SEASON_LEN), 1),
          () => at($pop, "青蛙") >= 0.5,
        ),
      )
    ) {
      $eggs = times(at($pop, "青蛙"), at($fr, "ratio"));
      $pop[at($fr, "into")] = plus(at($pop, at($fr, "into")), $eggs);
      method(
        $events,
        "append",
        mod(
          "spawn:春水微暖，青蛙产下卵块。数日后，%d 只蝌蚪挤在浅水里。",
          $int($eggs),
        ),
      );
    } else {
      if (
        truth(
          and(
            () => $fr,
            () => eq($season, at($fr, "season")),
            () => at($pop, "青蛙") >= 0.5,
            () => at($pop, at($fr, "into")) < 1,
          ),
        )
      ) {
        $eggs = times(at($pop, "青蛙"), 5);
        $pop[at($fr, "into")] = plus(at($pop, at($fr, "into")), $eggs);
        method(
          $events,
          "append",
          mod(
            "spawn:春日的光下，青蛙寻得水域产卵，%d 只蝌蚪孵了出来。",
            $int($eggs),
          ),
        );
      }
    }
    if (
      truth(
        and(
          () => $fr,
          () => method($pop, "get", at($fr, "into"), 0) >= 1,
        ),
      )
    ) {
      $into = at($fr, "into");
      if (truth(!inside($into, at($state, "unlocked_species")))) {
        method(at($state, "unlocked_species"), "append", $into);
      }
      if (truth(!inside($into, at($state, "seen")))) {
        method(at($state, "seen"), "append", $into);
      }
    }
    $asp = method(at($SPECIES, "蜻蜓成虫"), "get", "autumn_spawn");
    if (
      truth(
        and(
          () => $asp,
          () => eq($season, at($asp, "season")),
          () => eq(mod($turn, $SEASON_LEN), 1),
          () => at($pop, "蜻蜓成虫") >= 1,
        ),
      )
    ) {
      $larvae = times(at($pop, "蜻蜓成虫"), at($asp, "ratio"));
      $pop[at($asp, "into")] = plus(at($pop, at($asp, "into")), $larvae);
      method(
        $events,
        "append",
        mod(
          "spawn:蜻蜓点过水面，卵沉入水底。不久，%d 只幼虫潜伏在淤泥里。",
          $int($larvae),
        ),
      );
    }
  }
  // engine.py:4424
  function $_chronicle($state: any, $text: any, $key: any = true): any {
    let $line: any;
    $line = mod("%s 第%d天：%s", [
      at($state, "season"),
      at($state, "turn"),
      $text,
    ]);
    method(at($state, "chronicle"), "append", $line);
    if (truth($key)) {
      method(
        method($state, "setdefault", "key_chronicle", []),
        "append",
        $line,
      );
    }
  }
  // engine.py:4437
  function $_folio_bump(
    $state: any,
    $book: any,
    $key: any,
    $note: any = null,
  ): any {
    let $d: any;
    $d = method(at(at($state, "folio"), $book), "setdefault", $key, {
      ["count"]: 0,
      ["notes"]: [],
    });
    $d["count"] = plus(at($d, "count"), 1);
    if (
      truth(
        and(
          () => $note,
          () => !inside($note, at($d, "notes")),
        ),
      )
    ) {
      method(at($d, "notes"), "append", $note);
    }
    return at($d, "count");
  }
  // engine.py:4446
  function $_folio_note(
    $state: any,
    $book: any,
    $key: any,
    $note: any = null,
  ): any {
    let $d: any;
    $d = method(at(at($state, "folio"), $book), "setdefault", $key, {
      ["count"]: 0,
      ["notes"]: [],
    });
    if (
      truth(
        and(
          () => $note,
          () => !inside($note, at($d, "notes")),
        ),
      )
    ) {
      method(at($d, "notes"), "append", $note);
    }
    return at($d, "count");
  }
  // engine.py:4454
  function $_update_max_seen($state: any): any {
    let $det: any;
    let $ms: any;
    let $name: any;
    let $pop: any;
    let $v: any;
    $ms = at($state, "max_seen");
    $pop = at($state, "populations");
    for ($name of iter($SPECIES)) {
      $v = method($pop, "get", $name, 0);
      if (truth($v > method($ms, "get", $name, 0))) {
        $ms[$name] = $v;
      }
    }
    $det = at(at($state, "env"), "detritus");
    if (truth($det > method($ms, "get", "有机碎屑", 0))) {
      $ms["有机碎屑"] = $det;
    }
  }
  // engine.py:4467
  function $_check_discovery($state: any, $events: any): any {
    let $cond: any;
    let $name: any;
    let $narrative: any;
    let $ok: any;
    let $sp: any;
    if (
      truth(
        at($state, "turn") - method($state, "get", "last_unlock_turn", -999) <
          5,
      )
    ) {
      return null;
    }
    for ([$name, $cond, $narrative] of iter($DISCOVERY_RULES)) {
      if (truth(inside($name, at($state, "unlocked_species")))) {
        continue;
      }
      try {
        $ok = $cond($state);
      } catch {
        $ok = false;
      }
      if (truth($ok)) {
        method(at($state, "unlocked_species"), "append", $name);
        $state["last_unlock_turn"] = at($state, "turn");
        method(
          $events,
          "append",
          mod("discover:%s——造物名册更新：【%s】", [$narrative, $name]),
        );
        $_chronicle($state, mod("%s——造物名册更新：%s", [$narrative, $name]));
        $sp = method(
          at(at($state, "folio"), "species"),
          "setdefault",
          $name,
          {},
        );
        method($sp, "setdefault", "first_day", at($state, "turn"));
        method($sp, "setdefault", "first_season", at($state, "season"));
        method($sp, "setdefault", "extinct_count", 0);
        method(
          $sp,
          "setdefault",
          "alive",
          method(at($state, "populations"), "get", $name, 0) >= 1,
        );
        return null;
      }
    }
  }
  // engine.py:4495
  function $_folio_update_species($state: any): any {
    let $alive: any;
    let $cod: any;
    let $e: any;
    let $hint: any;
    let $memory: any;
    let $name: any;
    let $pop: any;
    let $seasonal: any;
    $cod = at(at($state, "folio"), "species");
    $pop = at($state, "populations");
    for ($name of iter(at($state, "unlocked_species"))) {
      $e = method($cod, "get", $name);
      if (truth($e == null)) {
        $e = $cod[$name] = {
          ["first_day"]: at($state, "turn"),
          ["first_season"]: at($state, "season"),
          ["extinct_count"]: 0,
          ["alive"]: method($pop, "get", $name, 0) >= 1,
        };
      }
      $alive = $_is_present($state, $name);
      if (
        truth(
          and(
            () => method($e, "get", "alive"),
            () => !truth($alive),
          ),
        )
      ) {
        $e["extinct_count"] = plus(method($e, "get", "extinct_count", 0), 1);
        $seasonal = $_is_seasonal_zero($state, $name);
        if (truth(!truth($seasonal))) {
          method($state, "setdefault", "extinct_turn", {})[$name] = at(
            $state,
            "turn",
          );
        }
        $memory = method($EXTINCT_MEMORY, "get", $name);
        $hint = truth($seasonal)
          ? ""
          : " 它已经从池塘里消失了。如果条件合适，你可以用 summon 重新引入。";
        if (truth($memory)) {
          $_chronicle(
            $state,
            mod("%s 的身影再也看不到了。%s%s", [$name, $memory, $hint]),
          );
        } else {
          $_chronicle(
            $state,
            mod("%s 的身影再也看不到了。%s", [$name, method($hint, "lstrip")]),
          );
        }
      }
      $e["alive"] = $alive;
    }
  }
  // engine.py:4522
  function $_natural_recovery($state: any, $events: any, $r: any): any {
    let $foods: any;
    let $name: any;
    let $pop: any;
    let $sp: any;
    let $text: any;
    let $unlocked: any;
    $pop = at($state, "populations");
    $unlocked = method($state, "get", "unlocked_species", []);
    for ($name of iter($RESIDENT_SPECIES)) {
      if (
        truth(
          or(
            () => !inside($name, $unlocked),
            () => method($pop, "get", $name, 0) >= 1,
          ),
        )
      ) {
        continue;
      }
      if (truth($_is_seasonal_zero($state, $name))) {
        continue;
      }
      $sp = at($SPECIES, $name);
      if (truth(!eq(method($sp, "get", "trophic"), "producer"))) {
        $foods = method($sp, "get", "food_sources", []);
        if (
          truth(
            and(
              () => !inside("飞虫", $foods),
              () =>
                !truth(
                  $any(
                    (function* (): Generator<any> {
                      for (const $f of iter($foods))
                        yield method($pop, "get", $f, 0) > 0;
                    })(),
                  ),
                ),
            ),
          )
        ) {
          continue;
        }
      }
      if (truth(method($r, "random") < 0.01)) {
        $pop[$name] = plus(
          method($pop, "get", $name, 0),
          method($r, "randint", 2, 5),
        );
        $text = method(
          $RECOVERY_TEXT,
          "get",
          $name,
          mod("%s 又重新出现在池塘里了。", $name),
        );
        method($events, "append", plus("recovery:", $text));
        $_chronicle($state, mod("%s 自然恢复", $name));
      }
    }
  }
  // engine.py:4548
  function $_new_settler_dict(
    $name: any,
    $juvenile: any = false,
    $state: any = null,
    $origin: any = "arrived",
    $settler_id: any = null,
    $parent_ids: any = null,
  ): any {
    let $parents: any;
    let $season: any;
    let $t: any;
    let $turn: any;
    $t = at($SETTLER_TYPES, $name);
    $turn = truth($state) ? at($state, "turn") : 0;
    $season = truth($state) ? at($state, "season") : null;
    $parents = $list(
      fromkeys(
        or(
          () => $parent_ids,
          () => [],
        ),
      ),
    );
    return {
      ["name"]: $name,
      ["nickname"]: null,
      ["age"]: 0,
      ["health"]: 1.0,
      ["high_health_days"]: 0,
      ["max_age"]: at($t, "max_age"),
      ["daily_food"]: $dict(method($t, "get", "daily_food", {})),
      ["since_hunt"]: 0,
      ["juvenile"]: $juvenile,
      ["juvenile_left"]: truth($juvenile)
        ? method($t, "get", "juvenile_days", 0)
        : 0,
      ["warn_level"]: 0,
      ["arrive_day"]: $turn,
      ["arrive_season"]: $season,
      ["origin"]: $origin,
      ["hibernations"]: [],
      ["return_records"]: [],
      ["descendant_of"]: null,
      ["settler_id"]: or(
        () => $settler_id,
        () => (truth($state) ? $_allocate_settler_id($state) : null),
      ),
      ["parent_ids"]: $parents,
      ["legacy_kinship_unknown"]: and(
        () => eq($origin, "born"),
        () => !truth($parents),
      ),
    };
  }
  // engine.py:4575
  function $_settler_archive_rec($state: any, $name: any): any {
    let $rec: any;
    $rec = method(at(at($state, "folio"), "settlers"), "setdefault", $name, {
      ["times"]: 0,
      ["max_days"]: 0,
    });
    method($rec, "setdefault", "residents", []);
    return $rec;
  }
  // engine.py:4581
  function $_archive_settler_life($state: any, $s: any, $reason: any): any {
    let $hibs: any;
    let $leave_age: any;
    let $life: any;
    let $rec: any;
    $_ensure_settler_id($state, $s);
    $rec = $_settler_archive_rec($state, at($s, "name"));
    $leave_age = method($s, "get", "age", 0);
    $life = {
      ["name"]: at($s, "name"),
      ["species"]: at($s, "name"),
      ["nickname"]: method($s, "get", "nickname"),
      ["origin"]: method($s, "get", "origin", "arrived"),
      ["arrive_day"]: method(
        $s,
        "get",
        "arrive_day",
        $max(0, at($state, "turn") - method($s, "get", "age", 0)),
      ),
      ["leave_day"]: at($state, "turn"),
      ["age"]: $leave_age,
      ["leave_age"]: $leave_age,
      ["high_health_days"]: method($s, "get", "high_health_days", 0),
      ["reason"]: $_settler_reason_code($reason),
      ["return_eligible"]: eq($_settler_reason_code($reason), "food"),
      ["return_records"]: $list(method($s, "get", "return_records", [])),
      ["descendant_of"]: method($s, "get", "descendant_of"),
      ["return_from"]: method($s, "get", "return_from"),
      ["settler_id"]: method($s, "get", "settler_id"),
      ["parent_ids"]: $list(method($s, "get", "parent_ids", [])),
      ["legacy_kinship_unknown"]: $bool(
        method($s, "get", "legacy_kinship_unknown"),
      ),
    };
    $hibs = or(
      () => method($s, "get", "hibernations"),
      () => [],
    );
    if (truth($hibs)) {
      $life["hibernations"] = slice($hibs, -2, null, null);
    }
    method(at($rec, "residents"), "append", $life);
    if (truth($len(at($rec, "residents")) > $SETTLER_RESIDENT_LIMIT)) {
      at($rec, "residents").splice(
        0,
        $len(at($rec, "residents")) - $SETTLER_RESIDENT_LIMIT,
      );
    }
  }
  $SETTLER_SPECIES = new Set<any>([
    "水蛇",
    "流浪乌龟",
    "螃蟹",
    "野鸭",
    "翠鸟",
    "苍鹭",
  ]);
  $SETTLER_RETURN_BOOST_UNTIL = "2026-07-10";
  // engine.py:4620
  function $_return_boost_active(): any {
    return date <= $SETTLER_RETURN_BOOST_UNTIL;
  }
  // engine.py:4629
  function $_return_probability($days_away: any): any {
    let $p: any;
    if (truth($_return_boost_active())) {
      return 1.0;
    }
    $p =
      $SETTLER_RETURN_BASE_PROB -
      $float($days_away) / $SETTLER_RETURN_DECAY_DAYS;
    return $_clamp($p, $SETTLER_RETURN_MIN_PROB, $SETTLER_RETURN_MAX_PROB);
  }
  // engine.py:4636
  function $_eligible_return_lives($state: any, $name: any): any {
    let $days_away: any;
    let $extended_max_age: any;
    let $idx: any;
    let $leave_age: any;
    let $leave_day: any;
    let $life: any;
    let $life_return_records: any;
    let $max_age: any;
    let $nickname: any;
    let $out: any;
    let $present_nicknames: any;
    let $present_return_records: any;
    let $rec: any;
    let $record: any;
    let $returned_sources: any;
    let $settler: any;
    let $source: any;
    let $source_key: any;
    $rec = $_settler_archive_rec($state, $name);
    $max_age = at(at($SETTLER_TYPES, $name), "max_age");
    $returned_sources = $set();
    $present_nicknames = $set();
    $present_return_records = $set();
    for ($settler of iter(method($state, "get", "settlers", []))) {
      if (truth(!eq(method($settler, "get", "name"), $name))) {
        continue;
      }
      $source = or(
        () => method($settler, "get", "return_from"),
        () => ({}),
      );
      $source_key = [
        method($source, "get", "arrive_day"),
        method($source, "get", "leave_day"),
      ];
      if (truth(at($source_key, 1) != null)) {
        method($returned_sources, "add", $source_key);
      }
      if (truth(method($settler, "get", "nickname"))) {
        method($present_nicknames, "add", at($settler, "nickname"));
      }
      for ($record of iter(
        or(
          () => method($settler, "get", "return_records"),
          () => [],
        ),
      )) {
        if (truth(instance($record, "dict"))) {
          method($present_return_records, "add", [
            method($record, "get", "day"),
            method($record, "get", "from_leave_day"),
          ]);
        }
      }
    }
    $out = [];
    for ([$idx, $life] of iter(
      $enumerate(method($rec, "get", "residents", [])),
    )) {
      if (truth(!truth(method($life, "get", "return_eligible")))) {
        continue;
      }
      if (truth(!eq(method($life, "get", "reason"), "food"))) {
        continue;
      }
      $source_key = [
        method($life, "get", "arrive_day"),
        method($life, "get", "leave_day"),
      ];
      $nickname = method($life, "get", "nickname");
      $life_return_records = new Set<any>(
        (function* (): Generator<any> {
          for (const $record of iter(
            or(
              () => method($life, "get", "return_records"),
              () => [],
            ),
          ))
            if (truth(instance($record, "dict")))
              yield [
                method($record, "get", "day"),
                method($record, "get", "from_leave_day"),
              ];
        })(),
      );
      if (
        truth(
          or(
            () => inside($source_key, $returned_sources),
            () =>
              and(
                () => $nickname,
                () => inside($nickname, $present_nicknames),
              ),
            () =>
              method(
                $life_return_records,
                "intersection",
                $present_return_records,
              ),
          ),
        )
      ) {
        $life["return_eligible"] = false;
        continue;
      }
      $leave_day = method($life, "get", "leave_day");
      $leave_age = method(
        $life,
        "get",
        "leave_age",
        method($life, "get", "age"),
      );
      if (
        truth(
          or(
            () => $leave_day == null,
            () => $leave_age == null,
          ),
        )
      ) {
        continue;
      }
      $days_away = $max(0, at($state, "turn") - $leave_day);
      $extended_max_age = plus(
        $max_age,
        $min(
          floorDiv(method($life, "get", "high_health_days", 0), 5),
          floorDiv($max_age, 5),
        ),
      );
      if (truth(plus($leave_age, $days_away) < $extended_max_age)) {
        method($out, "append", [$idx, $life, $days_away]);
      }
    }
    method($out, "sort", {
      key: ($x: any) => [
        at($x, 2),
        -or(
          () => method(at($x, 1), "get", "leave_day"),
          () => 0,
        ),
      ],
    });
    return $out;
  }
  // engine.py:4690
  function $_pick_return_text($r: any, $name: any, $nickname: any): any {
    let $choices: any;
    let $pool: any;
    $pool = method($SETTLER_RETURN_TEXT, "get", $name, []);
    if (truth(!truth($pool))) {
      return mod(
        "%s 回到了池塘。",
        or(
          () => $nickname,
          () => $name,
        ),
      );
    }
    if (truth($nickname)) {
      $choices = or(
        () =>
          Array.from(
            (function* (): Generator<any> {
              for (const $t of iter($pool))
                if (truth(inside("{nickname}", $t))) yield $t;
            })(),
          ),
        () => $pool,
      );
      return method($_pick($r, $choices), "format", { nickname: $nickname });
    }
    return at($pool, -1);
  }
  // engine.py:4700
  function $_pick_return_note($r: any, $nickname: any, $day: any): any {
    if (truth($nickname)) {
      return method($_pick($r, $SETTLER_RETURN_NOTES_NAMED), "format", {
        day: $day,
        nickname: $nickname,
      });
    }
    return method($SETTLER_RETURN_NOTE_UNNAMED, "format", { day: $day });
  }
  // engine.py:4706
  function $_returning_settler($state: any, $name: any, $r: any): any {
    let $_idx: any;
    let $days_away: any;
    let $leave_age: any;
    let $life: any;
    let $record: any;
    let $s: any;
    let $settler_id: any;
    for ([$_idx, $life, $days_away] of iter(
      $_eligible_return_lives($state, $name),
    )) {
      if (
        truth(!truth(method($r, "chance", $_return_probability($days_away))))
      ) {
        continue;
      }
      $settler_id = $_ensure_settler_id($state, $life);
      $s = $_new_settler_dict(
        $name,
        false,
        $state,
        "returned",
        $settler_id,
        method($life, "get", "parent_ids", []),
      );
      $s["legacy_kinship_unknown"] = $bool(
        method($life, "get", "legacy_kinship_unknown"),
      );
      $s["nickname"] = method($life, "get", "nickname");
      $s["descendant_of"] = method($life, "get", "descendant_of");
      $leave_age = or(
        () => method($life, "get", "leave_age", method($life, "get", "age", 0)),
        () => 0,
      );
      $s["age"] = plus($leave_age, $days_away);
      $s["high_health_days"] = method($life, "get", "high_health_days", 0);
      $s["return_from"] = {
        ["arrive_day"]: method($life, "get", "arrive_day"),
        ["leave_day"]: method($life, "get", "leave_day"),
        ["leave_age"]: $leave_age,
      };
      $record = {
        ["day"]: at($state, "turn"),
        ["after_days"]: $days_away,
        ["from_leave_day"]: method($life, "get", "leave_day"),
      };
      $s["return_records"] = $list(
        or(
          () => method($life, "get", "return_records"),
          () => [],
        ),
      );
      method(at($s, "return_records"), "append", $record);
      method(
        method($life, "setdefault", "return_records", []),
        "append",
        $record,
      );
      $life["returned_day"] = at($state, "turn");
      $life["return_eligible"] = false;
      return [
        $s,
        $life,
        $_pick_return_text($r, $name, method($s, "get", "nickname")),
        $_pick_return_note(
          $r,
          method($s, "get", "nickname"),
          at($state, "turn"),
        ),
      ];
    }
    return [null, null, null, null];
  }
  // engine.py:4737
  function $_eligible_descendant_lives($state: any, $name: any): any {
    let $days: any;
    let $leave_day: any;
    let $life: any;
    let $out: any;
    let $rec: any;
    $rec = $_settler_archive_rec($state, $name);
    $out = [];
    for ($life of iter(method($rec, "get", "residents", []))) {
      if (
        truth(
          or(
            () => !eq(method($life, "get", "reason"), "old_age"),
            () => !truth(method($life, "get", "nickname")),
          ),
        )
      ) {
        continue;
      }
      $leave_day = method($life, "get", "leave_day");
      if (truth($leave_day == null)) {
        continue;
      }
      $days = at($state, "turn") - $leave_day;
      if (truth(0 <= $days && $days <= $SETTLER_DESCENDANT_WINDOW_DAYS)) {
        method($out, "append", [$days, $life]);
      }
    }
    method($out, "sort", {
      key: ($x: any) => [
        at($x, 0),
        -or(
          () => method(at($x, 1), "get", "leave_day"),
          () => 0,
        ),
      ],
    });
    return $out;
  }
  // engine.py:4753
  function $_descendant_marker($state: any, $name: any, $r: any): any {
    let $ancestor: any;
    let $ancestor_id: any;
    let $life: any;
    let $lives: any;
    let $note: any;
    let $text: any;
    $lives = $_eligible_descendant_lives($state, $name);
    if (
      truth(
        or(
          () => !truth($lives),
          () => !truth(method($r, "chance", $SETTLER_DESCENDANT_PROB)),
        ),
      )
    ) {
      return [null, null, null];
    }
    $life = at(at($lives, 0), 1);
    $ancestor_id = $_ensure_settler_id($state, $life);
    $ancestor = method($life, "get", "nickname");
    $text = $_pick($r, method($SETTLER_DESCENDANT_TEXT, "get", $name, []));
    $note = method($_pick($r, $SETTLER_DESCENDANT_NOTES), "format", {
      ancestor: $ancestor,
    });
    return [
      {
        ["species"]: $name,
        ["ancestor"]: $ancestor,
        ["ancestor_leave_day"]: method($life, "get", "leave_day"),
        ["ancestor_id"]: $ancestor_id,
      },
      $text,
      $note,
    ];
  }
  // engine.py:4770
  function $_record_settler_return_achievements(
    $state: any,
    $events: any,
    $name: any,
  ): any {
    let $counts: any;
    let $total: any;
    $counts = method($state, "setdefault", "settler_return_count", {});
    $counts[$name] = plus(method($counts, "get", $name, 0), 1);
    $total = $sum(method($counts, "values"));
    if (truth($total >= 1)) {
      $_unlock($state, $events, "如期而至");
    }
    if (truth($total >= 3)) {
      $_unlock($state, $events, "回头客");
    }
    if (
      truth(
        $all(
          (function* (): Generator<any> {
            for (const $n of iter($SETTLER_SPECIES))
              yield method($counts, "get", $n, 0) > 0;
          })(),
        ),
      )
    ) {
      $_unlock($state, $events, "宾至如归");
    }
  }
  // engine.py:4782
  function $_add_settler(
    $state: any,
    $name: any,
    $events: any = null,
    $r: any = null,
  ): any {
    let $_life: any;
    let $descendant: any;
    let $flag: any;
    let $local_rng: any;
    let $note: any;
    let $rec: any;
    let $settler: any;
    let $special_text: any;
    let $t: any;
    let $txt: any;
    $t = at($SETTLER_TYPES, $name);
    $events = truth($events != null) ? $events : [];
    $local_rng = $r == null;
    $r = or(
      () => $r,
      () => $rng_from($state),
    );
    [$settler, $_life, $special_text, $note] = $_returning_settler(
      $state,
      $name,
      $r,
    );
    $descendant = null;
    if (truth($settler == null)) {
      $settler = $_new_settler_dict($name, false, $state, "arrived");
      [$descendant, $special_text, $note] = $_descendant_marker(
        $state,
        $name,
        $r,
      );
      if (truth($descendant)) {
        $settler["descendant_of"] = $descendant;
        $settler["parent_ids"] = [at($descendant, "ancestor_id")];
      }
    }
    method(at($state, "settlers"), "append", $settler);
    $rec = $_settler_archive_rec($state, $name);
    $rec["times"] = plus(at($rec, "times"), 1);
    $flag = method($t, "get", "on_settle_flag");
    if (truth($flag)) {
      at($state, "flags")[$flag] = true;
    }
    if (truth(eq(method($settler, "get", "origin"), "returned"))) {
      method($events, "append", plus("settler_return:", $special_text));
      $_chronicle($state, $note);
      $_record_settler_return_achievements($state, $events, $name);
    } else {
      if (truth($descendant)) {
        method($events, "append", plus("settler_descendant:", $special_text));
        $_chronicle($state, $note);
        $_unlock($state, $events, "旧巢新燕");
      } else {
        $txt = method($SETTLER_TEXT, "get", $name, {});
        $_chronicle(
          $state,
          method(
            $txt,
            "get",
            "arrive_chron",
            mod("%s 住了下来，成为池塘的一部分。", $name),
          ),
        );
      }
    }
    if (truth($local_rng)) {
      $commit_rng($state, $r);
    }
  }
  $SETTLER_HUNT_TEXT = {
    ["翠鸟"]: [$KINGFISHER_HIT, $KINGFISHER_MISS, at($VISITOR_MISS, "翠鸟")],
    ["苍鹭"]: [$HERON_HIT, $HERON_MISS, at($VISITOR_MISS, "苍鹭")],
  };
  $SETTLER_HUNT_TEXT_NAMED = {
    ["翠鸟"]: [
      $KINGFISHER_HIT_NAMED,
      $KINGFISHER_MISS_NAMED,
      at($SETTLER_ABSENT_NAMED, "翠鸟"),
    ],
    ["苍鹭"]: [
      $HERON_HIT_NAMED,
      $HERON_MISS_NAMED,
      at($SETTLER_ABSENT_NAMED, "苍鹭"),
    ],
  };
  $SETTLER_INTERACTIONS = {
    [key($frozenset(new Set<any>(["翠鸟", "苍鹭"])))]: [
      "苍鹭站在浅水里，一动不动。翠鸟从枯枝上瞥了它一眼，朝另一片水面弹出去。",
      "翠鸟扎水的声响打破了苍鹭的静止。苍鹭极慢地转过头，又极慢地转回去。",
      "同一片水面，翠鸟在高枝，苍鹭在岸边。谁都没看谁。水下的鱼不知道该躲哪边。",
    ],
    [key($frozenset(new Set<any>(["翠鸟", "水蛇"])))]: [
      "水蛇贴水面滑过。翠鸟在枯枝上收紧了爪子，盯着那道波纹，没动。",
      "翠鸟刚扎进水里，一条暗绿色的影子从它身下滑过去。它冲出水面，喙里是空的。",
      "水蛇盘在浅水处的石头上。翠鸟换了一根更远的枯枝。那道蓝影离水面又高了一截。",
    ],
    [key($frozenset(new Set<any>(["翠鸟", "流浪乌龟"])))]: [
      [
        "乌龟趴在水面浮木上，脖子伸得老长，晒太阳。翠鸟落在浮木另一端，压得木头微微翘了一下。",
        [],
        $SUNLIGHT_WEATHERS,
      ],
      "翠鸟扎水，溅了乌龟一脸。乌龟缩了一下脖子，又慢慢伸出来。眼睛半闭着。",
      [
        "枯枝上的蓝影和浮木上的灰壳子，隔着半片池塘，一起在午后的光里不动。一个等鱼，一个不等。",
        [],
        $SUNLIGHT_WEATHERS,
      ],
    ],
    [key($frozenset(new Set<any>(["翠鸟", "螃蟹"])))]: [
      "螃蟹在岸边翻石头，螯子举着碎螺壳。翠鸟低头看了它一眼，没兴趣。",
      "翠鸟冲进水里，落点旁边一只螃蟹横着退出老远。泥烟散开，螃蟹还举着螯。",
      "枯枝的影子投在浅滩上。一只螃蟹爬进影子里，又爬出去。翠鸟没低头。",
    ],
    [key($frozenset(new Set<any>(["翠鸟", "野鸭"])))]: [
      "野鸭划进水面中央，涟漪一圈一圈荡开。翠鸟在枯枝上盯着水下，水被搅浑了。它飞走了。",
      "野鸭一头扎进水里，屁股朝天。翠鸟在远处看了一会儿，把头转开。",
      "野鸭群哗啦啦落水，碎光溅成一片。枯枝上那抹蓝影不见了。水面太吵。",
    ],
    [key($frozenset(new Set<any>(["翠鸟", "青蛙"])))]: [
      "青蛙蹲在睡莲上叫了一声。翠鸟转头看了它一眼。青蛙不叫了。",
      "翠鸟扎进水里，冲出来的时候，一只青蛙跳下叶子。扑通一声，水花追着青蛙散开。",
      "青蛙在浅水处露出两只眼睛。枯枝上的蓝影没看它。青蛙缓缓沉下去，没起涟漪。",
    ],
    [key($frozenset(new Set<any>(["翠鸟", "泥鳅"])))]: [
      "泥鳅在浅泥里扭了一下，泥烟升起。翠鸟盯着那团烟，没弹出去。",
      "翠鸟扎水，喙尖擦过一条滑腻的东西。它冲出水面，甩头。碎光里混着泥点子。",
      "泥鳅钻进泥底，只留一个小洞。翠鸟在枝上，胸脯的水珠滴下去，正好落进那个洞里。",
    ],
    [key($frozenset(new Set<any>(["苍鹭", "水蛇"])))]: [
      "苍鹭站在浅水，脖子弯成S形。水蛇从它腿边滑过去。谁都没动。",
      "水蛇贴着水面过来。苍鹭的喙慢慢转了一个角度。水蛇换了个方向滑走了。",
      "浅水处，苍鹭的腿立得像两根枯枝。水蛇绕着其中一根游了一圈，滑进芦苇丛。",
    ],
    [key($frozenset(new Set<any>(["苍鹭", "流浪乌龟"])))]: [
      [
        "乌龟在岸边石头上晒壳。苍鹭从它旁边走过，脚步极慢，没踩到它。",
        [],
        $SUNLIGHT_WEATHERS,
      ],
      "苍鹭叼着一条鲫鱼，仰头吞下去。旁边的乌龟把头转向它，嘴张开又合上。",
      "浮木上趴着乌龟。苍鹭落在浮木另一头，木头吃水更深了。两个都不动。午后很长。",
    ],
    [key($frozenset(new Set<any>(["苍鹭", "螃蟹"])))]: [
      "苍鹭低头看浅滩，一只螃蟹举着螯从石头缝里出来。苍鹭没啄。",
      "螃蟹在苍鹭脚边横行，螯子夹了一下苍鹭的趾尖。苍鹭抬脚，踩在另一块石头上。",
      "退水后，泥滩上留着苍鹭的脚印和螃蟹的横行痕迹。交叉了几道，各自延伸开了。",
    ],
    [key($frozenset(new Set<any>(["苍鹭", "野鸭"])))]: [
      "野鸭群划过来，苍鹭慢悠悠飞起，落在更远的岸上。脖子弓着，像一节弯树枝。",
      "苍鹭捕到一条泥鳅。野鸭游过来在它旁边划拉。苍鹭咽下泥鳅，走开几步。",
      "苍鹭静立，野鸭闹。同一片水面，左边是雕塑，右边是开水。",
    ],
    [key($frozenset(new Set<any>(["苍鹭", "青蛙"])))]: [
      "青蛙在苍鹭脚边的石头上叫。苍鹭低头，青蛙跳进水里。涟漪一圈圈散开。",
      "苍鹭的喙停在水面上方，没刺下去。底下一只青蛙把眼睛缩回泥里。",
      "睡莲叶上蹲着三只青蛙。苍鹭从叶子旁边走过，一只都没少。青蛙不知道。",
    ],
    [key($frozenset(new Set<any>(["苍鹭", "田螺"])))]: [
      "苍鹭站在浅水，脚边石头上爬着几粒田螺。它没低头。",
      "退水后石头露出来，田螺附在上面。苍鹭踩过这块石头，田螺还在。壳没碎。",
    ],
    [key($frozenset(new Set<any>(["水蛇", "流浪乌龟"])))]: [
      "水蛇从乌龟壳上滑过去。乌龟的头缩了一下，又伸出来，眼睛跟着那道波纹走。",
      [
        "乌龟趴浮木上，水蛇盘在浮木边沿的水里。半个身子搭在木头上。一起晒太阳。",
        [],
        $SUNLIGHT_WEATHERS,
      ],
      "水蛇钻进乌龟趴着的那块石头底下。乌龟没动，眼睛半闭。石头底下的事情不重要。",
    ],
    [key($frozenset(new Set<any>(["水蛇", "螃蟹"])))]: [
      "水蛇从石缝边滑过，螃蟹举起双螯。水蛇的尾巴尖拐了个弯，没进那个缝。",
      "螃蟹在泥里翻东西吃，水蛇贴着泥面游过去。泥烟弥漫，两个都在里面不见了。过了一会儿，各从一个方向出来。",
      "水蛇盘在浅水处。螃蟹横着走，撞到它身上。水蛇松开盘，滑走了。螃蟹还举着螯。",
    ],
    [key($frozenset(new Set<any>(["水蛇", "野鸭"])))]: [
      "野鸭在水面划拉，水蛇从它肚子底下滑过去。野鸭没察觉，还在把头往水里扎。",
      "野鸭群起飞，水花溅了水蛇一脸。水蛇停在水面，仰着头看那群影子飞远。",
      "野鸭的蹼在水下划动，差点踩到水蛇。水蛇沉下去，从另一片水面浮出来。",
    ],
    [key($frozenset(new Set<any>(["水蛇", "青蛙"])))]: [
      "水蛇贴水面滑行，睡莲叶上的青蛙跳起来，腿蹬出一串水珠。",
      "青蛙蹲在石头上叫。叫到一半沉下去了。水面一道细波纹缓缓滑过石头边缘。",
      "水蛇嘴里鼓着一块。它滑进芦苇丛。睡莲叶上空了一片。",
    ],
    [key($frozenset(new Set<any>(["水蛇", "田鼠"])))]: [
      "田鼠在芦苇丛边喝水。水面上，两道很小的波纹正在靠近。田鼠抬起头，跑了。",
      "水蛇从岸边草丛滑过，一只田鼠窜进洞里。水蛇的舌尖探了探洞口，继续往前滑。",
      "芦苇丛悉悉索索响了一阵。一条水蛇从里面滑出来，游向水面。芦苇不动了。",
    ],
    [key($frozenset(new Set<any>(["流浪乌龟", "螃蟹"])))]: [
      "乌龟趴石头上，螃蟹从石头底下翻出来，螯子夹了一下乌龟的脚趾。乌龟缩脚，没换地方。",
      "退水后，乌龟和螃蟹困在同一片浅滩。乌龟往水里挪，螃蟹横着跟在它后面。两个都慢。",
      "乌龟壳上爬了一只小螃蟹。乌龟伸着脖子，眼睛往上翻，看不到。螃蟹在壳顶举了一会儿螯，自己下去了。",
    ],
    [key($frozenset(new Set<any>(["流浪乌龟", "野鸭"])))]: [
      "野鸭划水经过浮木，乌龟把头缩进壳里。野鸭看了它一眼，继续划。",
      [
        "乌龟在岸边晒壳，野鸭群扑啦啦落水。乌龟睁开一只眼，又闭上。",
        [],
        $SUNLIGHT_WEATHERS,
      ],
      "野鸭在浅水处翻东西吃，喙碰到一个硬壳。乌龟的头慢慢伸出来，野鸭退了一步。都没叫。",
    ],
    [key($frozenset(new Set<any>(["流浪乌龟", "青蛙"])))]: [
      "青蛙蹲在乌龟壳上叫。乌龟伸长脖子，头转向背后。青蛙跳走了。",
      [
        "乌龟在浮木上趴着，旁边睡莲叶上蹲了只青蛙。两个都在晒太阳。木头和叶子轻轻碰了一下。",
        [],
        $SUNLIGHT_WEATHERS,
      ],
      "浅水处，乌龟和青蛙面对面停着。青蛙眨了一下眼睛，乌龟没眨眼。青蛙跳走了。",
    ],
    [key($frozenset(new Set<any>(["流浪乌龟", "田螺"])))]: [
      "乌龟趴石头上，石头上附了几粒田螺。乌龟的爪子搭在一粒田螺旁边，没碰它。",
      "田螺从石头上滑进水里，正落在乌龟壳上。乌龟没感觉到。田螺慢慢爬过壳顶。",
    ],
    [key($frozenset(new Set<any>(["螃蟹", "野鸭"])))]: [
      "野鸭在泥里翻吃的，翻出一只螃蟹。螃蟹举着双螯后退，野鸭歪头看了一会儿，走了。",
      "螃蟹在浅滩横行，野鸭群落下来，水花把它冲到一边。螃蟹稳住，换了个方向继续横着走。",
      "野鸭的蹼踩进螃蟹藏身的石缝。螃蟹从另一头出来，螯上夹着一根鸭毛。",
    ],
    [key($frozenset(new Set<any>(["螃蟹", "青蛙"])))]: [
      "螃蟹翻石头，翻出一只青蛙。青蛙跳起来，落在螃蟹背上。螃蟹继续走，青蛙又跳走了。",
      "浅水处，螃蟹和青蛙面对面停着。螃蟹举螯，青蛙鼓了一下气囊。各自后退。",
      "睡莲叶下，青蛙浮在水面，螃蟹从叶柄爬上去。叶子晃了晃。青蛙沉下去了。",
    ],
    [key($frozenset(new Set<any>(["螃蟹", "田螺"])))]: [
      "螃蟹用螯夹起一粒田螺，翻过来看。田螺的盖子闭得紧紧的。螃蟹把它放回石头上。",
      "石头上爬了一排田螺。螃蟹从中间横过去，撞歪了两粒。田螺继续爬，方向没变。",
      "螃蟹的螯尖探进一个空螺壳里，掏了一下，空的。它把螺壳丢开，翻下一块石头。",
    ],
    [key($frozenset(new Set<any>(["螃蟹", "泥鳅"])))]: [
      "螃蟹在泥里翻东西，一条泥鳅从它螯下滑出去。泥烟散开，两个都找不到了。",
      "泥鳅钻进泥底，螃蟹在它钻进去的地方挖了几下。什么都没挖到。",
    ],
    [key($frozenset(new Set<any>(["野鸭", "青蛙"])))]: [
      "野鸭划过睡莲丛，一只青蛙从叶子上跳进水里。涟漪荡到野鸭胸前，它没停。",
      "青蛙蹲在岸边叫，野鸭从水里上来，摇摇摆摆经过。青蛙不叫了。野鸭没看它。",
      "睡莲叶上几只青蛙，水里几只野鸭。叶子和鸭子各自浮着。池塘装得下两群声音。",
    ],
    [key($frozenset(new Set<any>(["野鸭", "田螺"])))]: [
      "野鸭在石头上啄了几下，一粒田螺滚进水里。野鸭没追，转头啄别的东西。",
      "野鸭的喙在浅泥里划拉，翻出几粒田螺。它啄起一粒，又吐出来。壳太硬。",
    ],
    [key($frozenset(new Set<any>(["野鸭", "田鼠"])))]: [
      "野鸭在芦苇丛边划水，田鼠在岸边喝水。野鸭抬头，田鼠窜进芦苇。水面还在晃。",
      "芦苇丛里悉索响，野鸭朝那边叫了一声。悉索声停了。野鸭把头埋进翅膀底下。",
    ],
  };
  $INTERACT_WILD = ["青蛙", "田螺", "泥鳅", "田鼠"];
  // engine.py:4978
  function $_settler_interactions($state: any, $events: any, $r: any): any {
    let $a: any;
    let $b: any;
    let $i: any;
    let $key: any;
    let $names: any;
    let $pool: any;
    let $sp: any;
    let $text: any;
    if (truth(!truth(method($r, "chance", 0.02)))) {
      return null;
    }
    $names = $sorted(
      new Set<any>(
        (function* (): Generator<any> {
          for (const $s of iter(at($state, "settlers")))
            if (truth(!truth(method($s, "get", "hibernating"))))
              yield at($s, "name");
        })(),
      ),
    );
    $pool = [];
    for ([$i, $a] of iter($enumerate($names))) {
      for ($b of iter(slice($names, plus($i, 1), null, null))) {
        method($pool, "append", $frozenset(new Set<any>([$a, $b])));
      }
      for ($sp of iter($INTERACT_WILD)) {
        if (truth(method(at($state, "populations"), "get", $sp, 0) > 0)) {
          method($pool, "append", $frozenset(new Set<any>([$a, $sp])));
        }
      }
    }
    $pool = Array.from(
      (function* (): Generator<any> {
        for (const $k of iter($pool))
          if (truth(inside($k, $SETTLER_INTERACTIONS))) yield $k;
      })(),
    );
    if (truth(!truth($pool))) {
      return null;
    }
    $key = at($pool, method($r, "randint", 0, $len($pool) - 1));
    $text = $_pick_weather($state, $r, at($SETTLER_INTERACTIONS, $key));
    if (truth($text)) {
      method($events, "append", plus("settler_interact:", $text));
    }
  }
  // engine.py:5003
  function $_pick($r: any, $arr: any): any {
    return at($arr, method($r, "randint", 0, $len($arr) - 1));
  }
  // engine.py:5007
  function $_text_parts($item: any): any {
    let $deps: any;
    let $text: any;
    let $weathers: any;
    if (truth(!truth(instance($item, "tuple")))) {
      return [$item, [], null];
    }
    $text = at($item, 0);
    $deps = truth($len($item) >= 2) ? at($item, 1) : [];
    $weathers = truth($len($item) >= 3) ? at($item, 2) : null;
    return [$text, $deps, $weathers];
  }
  // engine.py:5017
  function $_text_value($item: any): any {
    return at($_text_parts($item), 0);
  }
  // engine.py:5022
  function $_weather_texts($state: any, $arr: any): any {
    let $weather: any;
    $weather = $_weather($state);
    return Array.from(
      (function* (): Generator<any> {
        for (const [$text, $_deps, $weathers] of iter($map($_text_parts, $arr)))
          if (
            truth(
              or(
                () => $weathers == null,
                () => inside($weather, $weathers),
              ),
            )
          )
            yield $text;
      })(),
    );
  }
  // engine.py:5029
  function $_pick_t($state: any, $arr: any): any {
    let $avail: any;
    $avail = $_weather_texts($state, $arr);
    if (truth(!truth($avail))) {
      return null;
    }
    return at($avail, mod(at($state, "turn"), $len($avail)));
  }
  // engine.py:5037
  function $_pick_weather($state: any, $r: any, $arr: any): any {
    let $avail: any;
    $avail = $_weather_texts($state, $arr);
    if (truth(!truth($avail))) {
      return null;
    }
    return at($avail, method($r, "randint", 0, $len($avail) - 1));
  }
  // engine.py:5045
  function $_pick_settler_text(
    $state: any,
    $r: any,
    $settler: any,
    $unnamed: any,
    $named: any = null,
    $mode: any = "random",
    $recent: any = null,
    $allow: any = null,
  ): any {
    let $_idx: any;
    let $avail: any;
    let $choices: any;
    let $nickname: any;
    let $pool: any;
    let $text: any;
    let $using_named: any;
    $nickname = truth($settler) ? method($settler, "get", "nickname") : null;
    $pool = truth(
      and(
        () => $nickname,
        () => $named,
      ),
    )
      ? $named
      : $unnamed;
    // engine.py:5056
    function $candidates($source: any): any {
      let $_deps: any;
      let $idx: any;
      let $item: any;
      let $out: any;
      let $text: any;
      let $weathers: any;
      $out = [];
      for ([$idx, $item] of iter($enumerate($source))) {
        [$text, $_deps, $weathers] = $_text_parts($item);
        if (
          truth(
            and(
              () => $weathers != null,
              () => !inside($_weather($state), $weathers),
            ),
          )
        ) {
          continue;
        }
        if (
          truth(
            and(
              () => $allow != null,
              () => !truth($allow($text)),
            ),
          )
        ) {
          continue;
        }
        method($out, "append", [$idx, $text]);
      }
      return $out;
    }
    $avail = $candidates($pool);
    $using_named = and(
      () => $pool == $named,
      () => $bool($nickname),
    );
    if (
      truth(
        and(
          () => !truth($avail),
          () => $using_named,
        ),
      )
    ) {
      $pool = $unnamed;
      $avail = $candidates($pool);
      $using_named = false;
    }
    if (truth(!truth($avail))) {
      return null;
    }
    if (truth(eq($mode, "turn"))) {
      [$_idx, $text] = at($avail, mod(at($state, "turn"), $len($avail)));
    } else {
      if (truth(eq($mode, "first"))) {
        [$_idx, $text] = at($avail, 0);
      } else {
        if (truth(eq($mode, "recent"))) {
          $choices = or(
            () =>
              Array.from(
                (function* (): Generator<any> {
                  for (const $entry of iter($avail))
                    if (truth(!inside(at($entry, 0), $recent))) yield $entry;
                })(),
              ),
            () => $avail,
          );
          [$_idx, $text] = at(
            $choices,
            method($r, "randint", 0, $len($choices) - 1),
          );
          method($recent, "append", $_idx);
          if (truth($len($recent) > 3)) {
            method($recent, "pop", 0);
          }
        } else {
          [$_idx, $text] = at(
            $avail,
            method($r, "randint", 0, $len($avail) - 1),
          );
        }
      }
    }
    return truth($using_named)
      ? method($text, "format", { nickname: $nickname })
      : $text;
  }
  // engine.py:5091
  function $_season_desc($state: any, $season: any): any {
    let $spec: any;
    $spec = at($SEASON_ENV, $season);
    return $_pick_t(
      $state,
      method($spec, "get", "desc_pool", [at($spec, "desc")]),
    );
  }
  // engine.py:5097
  function $_season_text($state: any, $key: any): any {
    let $value: any;
    $value = at($SEASON_TEXT, $key);
    return truth(instance($value, "list")) ? $_pick_t($state, $value) : $value;
  }
  // engine.py:5103
  function $_ambient_present($state: any, $name: any): any {
    return or(
      () => $_is_present($state, $name),
      () => $_has_settler($state, $name),
    );
  }
  // engine.py:5108
  function $_pick_ambient($state: any, $arr: any): any {
    let $avail: any;
    let $deps: any;
    let $item: any;
    let $text: any;
    let $weathers: any;
    $avail = [];
    for ($item of iter($arr)) {
      [$text, $deps, $weathers] = $_text_parts($item);
      if (
        truth(
          and(
            () =>
              or(
                () => $weathers == null,
                () => inside($_weather($state), $weathers),
              ),
            () =>
              $all(
                (function* (): Generator<any> {
                  for (const $s of iter($deps))
                    yield $_ambient_present($state, $s);
                })(),
              ),
          ),
        )
      ) {
        method($avail, "append", $text);
      }
    }
    if (truth(!truth($avail))) {
      return null;
    }
    return at($avail, mod(at($state, "turn"), $len($avail)));
  }
  // engine.py:5126
  function $_pick_settler_ambient($state: any): any {
    let $deps: any;
    let $item: any;
    let $lives: any;
    let $named_candidates: any;
    let $pool: any;
    let $settler: any;
    let $species: any;
    let $text: any;
    let $weathers: any;
    $named_candidates = [];
    for ([$species, $pool] of iter(method($OBSERVE_SETTLER_NAMED, "items"))) {
      $lives = Array.from(
        (function* (): Generator<any> {
          for (const $s of iter(method($state, "get", "settlers", [])))
            if (truth(eq(method($s, "get", "name"), $species))) yield $s;
        })(),
      );
      if (
        truth(
          or(
            () => !eq($len($lives), 1),
            () => !truth(method(at($lives, 0), "get", "nickname")),
          ),
        )
      ) {
        continue;
      }
      for ($item of iter($pool)) {
        [$text, $deps, $weathers] = $_text_parts($item);
        if (
          truth(
            and(
              () =>
                or(
                  () => $weathers == null,
                  () => inside($_weather($state), $weathers),
                ),
              () =>
                $all(
                  (function* (): Generator<any> {
                    for (const $dep of iter($deps))
                      yield $_ambient_present($state, $dep);
                  })(),
                ),
            ),
          )
        ) {
          method($named_candidates, "append", [at($lives, 0), $item]);
        }
      }
    }
    if (truth($named_candidates)) {
      [$settler, $item] = at(
        $named_candidates,
        mod(at($state, "turn"), $len($named_candidates)),
      );
      return $_pick_settler_text(
        $state,
        null,
        $settler,
        [$item],
        [$item],
        "first",
      );
    }
    return $_pick_ambient($state, at($OBSERVE_AMBIENT, "settler"));
  }
  // engine.py:5144
  function $_pick_idx_avoid($r: any, $n: any, $recent: any): any {
    let $choices: any;
    $choices = Array.from(
      (function* (): Generator<any> {
        for (const $i of iter($range($n)))
          if (truth(!inside($i, $recent))) yield $i;
      })(),
    );
    if (truth(!truth($choices))) {
      $choices = $list($range($n));
    }
    return at($choices, method($r, "randint", 0, $len($choices) - 1));
  }
  $SHORT_HUNT = {
    ["hit"]: "%s照常捕到了一条鱼。",
    ["miss"]: "%s照常扑了个空。",
    ["absent"]: "%s在水边守了一阵，没有出手。",
  };
  $SHORT_HUNT_NAMED = Object.fromEntries(
    (function* (): Generator<any> {
      for (const $species of iter(["翠鸟", "苍鹭"]))
        yield [
          $species,
          {
            ["hit"]: mod("{nickname}（%s）照常捕到了一条鱼。", $species),
            ["miss"]: mod("{nickname}（%s）照常扑了个空。", $species),
            ["absent"]: mod(
              "{nickname}（%s）在水边守了一阵，没有出手。",
              $species,
            ),
          },
        ];
    })(),
  );
  // engine.py:5168
  function $_hunt_emit(
    $state: any,
    $s: any,
    $events: any,
    $r: any,
    $arr: any,
    $kind: any,
    $named_arr: any = null,
  ): any {
    let $pools: any;
    let $recent: any;
    let $short: any;
    let $tag: any;
    let $text: any;
    $tag = truth(eq($kind, "hit")) ? "settler_hunt" : "settler_miss";
    if (truth(method($s, "get", "desc_streak", 0) >= 3)) {
      if (truth(eq(mod(at($state, "turn"), 2), 0))) {
        return null;
      }
      $short = $_pick_settler_text(
        $state,
        $r,
        $s,
        [mod(at($SHORT_HUNT, $kind), at($s, "name"))],
        [at(at($SHORT_HUNT_NAMED, at($s, "name")), $kind)],
        "first",
      );
      method($events, "append", mod("%s:%s", [$tag, $short]));
      return null;
    }
    $recent = method($s, "setdefault", mod("recent_%s", $kind), []);
    if (truth($named_arr == null)) {
      $pools = method($SETTLER_HUNT_TEXT_NAMED, "get", at($s, "name"));
      if (truth($pools)) {
        $named_arr = at(
          $pools,
          at({ ["hit"]: 0, ["miss"]: 1, ["absent"]: 2 }, $kind),
        );
      }
    }
    $text = $_pick_settler_text(
      $state,
      $r,
      $s,
      $arr,
      $named_arr,
      "recent",
      $recent,
    );
    method($events, "append", mod("%s:%s", [$tag, $text]));
    $s["desc_streak"] = plus(method($s, "get", "desc_streak", 0), 1);
  }
  // engine.py:5196
  function $_settler_hunt(
    $state: any,
    $s: any,
    $hunter: any,
    $events: any,
    $r: any,
  ): any {
    let $absent_arr: any;
    let $caught: any;
    let $first_available: any;
    let $hit_arr: any;
    let $miss_arr: any;
    let $p: any;
    let $pop: any;
    let $prey_list: any;
    let $prey_total: any;
    let $sh: any;
    let $succ_p: any;
    $pop = at($state, "populations");
    [$hit_arr, $miss_arr, $absent_arr] = method(
      $SETTLER_HUNT_TEXT,
      "get",
      at($s, "name"),
      [$KINGFISHER_HIT, $KINGFISHER_MISS, $KINGFISHER_MISS],
    );
    $prey_list = at($hunter, "prey");
    if (truth(!truth(method($r, "chance", 0.6)))) {
      $s["since_hunt"] = plus(method($s, "get", "since_hunt", 0), 1);
      $s["desc_streak"] = 0;
    } else {
      $prey_total = $sum(
        (function* (): Generator<any> {
          for (const $p of iter($prey_list)) yield method($pop, "get", $p, 0);
        })(),
      );
      if (truth($prey_total < 1)) {
        $_hunt_emit($state, $s, $events, $r, $absent_arr, "absent");
        $s["since_hunt"] = plus(method($s, "get", "since_hunt", 0), 1);
      } else {
        $succ_p = truth($prey_total >= 5) ? 0.4 : 0.2;
        if (
          truth(
            and(
              () => eq(at($s, "name"), "翠鸟"),
              () => method(at($state, "flags"), "get", "ice_on"),
            ),
          )
        ) {
          $succ_p = truth($_chain_active($state, "ice_hole")) ? 0.25 : 0.1;
        } else {
          if (
            truth(
              and(
                () => eq(at($state, "season"), "冬"),
                () => eq(at($s, "name"), "翠鸟"),
              ),
            )
          ) {
            $succ_p = $min($succ_p, 0.25);
          }
        }
        if (truth(method($r, "chance", $succ_p))) {
          $caught = null;
          for ($p of iter($prey_list)) {
            if (truth(method($pop, "get", $p, 0) >= 1)) {
              $pop[$p] = $max(0.0, at($pop, $p) - 1);
              $caught = $p;
              break;
            }
          }
          if (truth($caught == null)) {
            $_hunt_emit($state, $s, $events, $r, $miss_arr, "miss");
            $s["since_hunt"] = plus(method($s, "get", "since_hunt", 0), 1);
          } else {
            $s["health"] = $round($min(1.0, plus(at($s, "health"), 0.1)), 3);
            $s["since_hunt"] = 0;
            if (
              truth(
                and(
                  () => eq(at($s, "name"), "翠鸟"),
                  () => eq($caught, "鳑鲏"),
                ),
              )
            ) {
              $_hunt_emit(
                $state,
                $s,
                $events,
                $r,
                $KINGFISHER_HIT_PANGPI,
                "hit",
                $KINGFISHER_HIT_PANGPI_NAMED,
              );
            } else {
              if (
                truth(
                  and(
                    () => eq(at($s, "name"), "苍鹭"),
                    () => eq($caught, "草鱼"),
                  ),
                )
              ) {
                $_hunt_emit(
                  $state,
                  $s,
                  $events,
                  $r,
                  $HERON_HIT_GRASS_CARP,
                  "hit",
                  $HERON_HIT_GRASS_CARP_NAMED,
                );
              } else {
                $_hunt_emit($state, $s, $events, $r, $hit_arr, "hit");
              }
            }
          }
        } else {
          $first_available = $next(
            (function* (): Generator<any> {
              for (const $p of iter($prey_list))
                if (truth(method($pop, "get", $p, 0) >= 1)) yield $p;
            })(),
            null,
          );
          if (
            truth(
              and(
                () => eq(at($s, "name"), "翠鸟"),
                () => eq($first_available, "鳑鲏"),
              ),
            )
          ) {
            $_hunt_emit(
              $state,
              $s,
              $events,
              $r,
              $KINGFISHER_MISS_PANGPI,
              "miss",
              $KINGFISHER_MISS_PANGPI_NAMED,
            );
          } else {
            if (
              truth(
                and(
                  () => eq(at($s, "name"), "苍鹭"),
                  () => eq($first_available, "草鱼"),
                ),
              )
            ) {
              $_hunt_emit(
                $state,
                $s,
                $events,
                $r,
                $HERON_MISS_GRASS_CARP,
                "miss",
                $HERON_MISS_GRASS_CARP_NAMED,
              );
            } else {
              $_hunt_emit($state, $s, $events, $r, $miss_arr, "miss");
            }
          }
          $s["since_hunt"] = plus(method($s, "get", "since_hunt", 0), 1);
        }
      }
    }
    $sh = method($s, "get", "since_hunt", 0);
    if (truth($sh >= 6)) {
      $s["health"] = $round(at($s, "health") - 0.1, 3);
    } else {
      if (truth($sh >= 3)) {
        $s["health"] = $round(at($s, "health") - 0.05, 3);
      }
    }
  }
  // engine.py:5268
  function $_consume_food($state: any, $s: any, $food: any): any {
    let $amt: any;
    let $env: any;
    let $f: any;
    let $have: any;
    let $items: any;
    let $pop: any;
    let $ratio: any;
    let $satisfied: any;
    let $take: any;
    $pop = at($state, "populations");
    $env = at($state, "env");
    $items = Array.from(
      (function* (): Generator<any> {
        for (const [$f, $amt] of iter(method($food, "items")))
          if (truth($amt > 0)) yield [$f, $amt];
      })(),
    );
    if (truth(!truth($items))) {
      return null;
    }
    $satisfied = 0.0;
    for ([$f, $amt] of iter($items)) {
      if (truth(eq($f, "有机碎屑"))) {
        $have = at($env, "detritus");
        $take = $min($have, $amt);
        $env["detritus"] = $max(0.0, $have - $take);
      } else {
        $have = method($pop, "get", $f, 0);
        $take = $min($have, $amt);
        $pop[$f] = $max(0.0, $have - $take);
      }
      $satisfied = plus($satisfied, $take / $amt);
    }
    $ratio = $satisfied / $len($items);
    if (truth($ratio <= 0)) {
      $s["health"] = $round(at($s, "health") - 0.1, 3);
    } else {
      $s["health"] = $round(
        $min(1.0, plus(at($s, "health"), times(0.1, $ratio))),
        3,
      );
    }
  }
  // engine.py:5299
  function $_settler_graze($state: any, $s: any, $events: any, $r: any): any {
    $_consume_food($state, $s, at($s, "daily_food"));
  }
  // engine.py:5304
  function $_settler_warn_chronicle($state: any, $s: any): any {
    let $day_key: any;
    let $h: any;
    let $lvl: any;
    let $name: any;
    let $warn_dedup: any;
    let $warning: any;
    $h = at($s, "health");
    $name = at($s, "name");
    $lvl = method($s, "get", "warn_level", 0);
    $warn_dedup = method($state, "get", "_warn_dedup");
    if (
      truth(
        or(
          () => !truth($warn_dedup),
          () => !eq(method($warn_dedup, "get", "_day"), at($state, "turn")),
        ),
      )
    ) {
      $warn_dedup = { ["_day"]: at($state, "turn") };
      $state["_warn_dedup"] = $warn_dedup;
    }
    $day_key = $name;
    if (
      truth(
        and(
          () => $h < 0.3,
          () => $lvl < 2,
        ),
      )
    ) {
      $s["warn_level"] = 2;
      if (truth(!inside($day_key, $warn_dedup))) {
        $warn_dedup[$day_key] = true;
        $warning = $_pick_settler_text(
          $state,
          null,
          $s,
          [mod($SETTLER_WARN_CHRON_HEAVY, $name)],
          method($SETTLER_WARN_CHRON_HEAVY_NAMED, "get", $name),
          "turn",
        );
        $_chronicle($state, $warning, false);
      }
    } else {
      if (
        truth(
          and(
            () => 0.3 <= $h && $h < 0.5,
            () => $lvl < 1,
          ),
        )
      ) {
        $s["warn_level"] = 1;
        if (truth(!inside($day_key, $warn_dedup))) {
          $warn_dedup[$day_key] = true;
          $warning = $_pick_settler_text(
            $state,
            null,
            $s,
            [mod($SETTLER_WARN_CHRON_LIGHT, $name)],
            method($SETTLER_WARN_CHRON_LIGHT_NAMED, "get", $name),
            "turn",
          );
          $_chronicle($state, $warning, false);
        }
      } else {
        if (
          truth(
            and(
              () => $h >= 0.5,
              () => !eq($lvl, 0),
            ),
          )
        ) {
          $s["warn_level"] = 0;
        }
      }
    }
  }
  // engine.py:5338
  function $_process_settlers($state: any, $events: any, $r: any): any {
    let $ach: any;
    let $allow: any;
    let $any_left: any;
    let $base_max_age: any;
    let $bred: any;
    let $breed_year: any;
    let $cap: any;
    let $cfg: any;
    let $child: any;
    let $chron_named: any;
    let $chron_unnamed: any;
    let $current_year: any;
    let $env: any;
    let $extended_max_age: any;
    let $first: any;
    let $grown: any;
    let $grown_chron: any;
    let $grown_text: any;
    let $hibs: any;
    let $leave: any;
    let $leave_chron: any;
    let $leave_count: any;
    let $leave_named: any;
    let $leave_reason: any;
    let $leave_unnamed: any;
    let $longevity_leave: any;
    let $name: any;
    let $named_pool: any;
    let $notes_joined: any;
    let $pairs: any;
    let $pool: any;
    let $rec: any;
    let $s: any;
    let $season: any;
    let $second: any;
    let $sleep_chron: any;
    let $sleep_text: any;
    let $species_present: any;
    let $survivors: any;
    let $total: any;
    let $total_leaves: any;
    let $tpd: any;
    let $txt: any;
    let $v: any;
    let $wake_chron: any;
    let $wake_text: any;
    $env = at($state, "env");
    $season = at($state, "season");
    $survivors = [];
    $any_left = false;
    for ($s of iter(at($state, "settlers"))) {
      $s["age"] = plus(at($s, "age"), 1);
      $name = at($s, "name");
      $cfg = method($SETTLER_TYPES, "get", $name, {});
      if (
        truth(
          and(
            () => eq($season, "冬"),
            () => inside($name, ["流浪乌龟", "水蛇"]),
          ),
        )
      ) {
        if (truth(!truth(method($s, "get", "hibernating")))) {
          $s["hibernating"] = true;
          $hibs = method($s, "setdefault", "hibernations", []);
          method($hibs, "append", { ["sleep"]: at($state, "turn") });
          if (truth($len($hibs) > 2)) {
            $hibs.splice(0, $len($hibs) - 2);
          }
          $sleep_text = $_pick_settler_text(
            $state,
            null,
            $s,
            at($SETTLER_HIBERNATE_TEXT, $name),
            at($SETTLER_HIBERNATE_TEXT_NAMED, $name),
            "turn",
          );
          method($events, "append", plus("settler:", $sleep_text));
          $sleep_chron = $_pick_settler_text(
            $state,
            null,
            $s,
            [at($SETTLER_HIBERNATE_CHRON, $name)],
            [at($SETTLER_HIBERNATE_CHRON_NAMED, $name)],
            "first",
          );
          $_chronicle($state, $sleep_chron);
        }
        if (truth(at($s, "health") >= 0.9)) {
          $s["high_health_days"] = plus(
            method($s, "get", "high_health_days", 0),
            1,
          );
        }
        $rec = method(
          at(at($state, "folio"), "settlers"),
          "setdefault",
          $name,
          { ["times"]: 0, ["max_days"]: 0 },
        );
        if (truth(at($s, "age") > method($rec, "get", "max_days", 0))) {
          $rec["max_days"] = at($s, "age");
        }
        method($survivors, "append", $s);
        continue;
      }
      if (
        truth(
          and(
            () => method($s, "get", "hibernating"),
            () => !eq($season, "冬"),
          ),
        )
      ) {
        $s["hibernating"] = false;
        $hibs = method($s, "setdefault", "hibernations", []);
        if (
          truth(
            and(
              () => $hibs,
              () => !inside("wake", at($hibs, -1)),
            ),
          )
        ) {
          at($hibs, -1)["wake"] = at($state, "turn");
        }
        $wake_text = $_pick_settler_text(
          $state,
          null,
          $s,
          at($SETTLER_WAKE_TEXT, $name),
          at($SETTLER_WAKE_TEXT_NAMED, $name),
          "turn",
        );
        method($events, "append", plus("settler:", $wake_text));
        $wake_chron = $_pick_settler_text(
          $state,
          null,
          $s,
          [at($SETTLER_WAKE_CHRON, $name)],
          [at($SETTLER_WAKE_CHRON_NAMED, $name)],
          "first",
        );
        $_chronicle($state, $wake_chron);
      }
      if (truth(method($s, "get", "juvenile"))) {
        $s["juvenile_left"] =
          method(
            $s,
            "get",
            "juvenile_left",
            method($cfg, "get", "juvenile_days", 0),
          ) - 1;
        if (truth(at($s, "juvenile_left") <= 0)) {
          $s["juvenile"] = false;
          $grown = method($SETTLER_GROWN, "get", $name);
          if (truth($grown)) {
            $allow = null;
            if (
              truth(
                and(
                  () => eq($name, "翠鸟"),
                  () => method(at($state, "populations"), "get", "鲫鱼", 0) < 1,
                ),
              )
            ) {
              $allow = ($text: any) => !inside("鲫鱼", $text);
            }
            $grown_text = $_pick_settler_text(
              $state,
              $r,
              $s,
              $grown,
              method($SETTLER_GROWN_NAMED, "get", $name),
              undefined,
              undefined,
              $allow,
            );
            method($events, "append", plus("settler_grown:", $grown_text));
          }
          $grown_chron = $_pick_settler_text(
            $state,
            null,
            $s,
            [mod($SETTLER_GROWN_CHRON, $name)],
            method($SETTLER_GROWN_CHRON_NAMED, "get", $name),
            "turn",
          );
          $_chronicle($state, $grown_chron);
        }
      }
      if (truth(method($s, "get", "juvenile"))) {
        $_consume_food(
          $state,
          $s,
          or(
            () => method($cfg, "get", "brood_food"),
            () => method($cfg, "get", "daily_food", {}),
          ),
        );
      } else {
        if (truth(method($cfg, "get", "hunter"))) {
          $_settler_hunt($state, $s, at($cfg, "hunter"), $events, $r);
        } else {
          $_settler_graze($state, $s, $events, $r);
        }
      }
      $tpd = method($cfg, "get", "turbidity_per_day");
      if (truth($tpd)) {
        $env["turbidity"] = $_clamp(
          plus(at($env, "turbidity"), $tpd),
          0.0,
          1.0,
        );
      }
      if (truth(method($cfg, "get", "detritus_per_day"))) {
        $env["detritus"] = plus(
          at($env, "detritus"),
          at($cfg, "detritus_per_day"),
        );
      }
      if (truth(method($cfg, "get", "nutrients_per_day"))) {
        $env["nutrients"] = plus(
          at($env, "nutrients"),
          at($cfg, "nutrients_per_day"),
        );
      }
      if (truth(at($s, "health") >= 0.9)) {
        $s["high_health_days"] = plus(
          method($s, "get", "high_health_days", 0),
          1,
        );
      }
      $_settler_warn_chronicle($state, $s);
      $rec = method(at(at($state, "folio"), "settlers"), "setdefault", $name, {
        ["times"]: 0,
        ["max_days"]: 0,
      });
      if (truth(at($s, "age") > method($rec, "get", "max_days", 0))) {
        $rec["max_days"] = at($s, "age");
      }
      $txt = method($SETTLER_TEXT, "get", $name, {});
      $leave = $leave_chron = null;
      $leave_reason = null;
      $longevity_leave = false;
      $base_max_age = method(
        $s,
        "get",
        "max_age",
        method($cfg, "get", "max_age", 0),
      );
      $extended_max_age = plus(
        $base_max_age,
        $min(
          floorDiv(method($s, "get", "high_health_days", 0), 5),
          floorDiv($base_max_age, 5),
        ),
      );
      if (truth(at($s, "health") <= 0)) {
        $leave_unnamed = method(
          $txt,
          "get",
          "starve",
          mod("%s 找不到食物，离开了池塘。", $name),
        );
        $leave_named = method(
          method($SETTLER_LEAVE_NAMED, "get", $name, {}),
          "get",
          "starve",
        );
        $leave = $_pick_settler_text(
          $state,
          null,
          $s,
          [$leave_unnamed],
          truth(instance($leave_named, "list"))
            ? $leave_named
            : truth($leave_named)
              ? [$leave_named]
              : null,
          "turn",
        );
        $chron_unnamed = method($txt, "get", "starve_chron", $leave_unnamed);
        $chron_named = method(
          method($SETTLER_LEAVE_NAMED, "get", $name, {}),
          "get",
          "starve_chron",
          $leave_named,
        );
        $leave_chron = $_pick_settler_text(
          $state,
          null,
          $s,
          [$chron_unnamed],
          truth(instance($chron_named, "list"))
            ? $chron_named
            : truth($chron_named)
              ? [$chron_named]
              : null,
          "turn",
        );
        $leave_reason = "food";
      } else {
        if (truth(at($s, "age") >= $extended_max_age)) {
          $longevity_leave = at($s, "age") > $base_max_age;
          if (truth($longevity_leave)) {
            $leave = $_pick_settler_text(
              $state,
              null,
              $s,
              at($LONGEVITY_LEAVE_TEXT, $name),
              method($LONGEVITY_LEAVE_TEXT_NAMED, "get", $name),
              "turn",
            );
          } else {
            $leave_unnamed = method(
              $txt,
              "get",
              "age",
              mod("年迈的%s悄然离去。", $name),
            );
            $leave_named = method(
              method($SETTLER_LEAVE_NAMED, "get", $name, {}),
              "get",
              "age",
            );
            $leave = $_pick_settler_text(
              $state,
              null,
              $s,
              [$leave_unnamed],
              truth($leave_named) ? [$leave_named] : null,
              "first",
            );
          }
          $chron_unnamed = method(
            $txt,
            "get",
            "age_chron",
            method($txt, "get", "age", $leave),
          );
          $chron_named = method(
            method($SETTLER_LEAVE_NAMED, "get", $name, {}),
            "get",
            "age_chron",
          );
          if (
            truth(
              and(
                () => $chron_named == null,
                () => !truth($longevity_leave),
              ),
            )
          ) {
            $chron_named = method(
              method($SETTLER_LEAVE_NAMED, "get", $name, {}),
              "get",
              "age",
            );
          }
          $leave_chron = $_pick_settler_text(
            $state,
            null,
            $s,
            [$chron_unnamed],
            truth($chron_named) ? [$chron_named] : null,
            "first",
          );
          $leave_reason = "old_age";
        }
      }
      if (
        truth(
          and(
            () => $leave,
            () => !truth($longevity_leave),
            () => eq($season, "冬"),
            () => eq($name, "翠鸟"),
          ),
        )
      ) {
        $leave = $_pick_settler_text(
          $state,
          $r,
          $s,
          $KINGFISHER_WINTER_LEAVE,
          $KINGFISHER_WINTER_LEAVE_NAMED,
        );
      } else {
        if (
          truth(
            and(
              () => !truth($leave),
              () => eq($season, "冬"),
              () => eq($name, "翠鸟"),
              () => method($r, "chance", 0.15),
            ),
          )
        ) {
          if (truth(at($s, "health") > 0.6)) {
            $pool = $KINGFISHER_WINTER_DAILY;
            $named_pool = $KINGFISHER_WINTER_DAILY_NAMED;
          } else {
            if (truth(at($s, "health") >= 0.3)) {
              $pool = $KINGFISHER_WINTER_HUNGRY;
              $named_pool = $KINGFISHER_WINTER_HUNGRY_NAMED;
            } else {
              $pool = $KINGFISHER_WINTER_CRITICAL;
              $named_pool = $KINGFISHER_WINTER_CRITICAL_NAMED;
            }
          }
          method(
            $events,
            "append",
            plus(
              "settler_winter:",
              $_pick_settler_text($state, $r, $s, $pool, $named_pool),
            ),
          );
        }
      }
      if (truth($leave)) {
        method($events, "append", plus("settler_leave:", $leave));
        $_chronicle($state, $leave_chron);
        $_archive_settler_life($state, $s, $leave_reason);
        $v = method(at(at($state, "folio"), "visitors"), "get", $name);
        if (truth($v)) {
          $notes_joined = method(" ", "join", method($v, "get", "notes", []));
          if (
            truth(
              and(
                () => !inside("收留", $notes_joined),
                () => !inside("留下", $notes_joined),
              ),
            )
          ) {
            $v["count"] = 0;
          }
        }
        $leave_count = method($state, "setdefault", "settler_leave_count", {});
        $leave_count[$name] = plus(method($leave_count, "get", $name, 0), 1);
        $total_leaves = $sum(method($leave_count, "values"));
        if (truth($total_leaves >= 1)) {
          $_unlock($state, $events, "后会有期");
        }
        if (truth($total_leaves >= 3)) {
          $_unlock($state, $events, "留不住的");
        }
        $ach = method($SETTLER_LEAVE_ACHIEVEMENTS, "get", $name);
        if (
          truth(
            and(
              () => $ach,
              () => at($leave_count, $name) >= 3,
            ),
          )
        ) {
          $_unlock($state, $events, $ach);
        }
        $any_left = true;
      } else {
        method($survivors, "append", $s);
      }
    }
    if (
      truth(
        and(
          () => $any_left,
          () => eq($len($survivors), 0),
          () => method(at($state, "folio"), "get", "settlers"),
        ),
      )
    ) {
      $_unlock($state, $events, "空巢");
    }
    if (truth(inside($season, ["春", "夏"]))) {
      $breed_year = method($state, "setdefault", "breed_year", {});
      $current_year = floorDiv(at($state, "turn"), $YEAR_LEN);
      $species_present = $set();
      for ($s of iter($survivors)) {
        $_ensure_settler_id($state, $s);
        method($s, "setdefault", "parent_ids", []);
        method(
          $s,
          "setdefault",
          "legacy_kinship_unknown",
          and(
            () => eq(method($s, "get", "origin"), "born"),
            () => !truth(method($s, "get", "parent_ids")),
          ),
        );
        method($species_present, "add", at($s, "name"));
      }
      for ($name of iter($sorted($species_present))) {
        if (truth(eq(method($breed_year, "get", $name), $current_year))) {
          continue;
        }
        $cap = method(
          method($SETTLER_TYPES, "get", $name, {}),
          "get",
          "max_count",
          99,
        );
        $total = $sum(
          (function* (): Generator<any> {
            for (const $s of iter($survivors))
              if (truth(eq(method($s, "get", "name"), $name))) yield 1;
          })(),
        );
        if (truth($total >= $cap)) {
          continue;
        }
        $pairs = $_compatible_settler_pairs($survivors, $name, true);
        if (
          truth(
            and(
              () => $pairs,
              () => method($r, "chance", 0.05),
            ),
          )
        ) {
          [$first, $second] = at(
            $pairs,
            method($r, "randint", 0, $len($pairs) - 1),
          );
          $child = $_new_settler_dict($name, true, $state, "born", undefined, [
            at($first, "settler_id"),
            at($second, "settler_id"),
          ]);
          method($survivors, "append", $child);
          $breed_year[$name] = $current_year;
          $bred = method($SETTLER_BREED, "get", $name);
          if (truth($bred)) {
            method(
              $events,
              "append",
              plus("settler_birth:", $_pick($r, $bred)),
            );
          }
          $_chronicle($state, mod($SETTLER_BREED_CHRON, $name));
          $_unlock($state, $events, "池塘二代");
        }
      }
    }
    $state["settlers"] = $survivors;
    $_settler_interactions($state, $events, $r);
  }
  // engine.py:5571
  function $_choice_prompt($pc: any): any {
    let $c: any;
    let $opts: any;
    $c = at($pc, "choices");
    $opts = method(
      " 或 ",
      "join",
      (function* (): Generator<any> {
        for (const [$i, $lab] of iter($enumerate($c)))
          yield mod("choose %d (%s)", [plus($i, 1), $lab]);
      })(),
    );
    return mod("%s\n请输入 %s", [at($pc, "desc"), $opts]);
  }
  // engine.py:5577
  function $_parse_choice($args: any, $choices: any): any {
    let $c: any;
    let $i: any;
    let $m: any;
    let $s: any;
    $s = truth($args)
      ? method(
          method(
            "",
            "join",
            (function* (): Generator<any> {
              for (const $a of iter($args)) yield method($a, "strip");
            })(),
          ),
          "strip",
        )
      : "";
    if (truth(!truth($s))) {
      return null;
    }
    $m = regex("match", "^([0-9]+)$", $s);
    if (truth($m)) {
      $i = $int(method($m, "group", 1));
      return truth(1 <= $i && $i <= $len($choices)) ? $i : null;
    }
    for ([$i, $c] of iter($enumerate($choices, 1))) {
      if (
        truth(
          or(
            () => eq($s, $c),
            () => method($c, "startswith", $s),
            () => inside($s, $c),
            () => eq(slice($c, null, 2, null), slice($s, null, 2, null)),
          ),
        )
      ) {
        return $i;
      }
    }
    return null;
  }
  // engine.py:5592
  function $_choice_ready($state: any, $key: any): any {
    let $cds: any;
    let $req: any;
    let $spec: any;
    $spec = at($CHOICE_EVENTS, $key);
    $cds = method($state, "get", "choice_cooldowns", {});
    if (
      truth(
        at($state, "turn") - method($cds, "get", "__any__", -9999) <
          $CHOICE_GLOBAL_COOLDOWN,
      )
    ) {
      return false;
    }
    if (
      truth(
        at($state, "turn") - method($cds, "get", $key, -9999) <
          $CHOICE_COOLDOWN,
      )
    ) {
      return false;
    }
    $req = or(
      () => method($spec, "get", "requires"),
      () => [],
    );
    if (
      truth(
        and(
          () => $req,
          () =>
            !truth(
              $any(
                (function* (): Generator<any> {
                  for (const $n of iter($req))
                    yield method(at($state, "populations"), "get", $n, 0) >= 1;
                })(),
              ),
            ),
        ),
      )
    ) {
      return false;
    }
    return true;
  }
  $_CN_DIGITS = "零一二三四五六七八九";
  // engine.py:5611
  function $_cn_num($n: any): any {
    let $ones: any;
    let $s: any;
    let $tens: any;
    $n = $int($n);
    if (
      truth(
        or(
          () => $n < 0,
          () => $n > 99,
        ),
      )
    ) {
      return $str($n);
    }
    if (truth($n < 10)) {
      return at($_CN_DIGITS, $n);
    }
    [$tens, $ones] = $divmod($n, 10);
    $s = plus(truth(eq($tens, 1)) ? "" : at($_CN_DIGITS, $tens), "十");
    if (truth($ones)) {
      $s = plus($s, at($_CN_DIGITS, $ones));
    }
    return $s;
  }
  // engine.py:5625
  function $_trigger_choice(
    $state: any,
    $events: any,
    $key: any,
    $desc_override: any = null,
    $visit_folio_key: any = null,
  ): any {
    let $desc: any;
    let $present: any;
    let $spec: any;
    $spec = at($CHOICE_EVENTS, $key);
    $desc = or(
      () => $desc_override,
      () => method($spec, "get", "desc"),
    );
    if (
      truth(
        and(
          () => $desc_override == null,
          () => method($spec, "get", "desc_tmpl"),
          () => method($spec, "get", "requires"),
        ),
      )
    ) {
      $present = Array.from(
        (function* (): Generator<any> {
          for (const $n of iter(at($spec, "requires")))
            if (truth(method(at($state, "populations"), "get", $n, 0) >= 1))
              yield $n;
        })(),
      );
      if (truth($present)) {
        $desc = mod(at($spec, "desc_tmpl"), method("和", "join", $present));
      }
    }
    if (
      truth(
        and(
          () => $desc_override == null,
          () => method($spec, "get", "desc_pool"),
        ),
      )
    ) {
      $desc = $_pick_t($state, at($spec, "desc_pool"));
    }
    $state["pending_choice"] = {
      ["event"]: $key,
      ["desc"]: $desc,
      ["choices"]: $list(at($spec, "choices")),
    };
    if (truth($visit_folio_key)) {
      at($state, "pending_choice")["visit_folio_key"] = $visit_folio_key;
    }
    method($state, "setdefault", "choice_cooldowns", {})[$key] = at(
      $state,
      "turn",
    );
    method($events, "append", plus("choice:", $desc));
    return true;
  }
  // engine.py:5652
  function $_expel_turtle_effect($state: any, $events: any, $side: any): any {
    let $delay: any;
    let $f: any;
    let $key: any;
    let $msg: any;
    let $total: any;
    $f = at($state, "flags");
    $key = truth(eq($side, "human")) ? "human_expel_count" : "ai_expel_count";
    $f[$key] = plus(method($f, "get", $key, 0), 1);
    $total = plus(
      method($f, "get", "ai_expel_count", 0),
      method($f, "get", "human_expel_count", 0),
    );
    if (truth($total >= 2)) {
      $f["brazilian_turtle"] = "gone";
      $_unlock($state, $events, "驱逐者");
      $msg = $_pick_t($state, at(at($DISASTER_TEXT, "巴西龟入侵"), "gone"));
      $_chronicle($state, at(at($DISASTER_TEXT, "巴西龟入侵"), "chronicle"));
    } else {
      $f["brazilian_turtle"] = "expelled_once";
      $delay = plus(1, mod(at($state, "turn"), 3));
      $f["brazilian_turtle_return_day"] = plus(at($state, "turn"), $delay);
      $msg = $_pick_t($state, at(at($DISASTER_TEXT, "巴西龟入侵"), "fail"));
    }
    return $msg;
  }
  // engine.py:5676
  function $_resolve_choice(
    $state: any,
    $pc: any,
    $idx: any,
    $events: any,
  ): any {
    let $apple: any;
    let $arrival_mode: any;
    let $book: any;
    let $chosen: any;
    let $cover: any;
    let $env: any;
    let $folio_key: any;
    let $had_algae: any;
    let $hy: any;
    let $key: any;
    let $loss: any;
    let $msg: any;
    let $note: any;
    let $outbreak_cover: any;
    let $parts: any;
    let $pop: any;
    let $rec: any;
    let $record_title: any;
    let $remaining: any;
    let $scale: any;
    let $species: any;
    let $targets: any;
    let $title: any;
    let $tstr: any;
    let $v: any;
    $pop = at($state, "populations");
    $env = at($state, "env");
    $key = at($pc, "event");
    $chosen = at(at($pc, "choices"), $idx - 1);
    $title = at(at($CHOICE_EVENTS, $key), "title");
    if (truth(eq($key, "蛇"))) {
      $targets = Array.from(
        (function* (): Generator<any> {
          for (const $n of iter(["青蛙", "田鼠"]))
            if (truth(method($pop, "get", $n, 0) >= 1)) yield $n;
        })(),
      );
      $tstr = truth($targets) ? method("和", "join", $targets) : "岸边的小动物";
      if (truth(eq($idx, 1))) {
        $msg = mod("你拍起一片水花，水蛇扭身潜入深处，%s安全了。", $tstr);
      } else {
        if (truth(eq($idx, 3))) {
          $arrival_mode = $_settler_arrival_mode($state, "水蛇");
          $_add_settler($state, "水蛇", $events);
          $msg = or(
            () => $_settler_settle_text($state, $arrival_mode, "水蛇"),
            () =>
              "你决定保持距离。水蛇继续盘在芦苇间，偶尔滑入水中，带起一道细长的波纹。它成了池塘里最安静的住客。",
          );
        } else {
          $pop["青蛙"] = $max(0.0, at($pop, "青蛙") - 1);
          $pop["田鼠"] = $max(0.0, at($pop, "田鼠") - 1);
          $msg = mod("水蛇慢慢游开，水面恢复平静，%s少了几只。", $tstr);
        }
      }
    } else {
      if (truth(eq($key, "苍鹭"))) {
        $_chain_set($state, "heron_hide", 2);
        if (truth(eq($idx, 1))) {
          $msg = "你扬起手，苍鹭振翅而起，浅水里的鱼影散而复聚。";
        } else {
          $pop["鲫鱼"] = $max(0.0, at($pop, "鲫鱼") - 4);
          $msg = "长喙一刺，水花溅起，苍鹭衔着银亮的鲫鱼，飞入远处天光里。";
        }
      } else {
        if (truth(eq($key, "流浪乌龟"))) {
          if (truth(eq($idx, 1))) {
            $arrival_mode = $_settler_arrival_mode($state, "流浪乌龟");
            $_add_settler($state, "流浪乌龟", $events);
            at($state, "flags")["turtle_resident"] = true;
            $_unlock($state, $events, "不速之客");
            $msg = or(
              () => $_settler_settle_text($state, $arrival_mode, "流浪乌龟"),
              () => "你收留了它。乌龟踏入浅水，壳没入光影交界的绿里。",
            );
          } else {
            $msg = "乌龟在岸边停了一会儿，然后转身，消失在草丛深处。";
          }
        } else {
          if (truth(eq($key, "水獭"))) {
            if (truth(eq($idx, 1))) {
              $env["turbidity"] = $_clamp(
                plus(at($env, "turbidity"), 0.15),
                0,
                1,
              );
              $pop["鲫鱼"] = times(at($pop, "鲫鱼"), 0.85);
              $msg =
                "你试图挽留，水獭却搅起一团浑水，叼走几条鱼，然后顺流而去。";
            } else {
              $pop["鲫鱼"] = times(at($pop, "鲫鱼"), 0.5);
              $pop["鲤鱼"] = times(at($pop, "鲤鱼"), 0.6);
              $msg =
                "水獭住了几日，鱼群的银光稀疏下来。某天清晨，水面空空的，它走了。";
            }
          } else {
            if (truth(eq($key, "暴雨"))) {
              $_start_weather($state, "暴雨", eq($idx, 1));
              $_mark_counted_disaster($state, "暴雨", "持续天气灾害");
              if (truth(eq($idx, 1))) {
                $msg =
                  "你加固了堤岸。雨点开始砸下来，但岸沿挡住了大半，应该不会浑得太久。";
              } else {
                $msg =
                  "你没有动手。云层压下来，豆大的雨点劈头盖脸地砸进了池塘。";
              }
              if (truth(at($env, "detritus") > 40)) {
                $_chain_set($state, "waterbloom_x2", 5);
              }
              $_chain_set($state, "crab_maybe", 1);
            } else {
              if (truth(eq($key, "干旱"))) {
                at($state, "flags")["experienced_drought"] = true;
                if (truth(eq($idx, 1))) {
                  $_start_weather($state, "下雨", false);
                  $msg =
                    "雨落了下来。细细的雨丝打在干裂的泥岸上，池塘一点点喝饱，水线开始回升。";
                } else {
                  $_start_weather($state, "干旱", false);
                  $_mark_counted_disaster($state, "干旱", "持续天气灾害");
                  $msg =
                    "你选择静观其变。日光一天天晒着，水线开始一点点往下退。";
                }
              } else {
                if (truth(eq($key, "热浪"))) {
                  $_start_weather($state, "热浪", eq($idx, 1));
                  $_mark_counted_disaster($state, "热浪", "持续天气灾害");
                  if (truth(eq($idx, 1))) {
                    $msg =
                      "你撑起一片阴凉，挡开一些烫人的光。但闷热还压在水面上，散不开。";
                  } else {
                    $msg =
                      "你决定硬扛过去。热空气沉沉地压着池塘，水面一丝风也没有。";
                  }
                } else {
                  if (truth(eq($key, "白鹭"))) {
                    if (truth(eq($idx, 1))) {
                      $msg =
                        "你扬起手臂，白鹭展翅而起，修长的身影划过水面，飞远了。";
                    } else {
                      $parts = [];
                      if (truth(method($pop, "get", "河蚌", 0) >= 1)) {
                        $pop["河蚌"] = $max(
                          0.0,
                          method($pop, "get", "河蚌", 0) - 1,
                        );
                        method($parts, "append", "翻出一只河蚌");
                      }
                      if (truth(method($pop, "get", "泥鳅", 0) >= 1)) {
                        $loss = $min(2, $int(method($pop, "get", "泥鳅", 0)));
                        $pop["泥鳅"] = $max(
                          0.0,
                          method($pop, "get", "泥鳅", 0) - $loss,
                        );
                        method($parts, "append", mod("叼走%d条泥鳅", $loss));
                      }
                      if (truth($parts)) {
                        $msg = mod(
                          "白鹭从容地%s，在浅水里留下一串清晰的爪印。",
                          method("，又", "join", $parts),
                        );
                      } else {
                        $msg =
                          "白鹭在浅水里翻找了很久，什么也没找到，最终展开白翅飞远了。";
                      }
                    }
                  } else {
                    if (truth(eq($key, "洪水"))) {
                      if (truth(eq($idx, 1))) {
                        $msg =
                          "你加固了堤岸，洪水被挡在外面。池塘保住了，但也拒绝了河水带来的新生命。";
                      } else {
                        $_start_weather($state, "洪水", false);
                        $_mark_counted_disaster($state, "洪水", "持续天气灾害");
                        $pop["河蚌"] = times(at($pop, "河蚌"), 0.7);
                        $msg =
                          "你打开了池塘的边界。浑浊的洪水裹着泥沙、断枝灌了进来，还有意想不到的来客。";
                        $_chain_set($state, "crab_incoming", 3);
                      }
                    } else {
                      if (truth(eq($key, "水华"))) {
                        at($state, "flags")["water_bloom_done"] = true;
                        $_unlock($state, $events, "水华危机");
                        if (truth(eq($idx, 1))) {
                          $had_algae = method($pop, "get", "水藻", 0) >= 1;
                          $pop["水藻"] = times(at($pop, "水藻"), 0.4);
                          $pop["水蚤"] = times(at($pop, "水蚤"), 0.6);
                          $env["dissolved_oxygen"] = $max(
                            0.0,
                            plus(at($env, "dissolved_oxygen"), 1),
                          );
                          $env["nutrients"] = times(at($env, "nutrients"), 0.7);
                          if (truth($had_algae)) {
                            $msg =
                              "你捞走大片绿藻，水面重新见了光。但清理带走了不少微小的生命。";
                          } else {
                            $msg = "你清理了水面的黏稠物质，水面重新见了光。";
                          }
                        } else {
                          $env["dissolved_oxygen"] = $max(
                            0.0,
                            at($env, "dissolved_oxygen") - 2,
                          );
                          $msg =
                            "你没有动手。几天后，浮萍和睡莲的叶开始挤压绿藻的空间，水面慢慢被撕开几道缝隙。";
                        }
                      } else {
                        if (truth(eq($key, "螃蟹"))) {
                          if (truth(eq($idx, 1))) {
                            $arrival_mode = $_settler_arrival_mode(
                              $state,
                              "螃蟹",
                            );
                            $_add_settler($state, "螃蟹", $events);
                            $msg = or(
                              () =>
                                $_settler_settle_text(
                                  $state,
                                  $arrival_mode,
                                  "螃蟹",
                                ),
                              () =>
                                "你收留了这只螃蟹。它横着爬进池塘，钳子夹住一块石头，在底下安了家。",
                            );
                          } else {
                            $msg =
                              "螃蟹在岸边转了两圈，又横着爬回了浑水里，不见了。";
                          }
                        } else {
                          if (truth(eq($key, "野鸭"))) {
                            if (truth(eq($idx, 1))) {
                              $arrival_mode = $_settler_arrival_mode(
                                $state,
                                "野鸭",
                              );
                              $_add_settler($state, "野鸭", $events);
                              $msg = or(
                                () =>
                                  $_settler_settle_text(
                                    $state,
                                    $arrival_mode,
                                    "野鸭",
                                  ),
                                () =>
                                  "你欢迎了这只野鸭。它在芦苇丛边停下，开始把水面当成自己的领地。",
                              );
                            } else {
                              $msg =
                                "你没有挽留。野鸭在池塘歇了一夜，天刚亮就起飞了，翅膀扇动的声音很久才散。";
                            }
                          } else {
                            if (truth(eq($key, "翠鸟定居"))) {
                              if (truth(eq($idx, 1))) {
                                $arrival_mode = $_settler_arrival_mode(
                                  $state,
                                  "翠鸟",
                                );
                                $_add_settler($state, "翠鸟", $events);
                                $msg = or(
                                  () =>
                                    $_settler_settle_text(
                                      $state,
                                      $arrival_mode,
                                      "翠鸟",
                                    ),
                                  () =>
                                    "你默许了。翠鸟衔来第一根细枝，搭在枯枝的弯处。从此池塘多了一道蓝影，不只是过客。",
                                );
                              } else {
                                $msg =
                                  "你没有出声。翠鸟在枝头停了一会儿，最终飞走了，落在远处另一片水域。";
                              }
                            } else {
                              if (truth(eq($key, "苍鹭定居"))) {
                                if (truth(eq($idx, 1))) {
                                  $arrival_mode = $_settler_arrival_mode(
                                    $state,
                                    "苍鹭",
                                  );
                                  $_add_settler($state, "苍鹭", $events);
                                  $msg = or(
                                    () =>
                                      $_settler_settle_text(
                                        $state,
                                        $arrival_mode,
                                        "苍鹭",
                                      ),
                                    () =>
                                      "你欢迎了它。苍鹭继续衔枝，在岸边搭起一个粗糙的巢。它成了池塘最从容的住客。",
                                  );
                                } else {
                                  $msg =
                                    "你扬起手，苍鹭展开宽大的翅膀退后两步，看了你一眼，最终放弃了枯枝，飞远了。";
                                }
                              } else {
                                if (truth(eq($key, "巴西龟入侵"))) {
                                  if (truth(eq($idx, 1))) {
                                    $msg = $_expel_turtle_effect(
                                      $state,
                                      $events,
                                      "ai",
                                    );
                                  } else {
                                    $msg =
                                      "你没有动手。那只龟继续伏在石头上，等水面安静下来。";
                                  }
                                } else {
                                  if (truth(eq($key, "福寿螺入侵"))) {
                                    if (truth(eq($idx, 1))) {
                                      $arrival_mode = $_settler_arrival_mode(
                                        $state,
                                        "螃蟹",
                                      );
                                      if (
                                        truth(
                                          $_can_invite_settler($state, "螃蟹"),
                                        )
                                      ) {
                                        $_add_settler($state, "螃蟹", $events);
                                      }
                                      $apple = method(
                                        at($state, "flags"),
                                        "get",
                                        "apple_snail",
                                      );
                                      $remaining = truth(
                                        instance($apple, "dict"),
                                      )
                                        ? method($apple, "get", "count", 12)
                                        : 12;
                                      at($state, "flags")["apple_snail"] = {
                                        ["status"]: "clearing",
                                        ["count"]: $remaining,
                                        ["human_helped"]: $bool(
                                          and(
                                            () => instance($apple, "dict"),
                                            () =>
                                              method(
                                                $apple,
                                                "get",
                                                "human_helped",
                                              ),
                                          ),
                                        ),
                                      };
                                      $msg = or(
                                        () =>
                                          $_settler_settle_text(
                                            $state,
                                            $arrival_mode,
                                            "螃蟹",
                                          ),
                                        () =>
                                          $_pick_t(
                                            $state,
                                            at(
                                              at($DISASTER_TEXT, "福寿螺入侵"),
                                              "crab",
                                            ),
                                          ),
                                      );
                                    } else {
                                      at($state, "flags")["apple_snail"] =
                                        "gone";
                                      $env["detritus"] = plus(
                                        at($env, "detritus"),
                                        10,
                                      );
                                      $msg = plus(
                                        $_pick_t(
                                          $state,
                                          at(
                                            at($DISASTER_TEXT, "福寿螺入侵"),
                                            "hand",
                                          ),
                                        ),
                                        " 剩下的螺一只也没留。",
                                      );
                                      $_chronicle(
                                        $state,
                                        at(
                                          at($DISASTER_TEXT, "福寿螺入侵"),
                                          "chronicle",
                                        ),
                                      );
                                    }
                                  } else {
                                    if (truth(eq($key, "水葫芦飘入"))) {
                                      if (truth(eq($idx, 1))) {
                                        $hy = method(
                                          at($state, "flags"),
                                          "get",
                                          "water_hyacinth",
                                        );
                                        $cover = truth(instance($hy, "dict"))
                                          ? method($hy, "get", "cover", 0.0)
                                          : 0.0;
                                        $outbreak_cover = truth(
                                          instance($hy, "dict"),
                                        )
                                          ? method(
                                              $hy,
                                              "get",
                                              "outbreak_cover",
                                              $cover,
                                            )
                                          : $cover;
                                        $scale = $max(
                                          0.0,
                                          $cover / $max($outbreak_cover, 1e-9),
                                        );
                                        at($state, "flags")["water_hyacinth"] =
                                          null;
                                        $env["turbidity"] = $_clamp(
                                          plus(
                                            at($env, "turbidity"),
                                            times(0.15, $scale),
                                          ),
                                          0.0,
                                          1.0,
                                        );
                                        $env["detritus"] = plus(
                                          at($env, "detritus"),
                                          times(5, $scale),
                                        );
                                        $pop["浮萍"] = times(
                                          at($pop, "浮萍"),
                                          $max(0.0, 1.0 - times(0.1, $scale)),
                                        );
                                        $pop["田螺"] = times(
                                          at($pop, "田螺"),
                                          $max(0.0, 1.0 - times(0.3, $scale)),
                                        );
                                        $pop["水黾"] = times(
                                          at($pop, "水黾"),
                                          $max(0.0, 1.0 - times(0.3, $scale)),
                                        );
                                        $msg = $_pick_t(
                                          $state,
                                          at(
                                            at($DISASTER_TEXT, "水葫芦飘入"),
                                            "remove",
                                          ),
                                        );
                                        $_chronicle(
                                          $state,
                                          at(
                                            at($DISASTER_TEXT, "水葫芦飘入"),
                                            "chronicle",
                                          ),
                                        );
                                      } else {
                                        $msg =
                                          "你暂时没有拔。它贴着岸边浮着，根须慢慢垂进水里。";
                                      }
                                    } else {
                                      $msg = "水面重新静下来。";
                                    }
                                  }
                                }
                              }
                            }
                          }
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
    $book = truth(inside($key, ["暴雨", "干旱", "热浪", "洪水", "水华"]))
      ? "events"
      : "visitors";
    if (truth(inside($key, ["巴西龟入侵", "福寿螺入侵", "水葫芦飘入"]))) {
      $book = "disasters";
    }
    [$folio_key, $record_title] = [$key, $title];
    if (
      truth(
        and(
          () => inside($key, ["翠鸟定居", "苍鹭定居"]),
          () => !eq($idx, 1),
        ),
      )
    ) {
      $species = slice($key, null, -2, null);
      $folio_key = $record_title = plus($species, "离开");
      $v = method(at(at($state, "folio"), "visitors"), "get", $species);
      if (truth($v)) {
        $v["count"] = 0;
      }
    }
    if (truth(eq($book, "disasters"))) {
      $rec = method(
        method(at($state, "folio"), "setdefault", "disasters", {}),
        "setdefault",
        $folio_key,
        {
          ["count"]: 0,
          ["first_day"]: at($state, "turn"),
          ["days"]: [],
          ["notes"]: [],
        },
      );
      $note = mod("你选择「%s」", $chosen);
      if (truth(!inside($note, method($rec, "setdefault", "notes", [])))) {
        method(at($rec, "notes"), "append", $note);
      }
    } else {
      $note = mod("你选择「%s」", $chosen);
      if (truth(eq(method($pc, "get", "visit_folio_key"), $folio_key))) {
        $_folio_note($state, $book, $folio_key, $note);
      } else {
        $_folio_bump($state, $book, $folio_key, $note);
      }
    }
    $_chronicle($state, mod("%s —— 你选择「%s」", [$record_title, $chosen]));
    method($state, "setdefault", "choice_cooldowns", {})["__any__"] = at(
      $state,
      "turn",
    );
    $_calm_rat_plague($state, $events);
    return $msg;
  }
  // engine.py:5912
  function $_random_events(
    $state: any,
    $events: any,
    $r: any,
    $season: any,
  ): any {
    let $bact: any;
    let $bact_state: any;
    let $bat_p: any;
    let $bite: any;
    let $bloom_hit: any;
    let $bloom_x2: any;
    let $can_counted: any;
    let $deer_p: any;
    let $desc: any;
    let $dfl_adult: any;
    let $dfl_state: any;
    let $duck_p: any;
    let $env: any;
    let $flags: any;
    let $has_algae: any;
    let $loss: any;
    let $mosq: any;
    let $mosq_state: any;
    let $no_weather: any;
    let $pop: any;
    let $prev_bact: any;
    let $prev_dfl: any;
    let $prev_mosq: any;
    let $snake_ok: any;
    let $suppress_choice: any;
    let $visit_count: any;
    let $year: any;
    $pop = at($state, "populations");
    $env = at($state, "env");
    $suppress_choice = $bool(method($state, "get", "pending_choice"));
    // engine.py:5922
    function $vis($p: any): any {
      return method($r, "chance", $p);
    }
    // engine.py:5925
    function $can_choose(): any {
      return and(
        () => !truth($suppress_choice),
        () => !truth(method($state, "get", "pending_choice")),
      );
    }
    // engine.py:5928
    function $vcount($name: any): any {
      return method(
        method(at(at($state, "folio"), "visitors"), "get", $name, {}),
        "get",
        "count",
        0,
      );
    }
    if (
      truth(
        and(
          () =>
            eq(
              method(at($state, "flags"), "get", "brazilian_turtle"),
              "expelled_once",
            ),
          () =>
            at($state, "turn") >=
            method(
              at($state, "flags"),
              "get",
              "brazilian_turtle_return_day",
              10 ** 9,
            ),
          () => !truth(method($state, "get", "active_weather")),
          () => !truth($_active_invasion($state)),
          () => $can_choose(),
          () => $_can_start_counted_disaster($state),
        ),
      )
    ) {
      $_trigger_brazilian_turtle($state, $events);
      return null;
    }
    if (
      truth(
        and(
          () => $_chain_active($state, "crab_incoming"),
          () => $_can_invite_settler($state, "螃蟹"),
          () => $can_choose(),
          () => $_choice_ready($state, "螃蟹"),
        ),
      )
    ) {
      $_folio_bump($state, "visitors", "螃蟹", "洪水后横入");
      $_trigger_choice(
        $state,
        $events,
        "螃蟹",
        $_pair_desc($state, "螃蟹", "螃蟹"),
        "螃蟹",
      );
      method(at($state, "chain"), "pop", "crab_incoming", null);
    }
    if (truth($_chain_active($state, "crab_maybe"))) {
      method(at($state, "chain"), "pop", "crab_maybe", null);
      if (
        truth(
          and(
            () => $vis(0.15),
            () => $_can_invite_settler($state, "螃蟹"),
            () => $can_choose(),
            () => $_choice_ready($state, "螃蟹"),
          ),
        )
      ) {
        $_folio_bump($state, "visitors", "螃蟹", "暴雨后横入");
        $_trigger_choice(
          $state,
          $events,
          "螃蟹",
          $_pair_desc($state, "螃蟹", "螃蟹"),
          "螃蟹",
        );
      }
    }
    if (
      truth(
        and(
          () => $_can_invite_settler($state, "翠鸟"),
          () => $vis(0.08),
        ),
      )
    ) {
      $loss = method($r, "randint", 1, 3);
      if (
        truth(
          and(
            () => $vcount("翠鸟") >= 5,
            () => $can_choose(),
            () => $_choice_ready($state, "翠鸟定居"),
          ),
        )
      ) {
        $visit_count = $_folio_bump(
          $state,
          "visitors",
          "翠鸟",
          "停在枯枝上打量",
        );
        $desc = mod(
          "这是翠鸟第%s次停在那根枯枝上了。今天它没有急着俯冲，而是歪着头，打量着枝杈间的位置。",
          $_cn_num($visit_count),
        );
        $desc = $_pair_desc($state, "翠鸟定居", "翠鸟", $desc);
        $_trigger_choice($state, $events, "翠鸟定居", $desc);
      } else {
        if (truth(method($pop, "get", "鳑鲏", 0) >= 1)) {
          $loss = $min($loss, $int(method($pop, "get", "鳑鲏", 0)));
          $pop["鳑鲏"] = $max(0.0, at($pop, "鳑鲏") - $loss);
          method(
            $events,
            "append",
            mod(
              "visitor:一道翠蓝色的影子俯冲而下，水面溅起碎光。%d 条鳑鲏不见了。",
              $loss,
            ),
          );
          $_folio_bump($state, "visitors", "翠鸟", "掠食鳑鲏");
        } else {
          if (truth(method($pop, "get", "鲫鱼", 0) >= 1)) {
            $pop["鲫鱼"] = $max(0.0, at($pop, "鲫鱼") - $loss);
            method(
              $events,
              "append",
              mod(
                "visitor:一道翠蓝色的影子俯冲而下，水面溅起碎光。%d 条鲫鱼不见了。",
                $loss,
              ),
            );
            $_folio_bump($state, "visitors", "翠鸟", "掠食鲫鱼");
          } else {
            method(
              $events,
              "append",
              plus("visitor:", $_pick_t($state, at($VISITOR_MISS, "翠鸟"))),
            );
            $_folio_bump($state, "visitors", "翠鸟", "扑空，水里无鱼");
          }
        }
      }
    }
    $bat_p = truth($_chain_active($state, "bat_x3")) ? 0.24 : 0.08;
    if (truth($vis($bat_p))) {
      $pop["蚊子"] = times(at($pop, "蚊子"), 0.9);
      $pop["蜻蜓成虫"] = times(at($pop, "蜻蜓成虫"), 0.95);
      method(
        $events,
        "append",
        "visitor:暮色里，翅膀划过水面，蚊蚋与蜻蜓的振翅声静了下来。",
      );
      $_folio_bump($state, "visitors", "蝙蝠群", "夜捕飞虫（蚊子-10%）");
    }
    if (truth($vis(0.08))) {
      if (truth(method($r, "chance", 0.3))) {
        if (
          truth(
            and(
              () => method($r, "chance", 0.5),
              () => at($pop, "鲫鱼") >= 1,
            ),
          )
        ) {
          $pop["鲫鱼"] = at($pop, "鲫鱼") - 1;
          method(
            $events,
            "append",
            "visitor:一只猫把爪子探入水中，捞起一条银光，随即隐没草丛。",
          );
        } else {
          if (truth(at($pop, "田鼠") >= 1)) {
            $pop["田鼠"] = at($pop, "田鼠") - 1;
            method($events, "append", "visitor:猫扑进芦苇丛，叼出一团灰影。");
          } else {
            method(
              $events,
              "append",
              plus("visitor:", $_pick_t($state, at($VISITOR_MISS, "流浪猫"))),
            );
          }
        }
      } else {
        method(
          $events,
          "append",
          "visitor:猫蹲了很久，爪子空落落地收回，转身走掉了。",
        );
      }
      $_folio_bump($state, "visitors", "流浪猫", "觊觎鱼和田鼠");
    }
    $snake_ok = !eq($season, "冬");
    if (
      truth(
        and(
          () => $snake_ok,
          () => $vis(0.03),
        ),
      )
    ) {
      method($r, "randint", 1, 2);
      if (
        truth(
          and(
            () => $_can_invite_settler($state, "水蛇"),
            () => $can_choose(),
            () => $_choice_ready($state, "蛇"),
          ),
        )
      ) {
        $_folio_bump($state, "visitors", "水蛇来访", "贴水而来");
        $_trigger_choice(
          $state,
          $events,
          "蛇",
          $_pair_desc($state, "蛇", "水蛇"),
          "水蛇来访",
        );
      }
    }
    if (truth($vis(0.03))) {
      if (truth(method($pop, "get", "水黾", 0) >= 1)) {
        $pop["水黾"] = $max(
          0.0,
          at($pop, "水黾") - method($r, "randint", 2, 3),
        );
      }
      method(
        $events,
        "append",
        "visitor:夜色里，一团刺球窸窸窣窣翻着落叶，找水边的小虫。",
      );
      $_folio_bump($state, "visitors", "刺猬", "捕食水黾");
    }
    if (truth($vis(0.03))) {
      $pop["田鼠"] = $max(0.0, at($pop, "田鼠") - method($r, "randint", 1, 2));
      method(
        $events,
        "append",
        "visitor:一道细长的影子追着田鼠窜过，芦苇剧烈摇晃。",
      );
      $_folio_bump($state, "visitors", "黄鼠狼", "捕食田鼠");
    }
    $deer_p = truth(eq($season, "秋")) ? 0.01 : 0.005;
    if (truth($vis($deer_p))) {
      $env["turbidity"] = $_clamp(plus(at($env, "turbidity"), 0.4), 0, 1);
      $pop["浮萍"] = times(at($pop, "浮萍"), 0.8);
      method(
        $events,
        "append",
        "visitor:鹿俯颈饮水，蹄子踩塌了岸边一块泥土，浑黄漫入水里。",
      );
      $_folio_bump($state, "visitors", "鹿", "踩塌岸边致水质浑浊");
    }
    if (
      truth(
        and(
          () => $_can_invite_settler($state, "苍鹭"),
          () => $vis(0.005),
        ),
      )
    ) {
      method($r, "randint", 3, 5);
      if (
        truth(
          and(
            () => $vcount("苍鹭") >= 3,
            () => $can_choose(),
            () => $_choice_ready($state, "苍鹭定居"),
          ),
        )
      ) {
        $visit_count = $_folio_bump(
          $state,
          "visitors",
          "苍鹭",
          "衔枝打量高草丛",
        );
        $desc = mod(
          "苍鹭第%s次来的时候没有捕鱼。它衔着一根枯枝，放在岸边的高草丛里。然后它又衔来第二根。",
          $_cn_num($visit_count),
        );
        $desc = $_pair_desc($state, "苍鹭定居", "苍鹭", $desc);
        $_trigger_choice($state, $events, "苍鹭定居", $desc);
      } else {
        if (
          truth(
            and(
              () => $can_choose(),
              () => $_choice_ready($state, "苍鹭"),
            ),
          )
        ) {
          $_folio_bump($state, "visitors", "苍鹭", "浅水伏击");
          $_trigger_choice($state, $events, "苍鹭", undefined, "苍鹭");
        }
      }
    }
    if (
      truth(
        and(
          () => $vis(0.005),
          () => $_can_invite_settler($state, "流浪乌龟"),
          () => $can_choose(),
          () => $_choice_ready($state, "流浪乌龟"),
        ),
      )
    ) {
      $_folio_bump($state, "visitors", "流浪乌龟来访", "池边探头");
      $_trigger_choice(
        $state,
        $events,
        "流浪乌龟",
        $_pair_desc($state, "流浪乌龟", "流浪乌龟"),
        "流浪乌龟来访",
      );
    }
    if (truth($vis(0.001))) {
      method(
        $events,
        "append",
        plus("legend:", $_pick_t($state, $FIREFLY_LEGEND_TEXT)),
      );
      $_folio_bump($state, "events", "萤火虫大爆发", "纯观赏奇景");
      $_chain_set($state, "bat_x3", 1);
      $_unlock($state, $events, "萤光之夜");
    }
    if (
      truth(
        and(
          () => $vis(0.001),
          () => $can_choose(),
          () => $_choice_ready($state, "水獭"),
        ),
      )
    ) {
      $_trigger_choice($state, $events, "水獭");
    }
    $duck_p = truth(inside($season, ["春", "秋"])) ? 0.002 : 0.001;
    if (truth($vis($duck_p))) {
      at($state, "flags")["duck_visits"] = plus(
        method(at($state, "flags"), "get", "duck_visits", 0),
        1,
      );
      if (
        truth(
          and(
            () => at(at($state, "flags"), "duck_visits") >= 3,
            () => $_can_invite_settler($state, "野鸭"),
            () => $can_choose(),
            () => $_choice_ready($state, "野鸭"),
          ),
        )
      ) {
        $_folio_bump($state, "visitors", "迁徙野鸭群", "落水寻巢");
        $_trigger_choice(
          $state,
          $events,
          "野鸭",
          $_pair_desc($state, "野鸭", "野鸭"),
          "迁徙野鸭群",
        );
      } else {
        $env["detritus"] = plus(at($env, "detritus"), 80);
        method(
          $events,
          "append",
          "legend:一群野鸭落在水面，翅膀收起，暗影沉入水里。天亮时它们飞走，留下一池浑浊。",
        );
        $_folio_bump($state, "visitors", "迁徙野鸭群", "粪便使碎屑激增");
      }
    }
    if (
      truth(
        and(
          () => eq($season, "夏"),
          () => method($pop, "get", "睡莲", 0) > 30,
        ),
      )
    ) {
      $year = floorDiv(at($state, "turn"), $YEAR_LEN);
      if (
        truth(!eq(method(at($state, "flags"), "get", "lily_bloom_year"), $year))
      ) {
        at($state, "flags")["lily_bloom_year"] = $year;
        method(
          $events,
          "append",
          plus("season:", $_season_text($state, "睡莲开花")),
        );
        $_unlock($state, $events, "睡莲花开");
      }
    }
    $no_weather = and(
      () => !truth(method($state, "get", "active_weather")),
      () => !truth($_active_invasion($state)),
    );
    $can_counted = $_can_start_counted_disaster($state);
    if (
      truth(
        and(
          () => $no_weather,
          () => $can_counted,
          () => eq($season, "夏"),
          () => $vis(0.03),
          () => $can_choose(),
          () => $_choice_ready($state, "暴雨"),
        ),
      )
    ) {
      $_trigger_choice($state, $events, "暴雨");
    }
    if (
      truth(
        and(
          () => $no_weather,
          () => $can_counted,
          () => inside($season, ["夏", "秋"]),
          () => $vis(0.02),
          () => $can_choose(),
          () => $_choice_ready($state, "干旱"),
        ),
      )
    ) {
      $_trigger_choice($state, $events, "干旱");
    }
    if (
      truth(
        and(
          () => $no_weather,
          () => $can_counted,
          () => eq($season, "夏"),
          () => $vis(0.01),
          () => $can_choose(),
          () => $_choice_ready($state, "热浪"),
        ),
      )
    ) {
      $_trigger_choice($state, $events, "热浪");
    }
    if (
      truth(
        and(
          () => $no_weather,
          () => $can_counted,
          () => eq($season, "冬"),
          () => $vis(0.03),
        ),
      )
    ) {
      $env["light"] = times(at($env, "light"), 0.3);
      $env["dissolved_oxygen"] = $max(0.0, at($env, "dissolved_oxygen") - 1.5);
      method(
        $events,
        "append",
        "disaster:冷空气骤然压下来，水面结成一片灰白，光再也透不下去。",
      );
      $_folio_bump($state, "events", "寒潮", "结冰阻断光照与气体交换");
      $_mark_counted_disaster($state, "寒潮", "瞬时天气灾害");
    }
    if (
      truth(
        and(
          () => $no_weather,
          () => $can_counted,
          () => !truth(method($state, "get", "pending_choice")),
        ),
      )
    ) {
      if (
        truth(
          and(
            () => inside($season, ["春", "夏", "秋"]),
            () =>
              inside(method(at($state, "flags"), "get", "brazilian_turtle"), [
                null,
                "expelled_once",
              ]),
            () => $vis(0.005),
            () => $can_choose(),
          ),
        )
      ) {
        $_trigger_brazilian_turtle($state, $events);
        return null;
      }
      if (
        truth(
          and(
            () => inside($season, ["春", "夏"]),
            () => !truth(method(at($state, "flags"), "get", "apple_snail")),
            () => $vis(0.005),
            () => $can_choose(),
          ),
        )
      ) {
        $_trigger_apple_snail($state, $events);
        return null;
      }
      if (
        truth(
          and(
            () => $_can_start_counted_disaster($state),
            () => inside($season, ["秋", "冬"]),
            () => $vis(0.005),
          ),
        )
      ) {
        $pop["鳑鲏"] = times(at($pop, "鳑鲏"), 0.6);
        $pop["泥鳅"] = times(at($pop, "泥鳅"), 0.7);
        $pop["鲫鱼"] = times(at($pop, "鲫鱼"), 0.8);
        $pop["草鱼"] = times(at($pop, "草鱼"), 0.9);
        method(
          $events,
          "append",
          plus(
            "disaster:",
            $_pick_t($state, at(at($DISASTER_TEXT, "鸬鹚群过境"), "start")),
          ),
        );
        method(
          $events,
          "append",
          plus(
            "disaster:",
            $_pick_t($state, at(at($DISASTER_TEXT, "鸬鹚群过境"), "after")),
          ),
        );
        $_mark_counted_disaster($state, "鸬鹚群过境", "鱼类骤减");
        $_chronicle($state, at(at($DISASTER_TEXT, "鸬鹚群过境"), "chronicle"));
      }
      if (
        truth(
          and(
            () => $_can_start_counted_disaster($state),
            () => eq($season, "春"),
            () => !truth(method(at($state, "flags"), "get", "water_hyacinth")),
            () => $vis(0.003),
          ),
        )
      ) {
        at($state, "flags")["water_hyacinth"] = {
          ["day"]: at($state, "turn"),
          ["cover"]: 0.04,
          ["outbreak_cover"]: 0.04,
          ["human_helped"]: false,
        };
        $_mark_counted_disaster($state, "水葫芦飘入", "外来水生植物");
      }
    }
    if (
      truth(
        and(
          () => !eq($season, "冬"),
          () => $vis(0.08),
        ),
      )
    ) {
      $bite = method($r, "randint", 1, 2);
      if (truth(method($pop, "get", "泥鳅", 0) >= 1)) {
        $pop["泥鳅"] = $max(0.0, at($pop, "泥鳅") - $bite);
        method(
          $events,
          "append",
          "visitor:一只池鹭踩着浮萍边缘，低头盯住水下。长喙一刺，一条泥鳅被叼了起来。",
        );
        $_folio_bump($state, "visitors", "池鹭", "捕食泥鳅");
      } else {
        method(
          $events,
          "append",
          plus("visitor:", $_pick_t($state, at($VISITOR_MISS, "池鹭"))),
        );
        $_folio_bump($state, "visitors", "池鹭", "扑空，无泥鳅");
      }
    }
    if (
      truth(
        and(
          () => inside($season, ["春", "夏"]),
          () => $vis(0.08),
        ),
      )
    ) {
      $pop["蚊子"] = times(at($pop, "蚊子"), 0.9);
      method(
        $events,
        "append",
        "visitor:几只燕子贴着水面掠过去，速度快得像几道黑线。蚊子少了一片。",
      );
      $_folio_bump($state, "visitors", "燕子", "捕食蚊子");
    }
    if (
      truth(
        and(
          () => !eq($season, "冬"),
          () =>
            or(
              () => method($pop, "get", "泥鳅", 0) >= 1,
              () => method($pop, "get", "河蚌", 0) >= 1,
            ),
          () => $vis(0.03),
          () => $can_choose(),
          () => $_choice_ready($state, "白鹭"),
        ),
      )
    ) {
      $_trigger_choice($state, $events, "白鹭");
    }
    if (
      truth(
        and(
          () => inside($season, ["冬", "春"]),
          () =>
            $vis(times(0.001, truth(eq($_weather($state), "雾")) ? 3.0 : 1.0)),
        ),
      )
    ) {
      method(
        $events,
        "append",
        "legend:薄雾中，一只仙鹤立在水边，长颈微曲，一动不动。水面映着它的倒影，像一幅不真实的水墨。片刻后，它展开翅，慢慢消失在雾里。",
      );
      $_folio_bump($state, "visitors", "仙鹤", "纯观赏奇景");
      $_unlock($state, $events, "仙鹤降临");
    }
    if (
      truth(
        and(
          () => inside($season, ["春", "秋"]),
          () => $vis(0.05),
        ),
      )
    ) {
      $_chain_set($state, "fog", 2);
      method(
        $events,
        "append",
        "weather:大雾笼罩了池塘。水面不见了，芦苇不见了，一切都化进灰白的模糊里。光线穿过浓雾，只剩下朦胧的暗影。",
      );
      $_folio_bump($state, "events", "大雾", "光照骤降两三天");
    }
    if (
      truth(
        and(
          () => $no_weather,
          () => $can_counted,
          () => eq($season, "夏"),
          () => $can_choose(),
          () => $vis(0.008),
        ),
      )
    ) {
      $_start_weather($state, "洪水", false);
      $_mark_counted_disaster($state, "洪水", "持续天气灾害");
      $pop["河蚌"] = times(at($pop, "河蚌"), 0.7);
      method(
        $events,
        "append",
        plus(
          "disaster:",
          $_pick_t(
            $state,
            method(at($CHOICE_EVENTS, "洪水"), "get", "desc_pool", [
              at(at($CHOICE_EVENTS, "洪水"), "desc"),
            ]),
          ),
        ),
      );
      $_folio_bump($state, "events", "洪水", "上游来水，持续 2-3 天");
      $_chain_set($state, "crab_incoming", 3);
    }
    $bloom_x2 = truth($_chain_active($state, "waterbloom_x2")) ? 2 : 1;
    $bloom_hit = false;
    $has_algae = method($pop, "get", "水藻", 0) >= 50;
    if (
      truth(
        and(
          () => $has_algae,
          () => $_chain_active($state, "heatwave"),
          () =>
            or(
              () => at($env, "nutrients") > 60,
              () => at($env, "detritus") > 50,
            ),
        ),
      )
    ) {
      $bloom_hit = or(
        () => $bloom_hit,
        () => $vis(times(0.3, $bloom_x2)),
      );
    }
    if (
      truth(
        and(
          () => $has_algae,
          () => eq($season, "夏"),
          () => at($env, "nutrients") > 120,
        ),
      )
    ) {
      $bloom_hit = or(
        () => $bloom_hit,
        () => $vis(times(0.15, $bloom_x2)),
      );
    }
    if (
      truth(
        and(
          () => $has_algae,
          () => method($pop, "get", "水藻", 0) > 800,
          () => at($env, "nutrients") > 80,
        ),
      )
    ) {
      $bloom_hit = or(
        () => $bloom_hit,
        () => $vis(times(0.2, $bloom_x2)),
      );
    }
    if (
      truth(
        and(
          () => $bloom_hit,
          () => $can_choose(),
          () => $_choice_ready($state, "水华"),
        ),
      )
    ) {
      $_trigger_choice($state, $events, "水华");
    }
    if (
      truth(
        and(
          () => $_can_start_counted_disaster($state),
          () => inside($season, ["春", "秋"]),
          () => $vis(0.002),
        ),
      )
    ) {
      $env["detritus"] = plus(at($env, "detritus"), 2);
      method(
        $events,
        "append",
        plus(
          "disaster:",
          $_pick_t($state, at(at($DISASTER_TEXT, "孩童投石"), "start")),
        ),
      );
      $_mark_counted_disaster($state, "孩童投石", "碎屑 +2");
    }
    $flags = at($state, "flags");
    $mosq = method($pop, "get", "蚊子", 0);
    $dfl_adult = method($pop, "get", "蜻蜓成虫", 0);
    $bact = method($pop, "get", "细菌", 0);
    $mosq_state = truth($mosq > 400)
      ? "high"
      : truth(0 < $mosq && $mosq < 30)
        ? "low"
        : "normal";
    $prev_mosq = method($flags, "get", "hint_mosquito_state", "normal");
    if (
      truth(
        and(
          () => !eq($mosq_state, "normal"),
          () => !eq($mosq_state, $prev_mosq),
        ),
      )
    ) {
      method(
        $events,
        "append",
        plus(
          "visitor_implicit:",
          $_pick_t($state, at($_HIDDEN_HINTS, plus("mosquito_", $mosq_state))),
        ),
      );
    }
    $flags["hint_mosquito_state"] = $mosq_state;
    $dfl_state = truth($dfl_adult > 50)
      ? "high"
      : truth(0 < $dfl_adult && $dfl_adult < 5)
        ? "low"
        : "normal";
    $prev_dfl = method($flags, "get", "hint_dragonfly_state", "normal");
    if (
      truth(
        and(
          () => !eq($dfl_state, "normal"),
          () => !eq($dfl_state, $prev_dfl),
        ),
      )
    ) {
      method(
        $events,
        "append",
        plus(
          "visitor_implicit:",
          $_pick_t($state, at($_HIDDEN_HINTS, plus("dragonfly_", $dfl_state))),
        ),
      );
    }
    $flags["hint_dragonfly_state"] = $dfl_state;
    $bact_state = truth($bact > 1500)
      ? "high"
      : truth(0 < $bact && $bact < 100)
        ? "low"
        : "normal";
    $prev_bact = method($flags, "get", "hint_bacteria_state", "normal");
    if (
      truth(
        and(
          () => !eq($bact_state, "normal"),
          () => !eq($bact_state, $prev_bact),
        ),
      )
    ) {
      method(
        $events,
        "append",
        plus(
          "visitor_implicit:",
          $_pick_t($state, at($_HIDDEN_HINTS, plus("bacteria_", $bact_state))),
        ),
      );
    }
    $flags["hint_bacteria_state"] = $bact_state;
  }
  $SEASONAL_ZERO = {
    ["蝌蚪"]: null,
    ["孑孓"]: null,
    ["睡莲"]: "冬",
    ["浮萍"]: "冬",
    ["水黾"]: "冬",
  };
  // engine.py:6225
  function $_is_seasonal_zero($state: any, $name: any): any {
    return and(
      () => inside($name, $SEASONAL_ZERO),
      () =>
        or(
          () => at($SEASONAL_ZERO, $name) == null,
          () => eq(at($SEASONAL_ZERO, $name), at($state, "season")),
        ),
    );
  }
  // engine.py:6231
  function $_detect_pause($state: any, $events: any): any {
    let $alerted: any;
    let $d: any;
    let $env: any;
    let $ev: any;
    let $name: any;
    let $pop: any;
    let $reasons: any;
    $pop = at($state, "populations");
    $env = at($state, "env");
    $reasons = [];
    for ($ev of iter($events)) {
      if (
        truth(
          or(
            () => method($ev, "startswith", "crisis:"),
            () => method($ev, "startswith", "disaster:"),
          ),
        )
      ) {
        method($reasons, "append", at(method($ev, "split", ":", 1), 1));
      }
    }
    $alerted = method($state, "setdefault", "extinct_alerted", []);
    for ($name of iter($RESIDENT_SPECIES)) {
      if (
        truth(
          and(
            () => inside($name, at($state, "seen")),
            () => !truth($_is_present($state, $name)),
          ),
        )
      ) {
        if (truth(!inside($name, $alerted))) {
          if (truth(!truth($_is_seasonal_zero($state, $name)))) {
            method($reasons, "append", mod("%s 数量归零", $name));
          }
          method($alerted, "append", $name);
        }
      } else {
        if (
          truth(
            and(
              () => inside($name, $alerted),
              () => $_is_present($state, $name),
            ),
          )
        ) {
          method($alerted, "remove", $name);
        }
      }
    }
    for ([$name, $d] of iter(
      method(method($state, "get", "diseases", {}), "items"),
    )) {
      if (truth(eq(method($d, "get", "elapsed"), 1))) {
        method(
          $reasons,
          "append",
          mod("%s 爆发疫病（前兆期，可 remove 降密度 / clean 降传播）", $name),
        );
      }
    }
    if (truth(at($env, "dissolved_oxygen") < 3.0)) {
      if (truth(!truth(method(at($state, "flags"), "get", "do_alerted")))) {
        method(
          $reasons,
          "append",
          mod("溶氧危机（%.1f mg/L）", at($env, "dissolved_oxygen")),
        );
        at($state, "flags")["do_alerted"] = true;
      }
    } else {
      if (truth(at($env, "dissolved_oxygen") >= 4.0)) {
        at($state, "flags")["do_alerted"] = false;
      }
    }
    if (truth($reasons)) {
      $state["pending_pause"] = method("；", "join", fromkeys($reasons));
    }
  }
  // engine.py:6266
  function $_update_score_tracking($state: any, $score: any): any {
    let $f: any;
    $f = at($state, "flags");
    $f["score_peak"] = $max(method($f, "get", "score_peak", 0), $score);
    if (truth($score >= 85)) {
      $f["score_ge85_streak"] = plus(
        method($f, "get", "score_ge85_streak", 0),
        1,
      );
    } else {
      $f["score_ge85_streak"] = 0;
    }
    if (
      truth(
        and(
          () => method($state, "get", "turn", 0) > 30,
          () => $score < 15,
        ),
      )
    ) {
      $f["score_lt15_streak"] = plus(
        method($f, "get", "score_lt15_streak", 0),
        1,
      );
    } else {
      $f["score_lt15_streak"] = 0;
    }
  }
  // engine.py:6280
  function $_check_achievements(
    $state: any,
    $events: any,
    $pond_score: any = null,
  ): any {
    let $f: any;
    let $pop: any;
    let $present: any;
    let $trophs: any;
    $pop = at($state, "populations");
    $f = at($state, "flags");
    $present = Array.from(
      (function* (): Generator<any> {
        for (const $n of iter($RESIDENT_SPECIES))
          if (truth(at($pop, $n) >= 1)) yield $n;
      })(),
    );
    if (truth($pond_score == null)) {
      $pond_score = at($_pond_score($state), 0);
    }
    if (
      truth(
        and(
          () =>
            $len(
              Array.from(
                (function* (): Generator<any> {
                  for (const $n of iter($RESIDENT_SPECIES))
                    if (truth(at($pop, $n) >= 1)) yield $n;
                })(),
              ),
            ) >= 1,
          () => at($state, "seen"),
        ),
      )
    ) {
      $_unlock($state, $events, "初生之池");
    }
    $trophs = $set(
      (function* (): Generator<any> {
        for (const $n of iter($present)) yield at(at($SPECIES, $n), "trophic");
      })(),
    );
    if (
      truth(
        and(
          () => inside("producer", $trophs),
          () =>
            or(
              () => inside("primary", $trophs),
              () => inside("secondary", $trophs),
            ),
          () =>
            or(
              () => inside("secondary", $trophs),
              () => inside("apex", $trophs),
            ),
        ),
      )
    ) {
      $_unlock($state, $events, "食物链初成");
    }
    if (truth(at($f, "days_no_extinction") >= 30)) {
      $_unlock($state, $events, "稳定生态");
    }
    if (truth($len($present) >= 8)) {
      $_unlock($state, $events, "生物多样性");
    }
    if (truth(at($pop, "鲤鱼") >= 5)) {
      $_unlock($state, $events, "大丰收");
    }
    if (truth(at($pop, "青蛙") >= 10)) {
      $_unlock($state, $events, "蛙鸣之夜");
    }
    if (truth(at($pop, "蚊子") >= 400)) {
      $_unlock($state, $events, "蚊灾");
    }
    if (truth(at(at($state, "env"), "dissolved_oxygen") < 1.5)) {
      $_unlock($state, $events, "第一次翻塘");
    }
    if (truth(at($state, "turn") >= $YEAR_LEN)) {
      $_unlock($state, $events, "四季轮回");
    }
    if (truth(at($f, "days_no_intervention") >= 100)) {
      $_unlock($state, $events, "造物主的耐心");
    }
    if (truth(method($f, "get", "garden_streak", 0) >= 30)) {
      $_unlock($state, $events, "水下花园");
    }
    if (
      truth(
        and(
          () => method($pop, "get", "泥鳅", 0) >= 1,
          () => method($pop, "get", "水蚯蚓", 0) >= 1,
          () => method($pop, "get", "河蚌", 0) >= 1,
        ),
      )
    ) {
      $_unlock($state, $events, "底栖王国");
    }
    if (truth($len($present) >= 15)) {
      $_unlock($state, $events, "共生之池");
    }
    if (truth($pond_score >= 60)) {
      $_unlock($state, $events, "小荷才露");
    }
    if (truth($pond_score >= 75)) {
      $_unlock($state, $events, "鱼跃鸢飞");
    }
    if (truth($pond_score >= 90)) {
      $_unlock($state, $events, "明镜止水");
    }
    if (truth(method($f, "get", "score_ge85_streak", 0) >= 30)) {
      $_unlock($state, $events, "水清鱼读月");
    }
    if (
      truth(
        and(
          () => at($state, "turn") > 30,
          () => $pond_score < 10,
        ),
      )
    ) {
      $_unlock($state, $events, "一潭死水");
    }
    if (
      truth(
        and(
          () => method($f, "get", "score_peak", 0) >= 70,
          () => $pond_score < 20,
        ),
      )
    ) {
      $_unlock($state, $events, "眼看他楼塌了");
    }
    if (truth(method($f, "get", "score_lt15_streak", 0) >= 15)) {
      $_unlock($state, $events, "破罐破摔");
    }
  }
  // engine.py:6334
  function $_year_chronicle_slice($state: any): any {
    let $e: any;
    let $lo: any;
    let $m: any;
    let $out: any;
    $lo = at($state, "turn") - $YEAR_LEN;
    $out = [];
    for ($e of iter(method($state, "get", "chronicle", []))) {
      $m = regex("search", "第(\\d+)天", $e);
      if (
        truth(
          and(
            () => $m,
            () =>
              $lo < $int(method($m, "group", 1)) &&
              $int(method($m, "group", 1)) <= at($state, "turn"),
          ),
        )
      ) {
        method($out, "append", $e);
      }
    }
    return $out;
  }
  // engine.py:6345
  function $_settler_life_name($life: any): any {
    let $name: any;
    let $nick: any;
    $nick = method($life, "get", "nickname");
    $name = method($life, "get", "name", "定居者");
    return truth($nick) ? mod("%s（%s）", [$nick, $name]) : $name;
  }
  // engine.py:6351
  function $_settler_leave_reason($reason: any): any {
    if (truth(inside($reason, ["food", "starve"]))) {
      return "因食物不足离开";
    }
    if (truth(inside($reason, ["old_age", "age"]))) {
      return "在年老后离去";
    }
    return "离开";
  }
  // engine.py:6359
  function $_settler_life_sentence(
    $life: any,
    $start_day: any,
    $end_day: any,
    $still_here: any = false,
  ): any {
    let $arrive: any;
    let $h: any;
    let $leave: any;
    let $name: any;
    let $parts: any;
    let $sleep: any;
    let $verb: any;
    let $wake: any;
    $name = $_settler_life_name($life);
    $arrive = method($life, "get", "arrive_day");
    $parts = [];
    if (
      truth(
        and(
          () => $arrive != null,
          () => $start_day <= $arrive && $arrive <= $end_day,
        ),
      )
    ) {
      $verb = truth(eq(method($life, "get", "origin"), "born"))
        ? "在池塘出生"
        : "来到池塘";
      method($parts, "append", mod("第%d天%s", [$arrive, $verb]));
    } else {
      if (
        truth(
          and(
            () => $arrive != null,
            () => $arrive < $start_day,
          ),
        )
      ) {
        method($parts, "append", "从上一年留到了这一年");
      }
    }
    for ($h of iter(
      slice(method($life, "get", "hibernations", []), -2, null, null),
    )) {
      $sleep = method($h, "get", "sleep");
      $wake = method($h, "get", "wake");
      if (
        truth(
          and(
            () => $sleep != null,
            () => $start_day <= $sleep && $sleep <= $end_day,
          ),
        )
      ) {
        method($parts, "append", mod("第%d天潜入淤泥冬眠", $sleep));
      }
      if (
        truth(
          and(
            () => $wake != null,
            () => $start_day <= $wake && $wake <= $end_day,
          ),
        )
      ) {
        method($parts, "append", mod("第%d天醒来", $wake));
      }
    }
    $leave = method($life, "get", "leave_day");
    if (truth($still_here)) {
      method($parts, "append", "年末仍在池塘");
    } else {
      if (
        truth(
          and(
            () => $leave != null,
            () => $start_day <= $leave && $leave <= $end_day,
          ),
        )
      ) {
        method(
          $parts,
          "append",
          mod("第%d天%s", [
            $leave,
            $_settler_leave_reason(method($life, "get", "reason")),
          ]),
        );
      }
    }
    if (truth(!truth($parts))) {
      return null;
    }
    return mod("%s：%s", [$name, method("，", "join", $parts)]);
  }
  // engine.py:6385
  function $_settler_year_lines(
    $state: any,
    $start_day: any,
    $end_day: any,
  ): any {
    let $cap: any;
    let $leave: any;
    let $life: any;
    let $lives: any;
    let $out: any;
    let $rec: any;
    let $s: any;
    let $sent: any;
    $lives = [];
    for ($rec of iter(
      method(
        method(method($state, "get", "folio", {}), "get", "settlers", {}),
        "values",
      ),
    )) {
      for ($life of iter(method($rec, "get", "residents", []))) {
        $leave = method($life, "get", "leave_day");
        if (
          truth(
            and(
              () => $leave != null,
              () => $start_day <= $leave && $leave <= $end_day,
            ),
          )
        ) {
          $sent = $_settler_life_sentence($life, $start_day, $end_day);
          if (truth($sent)) {
            method($lives, "append", $sent);
          }
        }
      }
    }
    for ($s of iter(method($state, "get", "settlers", []))) {
      $life = {
        ["name"]: method($s, "get", "name"),
        ["nickname"]: method($s, "get", "nickname"),
        ["origin"]: method($s, "get", "origin", "arrived"),
        ["arrive_day"]: method(
          $s,
          "get",
          "arrive_day",
          $max(0, at($state, "turn") - method($s, "get", "age", 0)),
        ),
        ["hibernations"]: method($s, "get", "hibernations", []),
      };
      $sent = $_settler_life_sentence($life, $start_day, $end_day, true);
      if (truth($sent)) {
        method($lives, "append", $sent);
      }
    }
    if (truth(!truth($lives))) {
      return [];
    }
    $cap = 3;
    $out = slice($lives, null, $cap, null);
    if (truth($len($lives) > $cap)) {
      method(
        $out,
        "append",
        mod("另有%d位住户的故事仍留在池塘边", $len($lives) - $cap),
      );
    }
    return $out;
  }
  // engine.py:6414
  function $_year_report($state: any, $events: any): any {
    let $alive_count: any;
    let $body: any;
    let $disasters: any;
    let $discovered: any;
    let $e: any;
    let $frags: any;
    let $here: any;
    let $hidden_alive: any;
    let $judge: any;
    let $pct: any;
    let $pop: any;
    let $remark: any;
    let $revived: any;
    let $settler_lines: any;
    let $sp: any;
    let $start: any;
    let $tail: any;
    let $tier: any;
    let $winter: any;
    let $year: any;
    let $yr: any;
    $year = floorDiv(at($state, "turn"), $YEAR_LEN);
    $pop = at($state, "populations");
    $yr = $_year_chronicle_slice($state);
    $frags = [];
    $disasters = Array.from(
      (function* (): Generator<any> {
        for (const $w of iter([
          "暴雨",
          "热浪",
          "干旱",
          "洪水",
          "水华",
          "翻塘",
          "寒潮",
          "巴西龟入侵",
          "福寿螺入侵",
          "鸬鹚群过境",
          "水葫芦飘入",
          "孑孓爆发",
          "绿潮",
          "鼠患",
          "孩童投石",
        ]))
          if (
            truth(
              $any(
                (function* (): Generator<any> {
                  for (const $e of iter($yr)) yield inside($w, $e);
                })(),
              ),
            )
          )
            yield $w;
      })(),
    );
    if (truth($disasters)) {
      method(
        $frags,
        "append",
        plus("池塘挺过了", method("、", "join", fromkeys($disasters))),
      );
    }
    $discovered = [];
    for ($e of iter($yr)) {
      $discovered = plus(
        $discovered,
        regex("findall", "造物名册更新：([一-龥]+)", $e),
      );
    }
    if (truth($discovered)) {
      method(
        $frags,
        "append",
        plus(
          plus("迎来了", method("、", "join", fromkeys($discovered))),
          "的现身",
        ),
      );
    }
    $settler_lines = $_settler_year_lines(
      $state,
      plus(at($state, "turn") - $YEAR_LEN, 1),
      at($state, "turn"),
    );
    if (truth($settler_lines)) {
      method(
        $frags,
        "append",
        plus("住户记事：", method("；", "join", $settler_lines)),
      );
    } else {
      $here = Array.from(
        (function* (): Generator<any> {
          for (const $s of iter(method($state, "get", "settlers", [])))
            yield mod("%s定居了 %d 天", [at($s, "name"), at($s, "age")]);
        })(),
      );
      if (truth($here)) {
        method($frags, "append", method("；", "join", $here));
      }
    }
    $sp = at(at($state, "folio"), "species");
    $revived = Array.from(
      (function* (): Generator<any> {
        for (const $n of iter($RESIDENT_SPECIES))
          if (
            truth(
              and(
                () =>
                  method(
                    method($sp, "get", $n, {}),
                    "get",
                    "extinct_count",
                    0,
                  ) >= 1,
                () => method($pop, "get", $n, 0) >= 1,
              ),
            )
          )
            yield $n;
      })(),
    );
    if (truth($revived)) {
      method(
        $frags,
        "append",
        plus(
          method("、", "join", slice($revived, null, 3, null)),
          "归零之后又重新出现",
        ),
      );
    }
    $alive_count = $sum(
      (function* (): Generator<any> {
        for (const $n of iter($RESIDENT_SPECIES))
          if (truth(method($pop, "get", $n, 0) >= 1)) yield 1;
      })(),
    );
    $hidden_alive = Array.from(
      (function* (): Generator<any> {
        for (const [$n, $v] of iter(method($SPECIES, "items")))
          if (
            truth(
              and(
                () => method($v, "get", "hidden"),
                () => method($pop, "get", $n, 0) >= 1,
              ),
            )
          )
            yield $n;
      })(),
    );
    $body = truth($frags)
      ? plus(method("；", "join", $frags), "。")
      : "池塘平静地走过了四季，没有大起大落。";
    $tail = "";
    if (truth($hidden_alive)) {
      $tail = mod("（另有 %d 种隐形生灵——%s——在水面之上往来。）", [
        $len($hidden_alive),
        method("、", "join", $hidden_alive),
      ]);
    }
    $winter = "";
    $start = method(at($state, "flags"), "pop", "winter_biomass_start", null);
    if (
      truth(
        and(
          () => $start,
          () => $start > 0,
        ),
      )
    ) {
      $pct = $int($round(times($_total_biomass($state) / $start, 100)));
      if (truth($pct >= 80)) {
        [$tier, $judge] = ["high", "安然越冬"];
      } else {
        if (truth($pct >= 50)) {
          [$tier, $judge] = ["mid", "尚可"];
        } else {
          [$tier, $judge] = ["low", "损失惨重"];
        }
      }
      $remark = at(
        at($WINTER_SURVIVAL_REMARK, $tier),
        mod($year, $len(at($WINTER_SURVIVAL_REMARK, $tier))),
      );
      if (truth($pct > 100)) {
        $winter = mod("本年冬季，生物量不降反增至 %d%%，%s。%s", [
          $pct,
          $judge,
          $remark,
        ]);
      } else {
        $winter = mod("本年冬季，你保住了 %d%% 的生物量，%s。%s", [
          $pct,
          $judge,
          $remark,
        ]);
      }
    }
    method(
      $events,
      "append",
      mod("report:第 %d 年终了。这一年，%s如今池塘里还活跃着 %d 种生灵。%s%s", [
        $year,
        $body,
        $alive_count,
        $tail,
        $winter,
      ]),
    );
  }
  // engine.py:6473
  function $_unlock($state: any, $events: any, $name: any): any {
    let $alerted: any;
    if (truth(!inside($name, at($state, "achievements")))) {
      method(at($state, "achievements"), "append", $name);
    }
    $alerted = method($state, "setdefault", "achievements_alerted", []);
    if (truth(!inside($name, $alerted))) {
      method($alerted, "append", $name);
      method(
        $events,
        "append",
        mod("achievement:🏆 解锁成就【%s】%s", [
          $name,
          method($ACHIEVEMENTS, "get", $name, ""),
        ]),
      );
    }
  }
  // engine.py:6487
  function $_ipop($state: any, $name: any): any {
    let $x: any;
    $x = at(at($state, "populations"), $name);
    return truth($x < 1) ? 0 : $int($round($x));
  }
  // engine.py:6493
  function $_unlocked_set($state: any): any {
    return $set(method($state, "get", "unlocked_species", []));
  }
  // engine.py:6497
  function $_health_word($h: any): any {
    if (truth($h > 0.7)) {
      return "健康";
    }
    if (truth($h >= 0.3)) {
      return "衰弱";
    }
    return "危急";
  }
  // engine.py:6506
  function $_settler_label($s: any): any {
    let $nick: any;
    $nick = method($s, "get", "nickname");
    return truth($nick)
      ? mod("%s（%s）", [$nick, at($s, "name")])
      : at($s, "name");
  }
  // engine.py:6512
  function $_trend_arrow($cur: any, $prev: any, $eps: any = 0.05): any {
    if (truth($prev == null)) {
      return "—";
    }
    if (truth($cur - $prev > $eps)) {
      return "↑";
    }
    if (truth($prev - $cur > $eps)) {
      return "↓";
    }
    return "—";
  }
  $SCORE_WORDS_90 = [
    "光透了进来，水底有各种动静。",
    "水面之下，什么都刚刚好。",
    "池塘在呼吸，很深很稳。",
  ];
  $SCORE_WORDS_70 = [
    "日子还过得去，没什么大波澜。",
    "水面偶尔起皱，但底子是稳的。",
    "池塘找到了自己的节奏。",
  ];
  $SCORE_WORDS_50 = [
    "风一吹，水面就晃很久。",
    "有些东西在，但不多。",
    "池塘在撑着，看得出来。",
  ];
  $SCORE_WORDS_30 = [
    "水底的泥翻上来了，浑了一阵没清。",
    "光透不下去太久了。",
    "有什么在硬撑，气快喘不匀了。",
  ];
  $SCORE_WORDS_0 = [
    "水色暗了，很久没动过。",
    "只剩最后几口气吊着。",
    "池塘快说不出话了。",
  ];
  $DIMENSION_GOOD = {
    ["diversity"]: [
      "各种影子在水里交叠。",
      "水下的面孔多得认不全。",
      "大大小小的动静，到处都有。",
    ],
    ["balance"]: [
      "没有谁多到扎眼。",
      "各种声响混在一起，谁也不压谁。",
      "水底的位子分得刚刚好。",
    ],
    ["chain"]: [
      "吃与被吃的关系一层层叠上去。",
      "水底的关系撑起了一张网。",
      "谁后面都跟着谁，一串没断过。",
    ],
    ["env"]: [
      "光到底了，水亮得透。",
      "水底干净，闻着有雨后泥土的气味。",
      "水面泛着清爽的波纹。",
    ],
    ["settler"]: [
      "住下来的家伙们还算自在。",
      "有几户在水底扎了根。",
      "窝和巢散落在各处。",
    ],
    ["duration"]: [
      "池塘的日子攒了很久。",
      "季节在池底留下了痕迹。",
      "水面的皱褶里有时间。",
    ],
  };
  $DIMENSION_BAD = {
    ["diversity"]: [
      "数来数去就那几样。",
      "池塘还有些安静，空位不少。",
      "总盯着那几张熟脸。",
    ],
    ["balance"]: [
      "有几种声音盖过了其他所有。",
      "有些角落挤得慌，有些空着没人去。",
      "水底有一家占了太多地盘。",
    ],
    ["chain"]: [
      "吃与被吃之间有缺口，没接上。",
      "某个环节没跟上。",
      "水底的关系少了关键的一扣。",
    ],
    ["env"]: [
      "水面蒙了层什么，光透不深。",
      "水底有些闷。",
      "气泡冒得很慢，像被什么堵住了。",
    ],
    ["settler"]: [
      "还没谁真正打算留下。",
      "来来去去，窝是空的。",
      "过客多，住客少。",
    ],
    ["duration"]: [
      "日子还浅，没什么积累。",
      "水底还没长出时间的纹理。",
      "池塘太新，什么都还没来得及。",
    ],
  };
  // engine.py:6548
  function $_pond_score($state: any): any {
    let $H: any;
    let $S: any;
    let $alive: any;
    let $balance: any;
    let $chain: any;
    let $counts: any;
    let $d: any;
    let $dimensions: any;
    let $diversity: any;
    let $do: any;
    let $do_s: any;
    let $dur: any;
    let $env: any;
    let $env_health: any;
    let $healthy: any;
    let $nut_s: any;
    let $pop: any;
    let $ps: any;
    let $score: any;
    let $settler_s: any;
    let $tot: any;
    let $total: any;
    let $trophs: any;
    let $turb_s: any;
    let $word: any;
    $pop = at($state, "populations");
    $env = at($state, "env");
    $alive = Array.from(
      (function* (): Generator<any> {
        for (const $n of iter($RESIDENT_SPECIES))
          if (truth(method($pop, "get", $n, 0) >= 1)) yield $n;
      })(),
    );
    $S = $len($alive);
    $diversity = $min(100.0, times($S / 20.0, 100.0));
    $counts = Array.from(
      (function* (): Generator<any> {
        for (const $n of iter($alive))
          if (truth(at($pop, $n) > 0)) yield at($pop, $n);
      })(),
    );
    if (truth($len($counts) >= 2)) {
      $tot = $sum($counts);
      $ps = Array.from(
        (function* (): Generator<any> {
          for (const $c of iter($counts)) yield $c / $tot;
        })(),
      );
      $H = -$sum(
        (function* (): Generator<any> {
          for (const $p of iter($ps)) yield times($p, Math.log($p));
        })(),
      );
      $balance = times($_clamp($H / Math.log($len($counts)), 0.0, 1.0), 100.0);
    } else {
      $balance = 0.0;
    }
    $trophs = $set(
      (function* (): Generator<any> {
        for (const $n of iter($alive)) yield at(at($SPECIES, $n), "trophic");
      })(),
    );
    $chain = times(
      25.0,
      $sum(
        (function* (): Generator<any> {
          for (const $t of iter(["producer", "primary", "secondary", "apex"]))
            if (truth(inside($t, $trophs))) yield 1;
        })(),
      ),
    );
    // engine.py:6573
    function $_band($v: any, $lo: any, $hi: any, $span: any): any {
      let $d: any;
      if (truth($lo <= $v && $v <= $hi)) {
        return 100.0;
      }
      $d = truth($v < $lo) ? $lo - $v : $v - $hi;
      return $max(0.0, 100.0 - times($d / $span, 100.0));
    }
    $do_s = $_band(at($env, "dissolved_oxygen"), 5.0, 10.0, 5.0);
    $turb_s = $_band(at($env, "turbidity"), 0.0, 0.2, 0.4);
    $nut_s = $_band(at($env, "nutrients"), 10.0, 50.0, 40.0);
    $env_health = plus(plus($do_s, $turb_s), $nut_s) / 3.0;
    $healthy = $sum(
      (function* (): Generator<any> {
        for (const $s of iter(method($state, "get", "settlers", [])))
          if (truth(at($s, "health") > 0.5)) yield 1;
      })(),
    );
    $settler_s = truth($healthy >= 2)
      ? 100.0
      : truth(eq($healthy, 1))
        ? 50.0
        : 0.0;
    $d = at($state, "turn");
    if (truth($d <= 30)) {
      $dur = times($d / 30.0, 15.0);
    } else {
      if (truth($d <= 120)) {
        $dur = plus(15.0, times(($d - 30) / 90.0, 35.0));
      } else {
        if (truth($d <= 360)) {
          $dur = plus(50.0, times(($d - 120) / 240.0, 50.0));
        } else {
          $dur = 100.0;
        }
      }
    }
    $total = plus(
      plus(
        plus(
          plus(
            plus(times($diversity, 0.2), times($balance, 0.15)),
            times($chain, 0.2),
          ),
          times($env_health, 0.15),
        ),
        times($settler_s, 0.1),
      ),
      times($dur, 0.2),
    );
    $score = $int($round($_clamp($total, 0.0, 100.0)));
    $do = at($env, "dissolved_oxygen");
    if (truth($do < 1.0)) {
      $score = $int($round(times($score, 0.3)));
    } else {
      if (truth($do < 3.0)) {
        $score = $int($round(times($score, 0.5)));
      }
    }
    if (truth($score >= 90)) {
      $word = $_pick_t($state, $SCORE_WORDS_90);
    } else {
      if (truth($score >= 70)) {
        $word = $_pick_t($state, $SCORE_WORDS_70);
      } else {
        if (truth($score >= 50)) {
          $word = $_pick_t($state, $SCORE_WORDS_50);
        } else {
          if (truth($score >= 30)) {
            $word = $_pick_t($state, $SCORE_WORDS_30);
          } else {
            $word = $_pick_t($state, $SCORE_WORDS_0);
          }
        }
      }
    }
    $dimensions = {
      ["diversity"]: $diversity,
      ["balance"]: $balance,
      ["chain"]: $chain,
      ["env"]: $env_health,
      ["settler"]: $settler_s,
      ["duration"]: $dur,
    };
    return [$score, $word, $dimensions];
  }
  // engine.py:6631
  function $_status_bar($state: any): any {
    let $_dims: any;
    let $_word: any;
    let $bar: any;
    let $env: any;
    let $pc: any;
    let $pop: any;
    let $score: any;
    $pop = at($state, "populations");
    $env = at($state, "env");
    $pc = method($state, "get", "pending_choice");
    [$score, $_word, $_dims] = $_pond_score($state);
    $bar = {
      ["day"]: at($state, "turn"),
      ["turn"]: at($state, "turn"),
      ["season"]: at($state, "season"),
      ["temp"]: $round(at($env, "water_temp"), 1),
      ["DO"]: $round(at($env, "dissolved_oxygen"), 1),
      ["light"]: $round(at($env, "light"), 2),
      ["nutrients"]: $round(at($env, "nutrients"), 0),
      ["detritus"]: $round(at($env, "detritus"), 0),
      ["turbidity"]: $round(at($env, "turbidity"), 2),
      ["pond_score"]: $score,
      ["pop"]: Object.fromEntries(
        (function* (): Generator<any> {
          for (const $n of iter($RESIDENT_SPECIES))
            if (truth(inside($n, $_unlocked_set($state))))
              yield [$n, $_ipop($state, $n)];
        })(),
      ),
      ["delta"]: $dict(method($state, "get", "last_delta", {})),
      ["unlocked"]: $list(method($state, "get", "unlocked_species", [])),
      ["settlers"]: Array.from(
        (function* (): Generator<any> {
          for (const $s of iter(method($state, "get", "settlers", [])))
            yield {
              ["name"]: at($s, "name"),
              ["nickname"]: method($s, "get", "nickname"),
              ["health"]: $round(at($s, "health"), 3),
              ["age"]: at($s, "age"),
              ["juvenile"]: method($s, "get", "juvenile", false),
            };
        })(),
      ),
      ["pending_choice"]: $bool($pc),
      ["choices"]: truth($pc) ? $list(at($pc, "choices")) : [],
      ["events"]: Array.from(
        (function* (): Generator<any> {
          for (const $m of iter(
            (function* (): Generator<any> {
              for (const $ev of iter(method($state, "get", "log", [])))
                yield $_classify_event($ev);
            })(),
          ))
            yield {
              ["type"]: at($m, "type"),
              ["name"]: at($m, "name"),
              ["effect"]: at($m, "effect"),
            };
        })(),
      ),
    };
    return barJSON($bar);
  }
  $EVENT_ICONS = {
    ["season"]: "🍃",
    ["visitor"]: "🐾",
    ["legend"]: "✨",
    ["disaster"]: "⛈",
    ["crisis"]: "⚠️",
    ["lifecycle"]: "🦋",
    ["spawn"]: "🥚",
    ["achievement"]: "🏆",
    ["discover"]: "🔎",
    ["choice"]: "❓",
    ["choice_auto"]: "⌛",
    ["settler"]: "🐢",
    ["settler_hunt"]: "🐟",
    ["settler_miss"]: "💨",
    ["settler_leave"]: "🚪",
    ["settler_return"]: "↩",
    ["settler_descendant"]: "🐣",
    ["settler_winter"]: "❄",
    ["settler_interact"]: "👀",
    ["settler_birth"]: "🐣",
    ["settler_grown"]: "🐣",
    ["weather"]: "🌫",
    ["report"]: "📅",
    ["disease"]: "🦠",
    ["recovery"]: "🌱",
    ["eutrophication"]: "🟢",
  };
  $_VISITOR_TABLE = [
    ["翠蓝色", "翠鸟来访", "visitor", null],
    ["翅膀划过水面", "蝙蝠来访", "visitor", "蚊子↓ 蜻蜓成虫↓"],
    ["爪子探入水中", "流浪猫来访", "visitor", "鲫鱼 -1"],
    ["扑进芦苇丛", "流浪猫来访", "visitor", "田鼠 -1"],
    ["爪子空落落", "流浪猫来访", "visitor", "无"],
    ["刺球", "刺猬来访", "visitor", "水黾↓"],
    ["细长的影子追着田鼠", "黄鼠狼来访", "visitor", "田鼠↓"],
    ["鹿俯颈饮水", "鹿来访", "visitor", "浑浊↑ 浮萍↓"],
    ["无数萤火", "萤火虫大爆发", "legend", "观赏奇景"],
    ["一群野鸭", "迁徙野鸭群", "legend", "有机碎屑 +80"],
    ["冷空气骤然压下来", "寒潮", "disaster", "光照↓ 溶氧↓"],
    ["鱼纷纷浮起", "翻塘", "crisis", "鱼类大量死亡"],
    ["一只池鹭", "池鹭来访", "visitor", "泥鳅↓"],
    ["几只燕子", "燕子来访", "visitor", "蚊子↓"],
    ["一只仙鹤", "仙鹤来访", "legend", "观赏奇景"],
    ["大雾笼罩", "大雾", "weather", "光照↓"],
    ["深色的背甲", "巴西龟入侵", "disaster", "浮萍↓ 田螺↓ 鳑鲏↓"],
    ["黄线", "巴西龟入侵", "disaster", "浮萍↓ 田螺↓ 鳑鲏↓"],
    ["粉红色", "福寿螺入侵", "disaster", "水藻繁殖↓"],
    ["黑鸟", "鸬鹚群过境", "disaster", "鱼类↓"],
    ["水葫芦", "水葫芦飘入", "disaster", "水面覆盖↑"],
    ["细小的灰白色影子", "孑孓爆发", "disaster", "缺少天敌"],
    ["绿藻铺满", "绿潮", "disaster", "溶氧↓"],
    ["洞口", "鼠患", "disaster", "芦苇↓ 浑浊↑"],
    ["石子越过", "孩童投石", "disaster", "碎屑 +2"],
  ];
  $_CHOICE_KEYWORDS = [
    ["翠鸟第", "翠鸟定居"],
    ["蓝影", "翠鸟定居"],
    ["枯枝的弯处", "翠鸟定居"],
    ["苍鹭第三次", "苍鹭定居"],
    ["衔着一根枯枝", "苍鹭定居"],
    ["最从容的住客", "苍鹭定居"],
    ["白鹭", "白鹭来访"],
    ["背甲", "巴西龟入侵"],
    ["黄线", "巴西龟入侵"],
    ["粉红", "福寿螺入侵"],
    ["大螺", "福寿螺入侵"],
    ["水葫芦", "水葫芦飘入"],
    ["圆叶", "水葫芦飘入"],
    ["上游的水", "洪水"],
    ["洪水", "洪水"],
    ["开放引入", "洪水"],
    ["绿藻", "水华"],
    ["水华", "水华"],
    ["螃蟹", "螃蟹来访"],
    ["野鸭", "野鸭定居"],
    ["水蛇", "水蛇来访"],
    ["苍鹭", "苍鹭来访"],
    ["水獭", "水獭来访"],
    ["乌龟", "流浪乌龟来访"],
    ["龟", "流浪乌龟来访"],
    ["干裂", "干旱"],
    ["水线", "干旱"],
    ["下雨", "干旱"],
    ["焦渴", "干旱"],
    ["热", "热浪"],
    ["雨", "暴雨"],
    ["泥沙", "暴雨"],
    ["堤岸", "暴雨"],
  ];
  // engine.py:6732
  function $_choice_title_from_text($text: any): any {
    let $kw: any;
    let $title: any;
    for ([$kw, $title] of iter($_CHOICE_KEYWORDS)) {
      if (truth(inside($kw, $text))) {
        return $title;
      }
    }
    if (truth(regex("search", "翠鸟第.+次", $text))) {
      return "翠鸟定居";
    }
    return "池畔抉择";
  }
  // engine.py:6741
  function $_matches_named_text($body: any, $item: any): any {
    let $pattern: any;
    let $template: any;
    $template = $_text_value($item);
    if (truth(!inside("{nickname}", $template))) {
      return false;
    }
    $pattern = method(
      regex("escape", $template),
      "replace",
      regex("escape", "{nickname}"),
      ".+?",
    );
    return regex("fullmatch", $pattern, $body) != null;
  }
  // engine.py:6750
  function $_named_pool_species($body: any, $pools: any): any {
    let $items: any;
    let $pool: any;
    let $species: any;
    for ([$species, $pool] of iter(method($pools, "items"))) {
      $items = truth(instance($pool, "(list, tuple)")) ? $pool : [$pool];
      if (
        truth(
          $any(
            (function* (): Generator<any> {
              for (const $item of iter($items))
                yield $_matches_named_text($body, $item);
            })(),
          ),
        )
      ) {
        return $species;
      }
    }
    return null;
  }
  // engine.py:6758
  function $_classify_event($ev: any): any {
    let $body: any;
    let $choices: any;
    let $descs: any;
    let $eff: any;
    let $etype: any;
    let $fm: any;
    let $frag: any;
    let $k: any;
    let $leave_named: any;
    let $m: any;
    let $meta: any;
    let $name: any;
    let $s: any;
    let $sp: any;
    let $sub: any;
    let $tag: any;
    let $title: any;
    let $txt: any;
    let $v: any;
    let $who: any;
    if (truth(inside(":", $ev))) {
      [$tag, $body] = method($ev, "split", ":", 1);
    } else {
      [$tag, $body] = ["", $ev];
    }
    $meta = {
      ["tag"]: $tag,
      ["icon"]: method($EVENT_ICONS, "get", $tag, "·"),
      ["body"]: $body,
      ["type"]: or(
        () => $tag,
        () => "info",
      ),
      ["name"]: "",
      ["effect"]: "",
      ["into"]: null,
      ["count"]: 0,
      ["subject"]: null,
    };
    if (truth(eq($tag, "season"))) {
      $name = "时序流转";
      {
        let done = true;
        for ([$s, $v] of iter(method($SEASON_ENV, "items"))) {
          $descs = method($v, "get", "desc_pool", [at($v, "desc")]);
          if (
            truth(
              $any(
                (function* (): Generator<any> {
                  for (const $item of iter($descs))
                    yield eq($_text_value($item), $body);
                })(),
              ),
            )
          ) {
            $name = plus("入", $s);
            done = false;
            break;
          }
        }
        if (done) {
          for ([$k, $txt] of iter(method($SEASON_TEXT, "items"))) {
            $choices = truth(instance($txt, "list")) ? $txt : [$txt];
            if (
              truth(
                $any(
                  (function* (): Generator<any> {
                    for (const $item of iter($choices))
                      yield eq($_text_value($item), $body);
                  })(),
                ),
              )
            ) {
              $name = $k;
              break;
            }
          }
        }
      }
      $meta["name"] = $name;
    } else {
      if (truth(eq($tag, "lifecycle"))) {
        $m = regex("search", "(\\d+)\\s*只(.+?)悄然变了形态，化作(.+)", $body);
        if (truth($m)) {
          $meta["count"] = $int(method($m, "group", 1));
          $meta["into"] = method($m, "group", 3);
          $meta["name"] = plus(method($m, "group", 2), "蜕变");
          $meta["effect"] = mod("%s +%d", [
            method($m, "group", 3),
            at($meta, "count"),
          ]);
        } else {
          $meta["name"] = "蜕变";
        }
      } else {
        if (truth(eq($tag, "spawn"))) {
          if (truth(inside("蜻蜓", $body))) {
            $meta["name"] = "蜻蜓产卵";
            $meta["into"] = "蜻蜓幼虫";
            $m = regex("search", "(\\d+)\\s*只幼虫", $body);
            if (truth($m)) {
              $meta["count"] = $int(method($m, "group", 1));
              $meta["effect"] = mod("蜻蜓幼虫 +%d", at($meta, "count"));
            }
          } else {
            $meta["name"] = "青蛙产卵";
            $meta["into"] = "蝌蚪";
            $m = regex("search", "(\\d+)\\s*只蝌蚪", $body);
            if (truth($m)) {
              $meta["count"] = $int(method($m, "group", 1));
              $meta["effect"] = mod("蝌蚪 +%d", at($meta, "count"));
            }
          }
        } else {
          if (truth(eq($tag, "discover"))) {
            $m = regex("search", "【(.+?)】", $body);
            $sp = truth($m) ? method($m, "group", 1) : "";
            $meta["name"] = "新物种解锁";
            $meta["effect"] = truth($sp)
              ? mod("解锁「%s」", $sp)
              : "解锁新物种";
          } else {
            if (truth(eq($tag, "settler"))) {
              if (truth(inside("缩进壳", $body))) {
                $meta["name"] = "乌龟冬眠";
                $meta["effect"] = "进入冬眠";
              } else {
                if (truth(inside("探出头", $body))) {
                  $meta["name"] = "乌龟苏醒";
                  $meta["effect"] = "结束冬眠";
                } else {
                  $who = $next(
                    (function* (): Generator<any> {
                      for (const $n of iter($SETTLER_TYPES))
                        if (truth(inside($n, $body))) yield $n;
                    })(),
                    null,
                  );
                  $who = or(
                    () => $who,
                    () =>
                      $_named_pool_species(
                        $body,
                        Object.fromEntries(
                          (function* (): Generator<any> {
                            for (const $n of iter(
                              $SETTLER_HIBERNATE_TEXT_NAMED,
                            ))
                              yield [
                                $n,
                                plus(
                                  at($SETTLER_HIBERNATE_TEXT_NAMED, $n),
                                  at($SETTLER_WAKE_TEXT_NAMED, $n),
                                ),
                              ];
                          })(),
                        ),
                      ),
                  );
                  $who = or(
                    () => $who,
                    () => "定居者",
                  );
                  $meta["name"] = plus($who, "事件");
                  $meta["effect"] = "定居者动态";
                }
              }
            } else {
              if (truth(eq($tag, "settler_hunt"))) {
                $who = $next(
                  (function* (): Generator<any> {
                    for (const $n of iter(["翠鸟", "苍鹭"]))
                      if (truth(inside($n, $body))) yield $n;
                  })(),
                  null,
                );
                $who = or(
                  () => $who,
                  () =>
                    $_named_pool_species($body, {
                      ["翠鸟"]: plus(
                        $KINGFISHER_HIT_NAMED,
                        $KINGFISHER_HIT_PANGPI_NAMED,
                      ),
                      ["苍鹭"]: plus(
                        $HERON_HIT_NAMED,
                        $HERON_HIT_GRASS_CARP_NAMED,
                      ),
                    }),
                  () => "定居者",
                );
                $meta["name"] = plus($who, "捕食");
                $meta["effect"] = "捕食成功";
                $meta["subject"] = $who;
              } else {
                if (truth(eq($tag, "settler_miss"))) {
                  $who = $next(
                    (function* (): Generator<any> {
                      for (const $n of iter(["翠鸟", "苍鹭"]))
                        if (truth(inside($n, $body))) yield $n;
                    })(),
                    null,
                  );
                  $who = or(
                    () => $who,
                    () =>
                      $_named_pool_species($body, {
                        ["翠鸟"]: plus(
                          plus(
                            plus(
                              $KINGFISHER_MISS_NAMED,
                              $KINGFISHER_MISS_PANGPI_NAMED,
                            ),
                            at($SETTLER_ABSENT_NAMED, "翠鸟"),
                          ),
                          $list(
                            method(at($SHORT_HUNT_NAMED, "翠鸟"), "values"),
                          ),
                        ),
                        ["苍鹭"]: plus(
                          plus(
                            plus(
                              $HERON_MISS_NAMED,
                              $HERON_MISS_GRASS_CARP_NAMED,
                            ),
                            at($SETTLER_ABSENT_NAMED, "苍鹭"),
                          ),
                          $list(
                            method(at($SHORT_HUNT_NAMED, "苍鹭"), "values"),
                          ),
                        ),
                      }),
                    () => "定居者",
                  );
                  $meta["name"] = plus($who, "扑空");
                  $meta["effect"] = "扑空";
                  $meta["subject"] = $who;
                } else {
                  if (truth(eq($tag, "settler_leave"))) {
                    $who = $next(
                      (function* (): Generator<any> {
                        for (const $n of iter($SETTLER_TYPES))
                          if (truth(inside($n, $body))) yield $n;
                      })(),
                      null,
                    );
                    if (truth($who == null)) {
                      $leave_named = Object.fromEntries(
                        (function* (): Generator<any> {
                          for (const $n of iter($SETTLER_TYPES))
                            yield [
                              $n,
                              plus(
                                $list(at($LONGEVITY_LEAVE_TEXT_NAMED, $n)),
                                Array.from(
                                  (function* (): Generator<any> {
                                    for (const $value of iter(
                                      method(
                                        method(
                                          $SETTLER_LEAVE_NAMED,
                                          "get",
                                          $n,
                                          {},
                                        ),
                                        "values",
                                      ),
                                    ))
                                      for (const $item of iter(
                                        truth(instance($value, "list"))
                                          ? $value
                                          : [$value],
                                      ))
                                        yield $item;
                                  })(),
                                ),
                              ),
                            ];
                        })(),
                      );
                      $leave_named["翠鸟"] = plus(
                        at($leave_named, "翠鸟"),
                        $KINGFISHER_WINTER_LEAVE_NAMED,
                      );
                      $who = $_named_pool_species($body, $leave_named);
                      $who = or(
                        () => $who,
                        () =>
                          truth(inside($body, $KINGFISHER_WINTER_LEAVE))
                            ? "翠鸟"
                            : "定居者",
                      );
                    }
                    $meta["name"] = plus($who, "离开");
                    $meta["effect"] = "离开池塘";
                  } else {
                    if (truth(eq($tag, "settler_return"))) {
                      $who = $next(
                        (function* (): Generator<any> {
                          for (const $n of iter($SETTLER_TYPES))
                            if (truth(inside($n, $body))) yield $n;
                        })(),
                        "定居者",
                      );
                      $meta["name"] = plus($who, "回归");
                      $meta["effect"] = "旧住户归来";
                    } else {
                      if (truth(eq($tag, "settler_descendant"))) {
                        $who = $next(
                          (function* (): Generator<any> {
                            for (const $n of iter($SETTLER_TYPES))
                              if (truth(inside($n, $body))) yield $n;
                          })(),
                          "定居者",
                        );
                        $meta["name"] = plus($who, "之后");
                        $meta["effect"] = "故人之后";
                      } else {
                        if (truth(eq($tag, "settler_winter"))) {
                          $meta["name"] = "翠鸟越冬";
                          $meta["effect"] = "";
                        } else {
                          if (truth(eq($tag, "settler_interact"))) {
                            $meta["name"] = "池畔照面";
                            $meta["effect"] = "";
                          } else {
                            if (truth(eq($tag, "settler_birth"))) {
                              $who = $next(
                                (function* (): Generator<any> {
                                  for (const $n of iter($SETTLER_TYPES))
                                    if (truth(inside($n, $body))) yield $n;
                                })(),
                                "定居者",
                              );
                              $meta["name"] = plus($who, "繁殖");
                              $meta["effect"] = "添了新一代";
                            } else {
                              if (truth(eq($tag, "settler_grown"))) {
                                $who = $next(
                                  (function* (): Generator<any> {
                                    for (const $n of iter($SETTLER_TYPES))
                                      if (truth(inside($n, $body))) yield $n;
                                  })(),
                                  null,
                                );
                                $who = or(
                                  () => $who,
                                  () =>
                                    $_named_pool_species(
                                      $body,
                                      $SETTLER_GROWN_NAMED,
                                    ),
                                  () => "定居者",
                                );
                                $meta["name"] = plus($who, "成年");
                                $meta["effect"] = "幼体长成";
                              } else {
                                if (truth(eq($tag, "achievement"))) {
                                  $m = regex("search", "【(.+?)】", $body);
                                  $meta["name"] = truth($m)
                                    ? method($m, "group", 1)
                                    : "成就";
                                  $meta["effect"] = "解锁成就";
                                } else {
                                  if (truth(eq($tag, "report"))) {
                                    $meta["name"] = "年终生态简报";
                                    $meta["effect"] = "一年回顾";
                                  } else {
                                    if (truth(eq($tag, "weather"))) {
                                      $meta["name"] = "天气";
                                      $meta["effect"] = "";
                                    } else {
                                      if (truth(eq($tag, "disease"))) {
                                        $meta["name"] = "疫病";
                                        $meta["effect"] = "疫病";
                                      } else {
                                        if (truth(eq($tag, "recovery"))) {
                                          $meta["name"] = "自然恢复";
                                          $meta["effect"] = "归零物种重现";
                                        } else {
                                          if (
                                            truth(eq($tag, "eutrophication"))
                                          ) {
                                            $meta["name"] = "富营养化";
                                            $meta["effect"] = "水藻萌发";
                                          } else {
                                            if (
                                              truth(
                                                inside($tag, [
                                                  "choice",
                                                  "choice_auto",
                                                ]),
                                              )
                                            ) {
                                              $meta["name"] =
                                                $_choice_title_from_text($body);
                                              $meta["effect"] = truth(
                                                eq($tag, "choice"),
                                              )
                                                ? "等待抉择"
                                                : "超时自动结算";
                                            } else {
                                              if (
                                                truth(
                                                  inside($tag, [
                                                    "visitor",
                                                    "legend",
                                                    "disaster",
                                                    "crisis",
                                                  ]),
                                                )
                                              ) {
                                                {
                                                  let done = true;
                                                  for ([
                                                    $frag,
                                                    $title,
                                                    $etype,
                                                    $eff,
                                                  ] of iter($_VISITOR_TABLE)) {
                                                    if (
                                                      truth(
                                                        inside($frag, $body),
                                                      )
                                                    ) {
                                                      $meta["name"] = $title;
                                                      $meta["type"] = $etype;
                                                      if (
                                                        truth(
                                                          method(
                                                            $title,
                                                            "endswith",
                                                            "来访",
                                                          ),
                                                        )
                                                      ) {
                                                        $meta["subject"] =
                                                          slice(
                                                            $title,
                                                            null,
                                                            -2,
                                                            null,
                                                          );
                                                      }
                                                      if (
                                                        truth(
                                                          eq($frag, "翠蓝色"),
                                                        )
                                                      ) {
                                                        $fm = regex(
                                                          "search",
                                                          "(\\d+)\\s*条(鲫鱼|鳑鲏)",
                                                          $body,
                                                        );
                                                        $meta["effect"] = truth(
                                                          $fm,
                                                        )
                                                          ? mod("%s -%s", [
                                                              method(
                                                                $fm,
                                                                "group",
                                                                2,
                                                              ),
                                                              method(
                                                                $fm,
                                                                "group",
                                                                1,
                                                              ),
                                                            ])
                                                          : "小鱼 -?";
                                                      } else {
                                                        $meta["effect"] = or(
                                                          () => $eff,
                                                          () => "",
                                                        );
                                                      }
                                                      done = false;
                                                      break;
                                                    }
                                                  }
                                                  if (done) {
                                                    $sub = $next(
                                                      (function* (): Generator<any> {
                                                        for (const $v of iter([
                                                          "翠鸟",
                                                          "苍鹭",
                                                          "池鹭",
                                                          "白鹭",
                                                          "流浪猫",
                                                        ]))
                                                          if (
                                                            truth(
                                                              inside($v, $body),
                                                            )
                                                          )
                                                            yield $v;
                                                      })(),
                                                      null,
                                                    );
                                                    if (
                                                      truth(
                                                        and(
                                                          () => $sub,
                                                          () =>
                                                            eq($tag, "visitor"),
                                                        ),
                                                      )
                                                    ) {
                                                      $meta["name"] = plus(
                                                        $sub,
                                                        "来访",
                                                      );
                                                      $meta["subject"] = $sub;
                                                      $meta["effect"] = truth(
                                                        or(
                                                          () =>
                                                            inside(
                                                              "没有",
                                                              $body,
                                                            ),
                                                          () =>
                                                            inside("空", $body),
                                                          () =>
                                                            inside(
                                                              "什么也",
                                                              $body,
                                                            ),
                                                        ),
                                                      )
                                                        ? "扑空"
                                                        : "";
                                                    } else {
                                                      $meta["name"] = truth(
                                                        eq($tag, "visitor"),
                                                      )
                                                        ? "访客来访"
                                                        : "异象";
                                                    }
                                                  }
                                                }
                                              } else {
                                                $meta["name"] = "事件";
                                              }
                                            }
                                          }
                                        }
                                      }
                                    }
                                  }
                                }
                              }
                            }
                          }
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
    return $meta;
  }
  // engine.py:6943
  function $_render_events($events: any): any {
    let $ev: any;
    let $lines: any;
    let $meta: any;
    $lines = [];
    for ($ev of iter($events)) {
      $meta = $_classify_event($ev);
      if (truth(eq(at($meta, "tag"), "achievement"))) {
        method($lines, "append", at($meta, "body"));
        continue;
      }
      method(
        $lines,
        "append",
        mod("%s【%s】\n%s", [
          at($meta, "icon"),
          at($meta, "name"),
          at($meta, "body"),
        ]),
      );
    }
    return $lines;
  }
  // engine.py:6956
  function $_observe_ambient($state: any): any {
    let $aw: any;
    let $cat: any;
    let $env: any;
    let $environ: any;
    let $pop: any;
    let $settler_txt: any;
    $env = at($state, "env");
    $pop = at($state, "populations");
    $aw = method($state, "get", "active_weather");
    if (truth($aw)) {
      $environ = $_pick_t($state, at($WEATHER_ONGOING, at($aw, "kind")));
    } else {
      if (truth(at($env, "dissolved_oxygen") < 1.0)) {
        $cat = "critical_low_do";
      } else {
        if (truth(at($env, "dissolved_oxygen") < 4.0)) {
          $cat = "low_do";
        } else {
          if (
            truth(
              $len(
                Array.from(
                  (function* (): Generator<any> {
                    for (const $n of iter($RESIDENT_SPECIES))
                      if (
                        truth(
                          and(
                            () => inside($n, $_unlocked_set($state)),
                            () => method($pop, "get", $n, 0) >= 1,
                          ),
                        )
                      )
                        yield $n;
                  })(),
                ),
              ) > 10,
            )
          ) {
            $cat = "biodiverse";
          } else {
            if (truth($_surface_cover($state) > 0.7)) {
              $cat = "high_cover";
            } else {
              if (truth(at($env, "nutrients") > 80)) {
                $cat = "high_nutrients";
              } else {
                if (truth(at($env, "detritus") > 60)) {
                  $cat = "high_detritus";
                } else {
                  $cat = "default";
                }
              }
            }
          }
        }
      }
      $environ = or(
        () => $_pick_ambient($state, at($OBSERVE_AMBIENT, $cat)),
        () => $_pick_ambient($state, at($OBSERVE_AMBIENT, "default")),
        () => $_text_value(at(at($OBSERVE_AMBIENT, "default"), 1)),
      );
    }
    if (truth(method($state, "get", "settlers"))) {
      $settler_txt = $_pick_settler_ambient($state);
      if (truth($settler_txt)) {
        return plus(plus($environ, "\n\n"), $settler_txt);
      }
    }
    return $environ;
  }
  // engine.py:6998
  function $_weather_line($state: any): any {
    let $texts: any;
    if (truth(method($state, "get", "active_weather"))) {
      return "";
    }
    $texts = method($WEATHER_TEXT, "get", $_weather($state));
    return truth($texts) ? $_pick_t($state, $texts) : "";
  }
  // engine.py:7010
  function $_settler_warn_lines($state: any): any {
    let $h: any;
    let $name: any;
    let $out: any;
    let $s: any;
    $out = [];
    for ($s of iter(method($state, "get", "settlers", []))) {
      $h = at($s, "health");
      $name = at($s, "name");
      if (
        truth(
          and(
            () => $h < 0.3,
            () => inside($name, $SETTLER_WARN_HEAVY),
          ),
        )
      ) {
        method(
          $out,
          "append",
          plus(
            "· ",
            $_pick_settler_text(
              $state,
              null,
              $s,
              at($SETTLER_WARN_HEAVY, $name),
              method($SETTLER_WARN_HEAVY_NAMED, "get", $name),
              "turn",
            ),
          ),
        );
      } else {
        if (
          truth(
            and(
              () => $h < 0.5,
              () => inside($name, $SETTLER_WARN_LIGHT),
            ),
          )
        ) {
          method(
            $out,
            "append",
            plus(
              "· ",
              $_pick_settler_text(
                $state,
                null,
                $s,
                at($SETTLER_WARN_LIGHT, $name),
                method($SETTLER_WARN_LIGHT_NAMED, "get", $name),
                "turn",
              ),
            ),
          );
        }
      }
    }
    return $out;
  }
  // engine.py:7029
  function $_settler_prey($name: any, $s: any): any {
    let $cfg: any;
    let $food: any;
    $cfg = method($SETTLER_TYPES, "get", $name, {});
    if (truth(method($cfg, "get", "hunter"))) {
      return $list(at(at($cfg, "hunter"), "prey"));
    }
    $food = or(
      () => method($s, "get", "daily_food"),
      () => method($cfg, "get", "daily_food", {}),
    );
    return Array.from(
      (function* (): Generator<any> {
        for (const $k of iter($food)) if (truth(!eq($k, "有机碎屑"))) yield $k;
      })(),
    );
  }
  // engine.py:7038
  function $_settler_prey_gone_lines($state: any): any {
    let $all_gone: any;
    let $flag: any;
    let $flags: any;
    let $name: any;
    let $named: any;
    let $out: any;
    let $pop: any;
    let $prey: any;
    let $s: any;
    $flags = at($state, "flags");
    $pop = at($state, "populations");
    $out = [];
    for ($s of iter(method($state, "get", "settlers", []))) {
      $name = at($s, "name");
      if (truth(!inside($name, $SETTLER_PREY_GONE))) {
        continue;
      }
      $prey = $_settler_prey($name, $s);
      if (truth(!truth($prey))) {
        continue;
      }
      $all_gone = $all(
        (function* (): Generator<any> {
          for (const $p of iter($prey)) yield method($pop, "get", $p, 0) < 1;
        })(),
      );
      $flag = mod("prey_gone_%s", $name);
      if (truth($all_gone)) {
        if (truth(!truth(method($flags, "get", $flag)))) {
          $named = method($SETTLER_PREY_GONE_NAMED, "get", $name);
          method(
            $out,
            "append",
            plus(
              "· ",
              $_pick_settler_text(
                $state,
                null,
                $s,
                [at($SETTLER_PREY_GONE, $name)],
                truth($named) ? [$named] : null,
                "first",
              ),
            ),
          );
          $flags[$flag] = true;
        }
      } else {
        if (truth(method($flags, "get", $flag))) {
          $flags[$flag] = false;
        }
      }
    }
    return $out;
  }
  // engine.py:7065
  function $_season_omen_line($state: any): any {
    let $omens: any;
    let $turn: any;
    $turn = at($state, "turn");
    if (
      truth(
        or(
          () => $turn <= 0,
          () => !inside(mod($turn, $SEASON_LEN), [28, 29]),
        ),
      )
    ) {
      return null;
    }
    $omens = method($SEASON_OMEN, "get", at($state, "season"));
    if (truth(!truth($omens))) {
      return null;
    }
    return plus("· ", $_pick_t($state, $omens));
  }
  // engine.py:7076
  function $_water_degrade_lines($state: any): any {
    let $env: any;
    let $out: any;
    $env = at($state, "env");
    $out = [];
    if (truth(at($env, "nutrients") > 80)) {
      method(
        $out,
        "append",
        plus("· ", $_pick_t($state, at($WATER_DEGRADE, "green"))),
      );
    }
    if (truth(at($env, "turbidity") > 0.4)) {
      method(
        $out,
        "append",
        plus("· ", $_pick_t($state, at($WATER_DEGRADE, "turbid"))),
      );
    }
    if (truth(at($env, "detritus") > 60)) {
      method(
        $out,
        "append",
        plus("· ", $_pick_t($state, at($WATER_DEGRADE, "smell"))),
      );
    }
    if (truth(at($env, "nutrients") > 120)) {
      method(
        $out,
        "append",
        plus("· ", $_pick_t($state, at($WATER_DEGRADE, "foam"))),
      );
    }
    return $out;
  }
  // engine.py:7091
  function $_observe_text($state: any, $events: any): any {
    let $h: any;
    let $lines: any;
    let $name: any;
    let $notable: any;
    let $omen: any;
    let $rendered: any;
    let $v: any;
    $lines = [];
    method(
      $lines,
      "append",
      mod("【第 %d 天 · %s】", [at($state, "turn"), at($state, "season")]),
    );
    $rendered = $_render_events($events);
    if (truth($rendered)) {
      method($lines, "extend", $rendered);
    }
    method(
      $lines,
      "append",
      plus(plus("· ", $_weather_line($state)), $_observe_ambient($state)),
    );
    method($lines, "extend", $_water_degrade_lines($state));
    method($lines, "extend", $_settler_warn_lines($state));
    method($lines, "extend", $_settler_prey_gone_lines($state));
    $notable = [];
    for ($name of iter(["水藻", "水蚤", "鲫鱼", "青蛙", "鲤鱼"])) {
      if (truth(!inside($name, $_unlocked_set($state)))) {
        continue;
      }
      $v = $_ipop($state, $name);
      if (truth($v > 0)) {
        method($notable, "append", mod("%s%d", [$name, $v]));
      }
    }
    if (truth($notable)) {
      method(
        $lines,
        "append",
        plus("· 当前：", method(" / ", "join", $notable)),
      );
    }
    if (truth(method($state, "get", "pending_choice"))) {
      method($lines, "append", $_choice_prompt(at($state, "pending_choice")));
    }
    if (
      truth(
        and(
          () => at($state, "turn") > 0,
          () => eq(mod(at($state, "turn"), 30), 0),
        ),
      )
    ) {
      method(
        $lines,
        "append",
        mod(
          "· 造物主已走过 %d 天，解锁 %d/%d 个成就。输入 export 可保存进度。",
          [
            at($state, "turn"),
            $len(at($state, "achievements")),
            $len($ACHIEVEMENTS),
          ],
        ),
      );
    }
    $omen = $_season_omen_line($state);
    if (truth($omen)) {
      method($lines, "append", $omen);
    }
    method($lines, "extend", $_settler_hint_lines($state));
    for ($h of iter($_winter_action_hints($state))) {
      method($lines, "append", plus("· ", $h));
    }
    method($lines, "append", $_status_bar($state));
    return method("\n", "join", $lines);
  }
  // engine.py:7135
  function $_settler_hint_lines($state: any): any {
    let $day: any;
    let $flag: any;
    let $flags: any;
    let $hint: any;
    let $name: any;
    let $named: any;
    let $out: any;
    let $s: any;
    $flags = at($state, "flags");
    $out = [];
    for ($s of iter(method($state, "get", "settlers", []))) {
      $name = at($s, "name");
      $day = method($SETTLER_HINT_DAYS, "get", $name);
      if (
        truth(
          or(
            () => $day == null,
            () => at($s, "age") < $day,
          ),
        )
      ) {
        continue;
      }
      $flag = mod("settler_hint_%s", $name);
      if (truth(method($flags, "get", $flag))) {
        continue;
      }
      $hint = method($SETTLER_HINTS, "get", $name);
      if (truth(!truth($hint))) {
        continue;
      }
      $named = method($SETTLER_HINTS_NAMED, "get", $name);
      method(
        $out,
        "append",
        plus(
          "· ",
          $_pick_settler_text(
            $state,
            null,
            $s,
            [$hint],
            truth($named) ? [$named] : null,
            "first",
          ),
        ),
      );
      $flags[$flag] = true;
    }
    return $out;
  }
  // engine.py:7162
  function $_resolve_species($name: any): any {
    $name = method($name, "strip");
    if (truth(inside($name, $SPECIES))) {
      return $name;
    }
    if (truth(inside($name, $ALIASES))) {
      return at($ALIASES, $name);
    }
    return null;
  }
  // engine.py:7171
  function $_mark_intervention($state: any, $intervened: any): any {
    if (truth($intervened)) {
      at($state, "flags")["days_no_intervention"] = 0;
    }
  }
  // engine.py:7176
  function $cmd($command: any): any {
    let $is_bare: any;
    let $is_choose: any;
    let $is_ok: any;
    let $note: any;
    let $outputs: any;
    let $part: any;
    let $parts: any;
    let $skipped: any;
    let $state: any;
    let $tokens: any;
    let $verb: any;
    $state = $_STATE;
    $parts = Array.from(
      (function* (): Generator<any> {
        for (const $p of iter(regex("split", "[;；]", $command)))
          if (truth(method($p, "strip"))) yield method($p, "strip");
      })(),
    );
    if (truth(!truth($parts))) {
      return $_help_text();
    }
    $outputs = $_take_human_notices($state);
    $skipped = [];
    for ($part of iter($parts)) {
      if (truth(method($state, "get", "pending_choice"))) {
        $tokens = method($part, "split");
        $verb = truth($tokens) ? method(at($tokens, 0), "lower") : "";
        $is_choose = inside($verb, $CHOOSE_VERBS);
        $is_ok = inside($verb, $PENDING_OK_VERBS);
        $is_bare = and(
          () => !truth($is_choose),
          () => !truth($is_ok),
          () =>
            $_parse_choice(
              $tokens,
              at(at($state, "pending_choice"), "choices"),
            ) != null,
        );
        if (
          truth(
            !truth(
              or(
                () => $is_choose,
                () => $is_ok,
                () => $is_bare,
              ),
            ),
          )
        ) {
          method($skipped, "append", $part);
          continue;
        }
      }
      method($outputs, "append", $_exec_one($state, $part));
    }
    if (truth($skipped)) {
      $note = plus(
        "⏸ 当前有待决策事件，以下指令未执行：",
        method(" | ", "join", $skipped),
      );
      if (truth(method($state, "get", "pending_choice"))) {
        $note = plus(
          $note,
          plus("\n", $_choice_prompt(at($state, "pending_choice"))),
        );
      }
      method($outputs, "append", $note);
    }
    null;
    return method("\n\n", "join", $outputs);
  }
  // engine.py:7206
  function $_take_human_notices($state: any): any {
    let $lines: any;
    let $notices: any;
    $notices = method($state, "get", "pending_human_notices");
    if (truth(!truth(instance($notices, "list")))) {
      $state["pending_human_notices"] = [];
      return [];
    }
    $lines = Array.from(
      (function* (): Generator<any> {
        for (const $item of iter($notices))
          if (
            truth(
              and(
                () => instance($item, "str"),
                () => method($item, "strip"),
              ),
            )
          )
            yield method($item, "strip");
      })(),
    );
    $state["pending_human_notices"] = [];
    if (truth(!truth($lines))) {
      return [];
    }
    return [plus("🤝 人类协作\n", method("\n", "join", $lines))];
  }
  $CHOOSE_VERBS = ["choose", "选择", "选", "决定"];
  $PENDING_OK_VERBS = [
    "help",
    "帮助",
    "?",
    "status",
    "状态",
    "面板",
    "folio",
    "万物志",
    "chronicle",
    "年鉴",
    "look",
    "查看",
    "gaze",
    "凝视",
    "注视",
    "encyclopedia",
    "图鉴",
    "new",
    "reset",
    "新游戏",
    "重开",
    "export",
    "导出",
    "import_save",
    "import",
    "导入",
    "trends",
    "趋势",
    "name",
    "取名",
    "命名",
  ];
  // engine.py:7230
  function $_exec_one($state: any, $part: any): any {
    let $args: any;
    let $events: any;
    let $idx: any;
    let $pc: any;
    let $seed: any;
    let $tokens: any;
    let $verb: any;
    $tokens = method($part, "split");
    $verb = truth($tokens) ? method(at($tokens, 0), "lower") : "";
    $args = slice($tokens, 1, null, null);
    if (truth(method($state, "get", "pending_choice"))) {
      $pc = at($state, "pending_choice");
      if (truth(inside($verb, $CHOOSE_VERBS))) {
        return $_cmd_choose($state, $args);
      }
      if (truth(!inside($verb, $PENDING_OK_VERBS))) {
        $idx = $_parse_choice($tokens, at($pc, "choices"));
        if (truth($idx != null)) {
          return $_cmd_choose($state, $tokens);
        }
        return plus("有一件事在池边等待你的注视。\n", $_choice_prompt($pc));
      }
    }
    if (truth(inside($verb, ["help", "帮助", "?"]))) {
      return $_help_text();
    }
    if (truth(inside($verb, ["gaze", "凝视", "注视"]))) {
      return $_cmd_gaze($state);
    }
    if (truth(inside($verb, $CHOOSE_VERBS))) {
      return $_cmd_choose($state, $args);
    }
    if (truth(inside($verb, ["folio", "万物志"]))) {
      return $_cmd_folio($state);
    }
    if (truth(inside($verb, ["chronicle", "年鉴"]))) {
      return $_cmd_chronicle($state, $args);
    }
    if (truth(inside($verb, ["export", "导出"]))) {
      return $_cmd_export($state, $args);
    }
    if (truth(inside($verb, ["import_save", "import", "导入"]))) {
      return $_cmd_import($state, $args);
    }
    if (truth(inside($verb, ["observe", "看", "观察"]))) {
      $events = $tick($state);
      return $_observe_text($state, $events);
    }
    if (truth(inside($verb, ["wait", "等待", "等"]))) {
      return $_cmd_wait($state, $args);
    }
    if (truth(inside($verb, ["summon", "召唤", "投放"]))) {
      return $_cmd_summon($state, $args);
    }
    if (truth(inside($verb, ["remove", "移除", "清除"]))) {
      return $_cmd_remove($state, $args);
    }
    if (truth(inside($verb, ["feed", "投喂", "喂"]))) {
      return $_cmd_feed($state, $args);
    }
    if (truth(inside($verb, ["clean", "清理", "换水"]))) {
      return $_cmd_clean($state, $args);
    }
    if (truth(inside($verb, ["crack", "凿冰", "凿冰洞"]))) {
      return $_cmd_crack($state, $args);
    }
    if (truth(inside($verb, ["shelter", "落叶床", "落叶"]))) {
      return $_cmd_shelter($state, $args);
    }
    if (truth(inside($verb, ["status", "状态", "面板"]))) {
      return $_cmd_status($state);
    }
    if (truth(inside($verb, ["encyclopedia", "图鉴"]))) {
      return $_cmd_encyclopedia($state);
    }
    if (truth(inside($verb, ["look", "查看"]))) {
      return $_cmd_look($state, $args);
    }
    if (truth(inside($verb, ["trends", "趋势"]))) {
      return $_cmd_trends($state);
    }
    if (truth(inside($verb, ["name", "取名", "命名"]))) {
      return $_cmd_name($state, $args);
    }
    if (truth(inside($verb, ["new", "reset", "新游戏", "重开"]))) {
      $seed = truth(
        and(
          () => $args,
          () => method(method(at($args, 0), "lstrip", "-"), "isdigit"),
        ),
      )
        ? $int(at($args, 0))
        : 12345;
      $new_game($seed);
      return mod(
        "🌊 新池初成（seed=%d）。一池清水，静待你的第一笔。\n万物始于水中微光——也许，从最简单的绿开始。",
        $seed,
      );
    }
    return mod("未知指令：%s（输入 help 查看可用指令）", $verb);
  }
  // engine.py:7297
  function $_advance($state: any, $days: any): any {
    let $_: any;
    let $actual: any;
    let $aw: any;
    let $cnt: any;
    let $ev: any;
    let $events: any;
    let $fish_taken: any;
    let $fm: any;
    let $hit: any;
    let $hunt_hit: any;
    let $hunt_miss: any;
    let $key_events: any;
    let $lines: any;
    let $meta: any;
    let $miss: any;
    let $morph: any;
    let $parts: any;
    let $paused_choice: any;
    let $prey: any;
    let $seg: any;
    let $segs: any;
    let $sub: any;
    let $tag: any;
    let $visits: any;
    let $vname: any;
    let $who: any;
    let $who_all: any;
    $state["pending_pause"] = null;
    $key_events = [];
    $morph = {};
    $visits = {};
    $hunt_hit = {};
    $hunt_miss = {};
    $fish_taken = 0;
    $actual = 0;
    $paused_choice = false;
    for ($_ of iter($range($days))) {
      $events = $tick($state);
      $actual = plus($actual, 1);
      at($state, "flags")["days_no_intervention"] = plus(
        at(at($state, "flags"), "days_no_intervention"),
        1,
      );
      for ($ev of iter($events)) {
        $meta = $_classify_event($ev);
        $tag = at($meta, "tag");
        if (truth(eq($tag, "lifecycle"))) {
          if (truth(at($meta, "into"))) {
            $morph[at($meta, "into")] = plus(
              method($morph, "get", at($meta, "into"), 0),
              at($meta, "count"),
            );
          } else {
            method(
              $key_events,
              "append",
              mod("第%d天 %s", [at($state, "turn"), at($meta, "body")]),
            );
          }
        } else {
          if (truth(eq($tag, "visitor"))) {
            $sub = at($meta, "subject");
            if (truth($sub)) {
              $visits[$sub] = plus(method($visits, "get", $sub, 0), 1);
            }
            if (truth(eq($sub, "翠鸟"))) {
              $fm = regex("search", "(\\d+)\\s*条鲫鱼", at($meta, "body"));
              if (truth($fm)) {
                $fish_taken = plus($fish_taken, $int(method($fm, "group", 1)));
              }
            }
          } else {
            if (truth(eq($tag, "settler_hunt"))) {
              $who = or(
                () => method($meta, "get", "subject"),
                () => "定居者",
              );
              $hunt_hit[$who] = plus(method($hunt_hit, "get", $who, 0), 1);
            } else {
              if (truth(eq($tag, "settler_miss"))) {
                $who = or(
                  () => method($meta, "get", "subject"),
                  () => "定居者",
                );
                $hunt_miss[$who] = plus(method($hunt_miss, "get", $who, 0), 1);
              } else {
                if (
                  truth(
                    inside($tag, [
                      "crisis",
                      "disaster",
                      "legend",
                      "achievement",
                      "discover",
                      "settler",
                      "settler_leave",
                      "settler_birth",
                      "report",
                      "eutrophication",
                    ]),
                  )
                ) {
                  method(
                    $key_events,
                    "append",
                    mod("第%d天 %s", [at($state, "turn"), at($meta, "body")]),
                  );
                }
              }
            }
          }
        }
      }
      if (truth(method($state, "get", "pending_choice"))) {
        $state["pending_wait_days"] = $days - $actual;
        $paused_choice = true;
        break;
      }
      if (truth(at($state, "pending_pause"))) {
        break;
      }
    }
    $lines = [
      mod("⏩ 推进了 %d 天（第 %d 天 · %s）", [
        $actual,
        at($state, "turn"),
        at($state, "season"),
      ]),
    ];
    if (truth($key_events)) {
      method($lines, "append", "期间关键事件：");
      method(
        $lines,
        "extend",
        (function* (): Generator<any> {
          for (const $e of iter($key_events)) yield plus("  ", $e);
        })(),
      );
    }
    if (truth($morph)) {
      $seg = method(
        "；",
        "join",
        (function* (): Generator<any> {
          for (const [$into, $n] of iter(method($morph, "items")))
            yield mod("%d 只陆续蜕变，羽化为%s", [$n, $into]);
        })(),
      );
      method($lines, "append", plus(plus("这段时间，", $seg), "。"));
    }
    if (truth($visits)) {
      $parts = [];
      for ([$vname, $cnt] of iter(method($visits, "items"))) {
        if (
          truth(
            and(
              () => eq($vname, "翠鸟"),
              () => $fish_taken,
            ),
          )
        ) {
          method(
            $parts,
            "append",
            mod("翠鸟来过 %d 次，叼走 %d 条鲫鱼", [$cnt, $fish_taken]),
          );
        } else {
          method($parts, "append", mod("%s来访 %d 次", [$vname, $cnt]));
        }
      }
      method(
        $lines,
        "append",
        plus(plus("期间", method("；", "join", $parts)), "。"),
      );
    }
    if (
      truth(
        or(
          () => $hunt_hit,
          () => $hunt_miss,
        ),
      )
    ) {
      $who_all = $list(fromkeys(plus($list($hunt_hit), $list($hunt_miss))));
      $segs = [];
      for ($who of iter($who_all)) {
        $hit = method($hunt_hit, "get", $who, 0);
        $miss = method($hunt_miss, "get", $who, 0);
        $prey = truth(eq($who, "苍鹭")) ? "泥鳅或鲫鱼" : "鲫鱼";
        method(
          $segs,
          "append",
          mod("%s捕到了 %d 条%s，扑空了 %d 次", [$who, $hit, $prey, $miss]),
        );
      }
      method(
        $lines,
        "append",
        plus(plus("期间", method("；", "join", $segs)), "。"),
      );
    }
    $aw = method($state, "get", "active_weather");
    if (truth($aw)) {
      method(
        $lines,
        "append",
        mod("⛅ %s仍在持续（第 %d/%d 天）。", [
          at($aw, "kind"),
          at($aw, "elapsed"),
          at($aw, "duration"),
        ]),
      );
    }
    if (truth(method($state, "get", "diseases"))) {
      method(
        $lines,
        "append",
        plus(
          plus(
            "🦠 疫病进行中：",
            method(
              "、",
              "join",
              (function* (): Generator<any> {
                for (const [$n, $d] of iter(
                  method(at($state, "diseases"), "items"),
                ))
                  yield mod("%s(第%d/%d天)", [
                    $n,
                    at($d, "elapsed"),
                    at($d, "duration"),
                  ]);
              })(),
            ),
          ),
          "。",
        ),
      );
    }
    if (truth($paused_choice)) {
      method($lines, "append", "⏸ 池塘边发生了一件需要你决定的事：");
      method($lines, "append", $_choice_prompt(at($state, "pending_choice")));
    } else {
      if (truth(at($state, "pending_pause"))) {
        method(
          $lines,
          "append",
          mod("⚠️ 自动暂停：%s", at($state, "pending_pause")),
        );
        $state["pending_pause"] = null;
      } else {
        if (
          truth(
            !truth(
              or(
                () => $key_events,
                () => $morph,
                () => $visits,
                () => $hunt_hit,
                () => $hunt_miss,
              ),
            ),
          )
        ) {
          method($lines, "append", "日子平静地流过，无事发生。");
        }
      }
    }
    return method("\n", "join", $lines);
  }
  $MAX_WAIT_DAYS = 7;
  // engine.py:7396
  function $_cmd_wait($state: any, $args: any): any {
    let $days: any;
    let $n: any;
    let $notice: any;
    let $text: any;
    $days = 1;
    if (
      truth(
        and(
          () => $args,
          () => method(method(at($args, 0), "lstrip", "-"), "isdigit"),
        ),
      )
    ) {
      $n = $int(at($args, 0));
      if (truth($n <= 0)) {
        return "至少等待 1 天。";
      }
      $days = $n;
    }
    $state["pending_wait_days"] = 0;
    $notice = "";
    if (truth($days > $MAX_WAIT_DAYS)) {
      $days = $MAX_WAIT_DAYS;
      $notice = "一次最多观望七日，已为你观望七日。\n";
    }
    $text = $_advance($state, $days);
    return plus(plus(plus($notice, $text), "\n"), $_status_bar($state));
  }
  // engine.py:7413
  function $_cmd_choose($state: any, $args: any): any {
    let $evs: any;
    let $idx: any;
    let $lines: any;
    let $msg: any;
    let $opts: any;
    let $pc: any;
    let $remaining: any;
    $pc = method($state, "get", "pending_choice");
    if (truth(!truth($pc))) {
      return "此刻无事发生。";
    }
    $idx = $_parse_choice($args, at($pc, "choices"));
    if (truth($idx == null)) {
      $opts = method(
        " 或 ",
        "join",
        (function* (): Generator<any> {
          for (const [$i, $lab] of iter($enumerate(at($pc, "choices"))))
            yield mod("choose %d (%s)", [plus($i, 1), $lab]);
        })(),
      );
      return mod("无法识别你的选择。请输入 %s。", $opts);
    }
    $evs = [];
    $msg = $_resolve_choice($state, $pc, $idx, $evs);
    $state["pending_choice"] = null;
    $state["log"] = [];
    $_mark_intervention($state, true);
    $lines = [plus("🫳 ", $msg)];
    method($lines, "extend", $_render_events($evs));
    $remaining = method($state, "get", "pending_wait_days", 0);
    $state["pending_wait_days"] = 0;
    if (truth($remaining > 0)) {
      method(
        $lines,
        "append",
        mod("（还有 %d 天未推进，输入 wait %d 继续）", [
          $remaining,
          $remaining,
        ]),
      );
    }
    method($lines, "append", $_status_bar($state));
    return method("\n", "join", $lines);
  }
  // engine.py:7438
  function $_cmd_summon($state: any, $args: any): any {
    let $disc: any;
    let $env: any;
    let $et: any;
    let $lines: any;
    let $ms: any;
    let $name: any;
    let $new_pop: any;
    let $qty: any;
    let $shock: any;
    if (truth(!truth($args))) {
      return "用法：summon [物种] [数量]";
    }
    $name = $_resolve_species(at($args, 0));
    $qty = 10;
    if (
      truth(
        and(
          () => $len($args) >= 2,
          () => method(method(at($args, 1), "lstrip", "-"), "isdigit"),
        ),
      )
    ) {
      $qty = $int(at($args, 1));
      if (truth($qty <= 0)) {
        return "数量必须大于零。";
      }
    }
    if (truth($name == null)) {
      return mod("你投下%s，它在水中闪烁一下，便消散了。", at($args, 0));
    }
    if (truth(!inside($name, method($state, "get", "unlocked_species", [])))) {
      return "造物名册中尚无此物种的记录。";
    }
    $et = method(method($state, "get", "extinct_turn", {}), "get", $name);
    if (
      truth(
        and(
          () => $et != null,
          () => at($state, "turn") - $et < 15,
        ),
      )
    ) {
      return mod(
        "这片水域还留着它们消失的痕迹，现在还不是重新引入的时候。（还需等待 %d 天）",
        15 - (at($state, "turn") - $et),
      );
    }
    $new_pop = plus(method(at($state, "populations"), "get", $name, 0), $qty);
    at($state, "populations")[$name] = $new_pop;
    if (truth(!inside($name, at($state, "seen")))) {
      method(at($state, "seen"), "append", $name);
    }
    $ms = at($state, "max_seen");
    if (truth($new_pop > method($ms, "get", $name, 0))) {
      $ms[$name] = $new_pop;
    }
    $_mark_intervention($state, true);
    $disc = [];
    $_unlock($state, $disc, "初生之池");
    $shock = null;
    if (truth($qty > 50)) {
      $env = at($state, "env");
      $env["dissolved_oxygen"] = $max(
        0.0,
        at($env, "dissolved_oxygen") - times(0.1, floorDiv($qty, 10)),
      );
      $env["turbidity"] = $_clamp(plus(at($env, "turbidity"), 0.05), 0.0, 1.0);
      $shock = "大量生灵涌入池塘，水面一阵骚动，水底的溶氧被搅得跌了一截。";
    }
    $_check_discovery($state, $disc);
    $lines = [
      mod("✋ 你向池塘投放了 %d 个「%s」（%s）。", [
        $qty,
        $name,
        at(at($SPECIES, $name), "space"),
      ]),
    ];
    if (truth($shock)) {
      method($lines, "append", $shock);
    }
    method($lines, "extend", $_render_events($disc));
    return method("\n", "join", $lines);
  }
  // engine.py:7487
  function $_cmd_remove($state: any, $args: any): any {
    let $cur: any;
    let $msg: any;
    let $name: any;
    let $qty: any;
    let $s: any;
    let $shown: any;
    let $target: any;
    if (truth(!truth($args))) {
      return "用法：remove [物种] [数量]";
    }
    $target = method(at($args, 0), "strip");
    for ($s of iter($list(at($state, "settlers")))) {
      if (
        truth(
          or(
            () => eq(at($s, "name"), $target),
            () => eq($_resolve_species($target), at($s, "name")),
          ),
        )
      ) {
        method(at($state, "settlers"), "remove", $s);
        $_mark_intervention($state, true);
        $_chronicle(
          $state,
          mod("你将%s送出池塘，它头也不回地走了。", at($s, "name")),
        );
        return mod(
          "🚪 你驱离了「%s」。它沿着岸边，慢慢走远，没有回头。",
          at($s, "name"),
        );
      }
    }
    $name = $_resolve_species(at($args, 0));
    if (
      truth(
        or(
          () => $name == null,
          () => !inside($name, at($state, "populations")),
        ),
      )
    ) {
      return mod("池塘里没有「%s」。", at($args, 0));
    }
    $cur = at(at($state, "populations"), $name);
    $shown = $_ipop($state, $name);
    if (truth($shown <= 0)) {
      return mod("池塘里没有「%s」。", at($args, 0));
    }
    if (
      truth(
        and(
          () => $len($args) >= 2,
          () => method(method(at($args, 1), "lstrip", "-"), "isdigit"),
        ),
      )
    ) {
      $qty = $min($shown, $max(0, $int(at($args, 1))));
    } else {
      $qty = $shown;
    }
    if (truth($qty <= 0)) {
      return "移除数量必须大于零。";
    }
    at($state, "populations")[$name] = truth($qty >= $shown)
      ? 0.0
      : $max(0.0, $cur - $qty);
    $_mark_intervention($state, true);
    $msg = mod("🗑 你从池塘移除了 %d 个「%s」（不可逆）。", [$qty, $name]);
    if (
      truth(
        and(
          () => eq($name, "田鼠"),
          () => $_calm_rat_plague($state),
        ),
      )
    ) {
      $msg = plus($msg, " 洞口随即安静下来——鼠患成功平息。");
    }
    return $msg;
  }
  // engine.py:7521
  function $_cmd_feed($state: any, $args: any): any {
    let $det: any;
    let $env: any;
    let $has_fish: any;
    let $lines: any;
    let $mult: any;
    let $qty: any;
    $env = at($state, "env");
    $qty = 1;
    if (
      truth(
        and(
          () => $args,
          () => method(method(at($args, 0), "lstrip", "-"), "isdigit"),
        ),
      )
    ) {
      $qty = $max(1, $int(at($args, 0)));
    }
    $det = at($env, "detritus");
    $mult = truth($det > 80) ? 3.0 : truth($det > 40) ? 2.0 : 1.0;
    $env["nutrients"] = plus(at($env, "nutrients"), times(15, $qty));
    $env["detritus"] = plus(
      at($env, "detritus"),
      times(times(25, $qty), $mult),
    );
    at($state, "populations")["水蚤"] = times(
      at(at($state, "populations"), "水蚤"),
      1.05,
    );
    $_mark_intervention($state, true);
    $has_fish = $any(
      (function* (): Generator<any> {
        for (const $f of iter($FISH))
          yield method(at($state, "populations"), "get", $f, 0) >= 1;
      })(),
    );
    if (truth($has_fish)) {
      $lines = [
        mod(
          "🍚 你向池塘投喂了 %d 份饲料。鱼儿争食，未吃完的沉入水底，慢慢腐解，水底多了一层沉淀。",
          $qty,
        ),
      ];
    } else {
      $lines = [
        mod(
          "🍚 你向池塘投喂了 %d 份饲料。饲料沉入水底，慢慢腐解，水底多了一层沉淀。",
          $qty,
        ),
      ];
    }
    if (truth($det > 80)) {
      method(
        $lines,
        "append",
        "水已经发浑发腥了，沉底的腐泥一层压着一层。再这么喂下去，水迟早会臭。",
      );
    } else {
      if (truth($det > 40)) {
        method(
          $lines,
          "append",
          "水色比先前浊了些。喂下去的料有不少没被吃掉，正在水底慢慢沤着。",
        );
      }
    }
    return method("\n", "join", $lines);
  }
  $CLEAN_DISEASE_HINT = [
    "水清了一些，那些翻着肚皮的影子没有再增加。",
    "浑水带走了一些东西，或许也带走了一些不好的。",
    "换过水之后，病鱼的动静似乎没那么密了。",
  ];
  // engine.py:7556
  function $_cmd_clean($state: any, $args: any): any {
    let $d_lost: any;
    let $daphnia_before: any;
    let $l_lost: any;
    let $larva_before: any;
    let $lines: any;
    let $losses: any;
    let $pop: any;
    let $r: any;
    $pop = at($state, "populations");
    $daphnia_before = $_ipop($state, "水蚤");
    $larva_before = $_ipop($state, "孑孓");
    $pop["水藻"] = times(at($pop, "水藻"), 0.4);
    $pop["水蚤"] = times(at($pop, "水蚤"), 0.5);
    $pop["孑孓"] = times(at($pop, "孑孓"), 0.5);
    $pop["细菌"] = times(at($pop, "细菌"), 0.5);
    at($state, "env")["detritus"] = times(
      at(at($state, "env"), "detritus"),
      0.7,
    );
    at($state, "env")["nutrients"] = times(
      at(at($state, "env"), "nutrients"),
      0.7,
    );
    at($state, "env")["turbidity"] = $_clamp(
      at(at($state, "env"), "turbidity") - 0.2,
      0,
      1,
    );
    at($state, "env")["dissolved_oxygen"] = $min(
      plus(at(at($state, "env"), "dissolved_oxygen"), 1.5),
      12.0,
    );
    $_chain_set($state, "sanitized", 3);
    $_mark_intervention($state, true);
    $lines = [
      "🧹 你捞走水藻，换了水。池水清澈起来，但许多微小的生命也随着水流走了。",
    ];
    $losses = [];
    $d_lost = $daphnia_before - $_ipop($state, "水蚤");
    $l_lost = $larva_before - $_ipop($state, "孑孓");
    if (truth($d_lost > 0)) {
      method($losses, "append", mod("约 %d 只水蚤", $d_lost));
    }
    if (truth($l_lost > 0)) {
      method($losses, "append", mod("约 %d 只孑孓", $l_lost));
    }
    if (truth($losses)) {
      method(
        $lines,
        "append",
        plus(plus("清理带走了", method("和", "join", $losses)), "。"),
      );
    }
    if (truth(method($state, "get", "diseases"))) {
      $r = $rng_from($state);
      method($lines, "append", $_pick($r, $CLEAN_DISEASE_HINT));
      $commit_rng($state, $r);
    }
    return method("\n", "join", $lines);
  }
  // engine.py:7593
  function $_ice_crack_attempt($state: any, $side: any): any {
    let $f: any;
    let $joint: any;
    let $newly_opened: any;
    let $r: any;
    let $side_key: any;
    let $success: any;
    let $turn: any;
    $f = at($state, "flags");
    $turn = at($state, "turn");
    if (truth(!eq(method($f, "get", "ice_attempt_day"), $turn))) {
      $f["ice_attempt_day"] = $turn;
      $f["ice_human_attempted"] = false;
      $f["ice_ai_attempted"] = false;
      $f["ice_attempt_roll"] = null;
      $f["ice_attempt_success"] = false;
    }
    $side_key = truth(eq($side, "human"))
      ? "ice_human_attempted"
      : "ice_ai_attempted";
    if (truth(method($f, "get", $side_key))) {
      return null;
    }
    $f[$side_key] = true;
    $f["crack_count"] = plus(method($f, "get", "crack_count", 0), 1);
    if (truth(eq($side, "human"))) {
      $f["human_crack_count"] = plus(
        method($f, "get", "human_crack_count", 0),
        1,
      );
    }
    if (truth(method($f, "get", "ice_attempt_roll") == null)) {
      $r = $rng_from($state);
      $f["ice_attempt_roll"] = method($r, "random");
      $commit_rng($state, $r);
    }
    $joint = $bool(
      and(
        () => method($f, "get", "ice_human_attempted"),
        () => method($f, "get", "ice_ai_attempted"),
      ),
    );
    $success = at($f, "ice_attempt_roll") < (truth($joint) ? 0.85 : 0.4);
    $newly_opened = and(
      () => $success,
      () => !truth(method($f, "get", "ice_attempt_success")),
    );
    $f["ice_attempt_success"] = $bool(
      or(
        () => method($f, "get", "ice_attempt_success"),
        () => $success,
      ),
    );
    if (truth($newly_opened)) {
      $_chain_set($state, "ice_hole", 4);
    }
    return {
      ["success"]: at($f, "ice_attempt_success"),
      ["joint"]: $joint,
      ["newly_opened"]: $newly_opened,
      ["roll"]: at($f, "ice_attempt_roll"),
    };
  }
  // engine.py:7629
  function $_cmd_crack($state: any, $args: any): any {
    let $env: any;
    let $f: any;
    let $lines: any;
    let $outcome: any;
    let $r: any;
    let $who: any;
    $f = at($state, "flags");
    $env = at($state, "env");
    if (
      truth(
        or(
          () => !eq(at($state, "season"), "冬"),
          () => !truth(method($f, "get", "ice_on")),
        ),
      )
    ) {
      return "现在不需要凿冰。";
    }
    if (
      truth(
        and(
          () => eq(method($f, "get", "ice_attempt_day"), at($state, "turn")),
          () => method($f, "get", "ice_ai_attempted"),
        ),
      )
    ) {
      return "今天我已经试过一次了，等明天冰面重新稳定下来再试。";
    }
    if (truth(at($env, "detritus") < 5)) {
      return "碎屑不足。";
    }
    $env["detritus"] = at($env, "detritus") - 5;
    $outcome = $_ice_crack_attempt($state, "ai");
    $who = truth(at($outcome, "joint"))
      ? "今天你和我都试过了，联合判定"
      : "今天只有我尝试，单独判定";
    if (truth(at($outcome, "success"))) {
      $r = $rng_from($state);
      $lines = [
        plus("🧊 ", $_gaze_pick($state, $r, at($CRACK_ACTION, "op"))),
        mod("%s成功；冰洞会维持三天。", $who),
      ];
      $f["crack_hint_due"] = plus(
        at($state, "turn"),
        method($r, "randint", 2, 3),
      );
      $f["crack_hint_idx"] = method(
        $r,
        "randint",
        0,
        $len(at($CRACK_ACTION, "hint")) - 1,
      );
      $f["crack_hint_pending"] = true;
      $commit_rng($state, $r);
    } else {
      $lines = [mod("🧊 冰层只崩开几道白纹，凿子没能穿透。%s失败。", $who)];
    }
    $_mark_intervention($state, true);
    return method("\n", "join", $lines);
  }
  // engine.py:7657
  function $_cmd_shelter($state: any, $args: any): any {
    let $days_left: any;
    let $env: any;
    let $f: any;
    let $lines: any;
    let $r: any;
    $f = at($state, "flags");
    $env = at($state, "env");
    if (truth(!eq(at($state, "season"), "冬"))) {
      return "现在不需要落叶床。";
    }
    if (truth(method($f, "get", "shelter_used"))) {
      return "今冬已经铺过落叶床了。";
    }
    if (truth(at($env, "detritus") < 20)) {
      return "碎屑不足，至少需要 20。";
    }
    $r = $rng_from($state);
    $env["detritus"] = at($env, "detritus") - 20;
    $f["shelter_used"] = true;
    $days_left = $SEASON_LEN - mod(at($state, "turn"), $SEASON_LEN);
    $_chain_set($state, "shelter", $max(1, $days_left));
    $lines = [plus("🍂 ", $_gaze_pick($state, $r, at($SHELTER_ACTION, "op")))];
    $f["shelter_hint_due"] = plus(
      at($state, "turn"),
      method($r, "randint", 4, 5),
    );
    $f["shelter_hint_idx"] = method(
      $r,
      "randint",
      0,
      $len(at($SHELTER_ACTION, "hint")) - 1,
    );
    $f["shelter_hint_pending"] = true;
    $_mark_intervention($state, true);
    $commit_rng($state, $r);
    return method("\n", "join", $lines);
  }
  // engine.py:7687
  function $_winter_action_hints($state: any): any {
    let $f: any;
    let $out: any;
    let $turn: any;
    $f = at($state, "flags");
    $turn = at($state, "turn");
    $out = [];
    if (
      truth(
        and(
          () => method($f, "get", "crack_hint_pending"),
          () => $turn >= method($f, "get", "crack_hint_due", plus($turn, 1)),
        ),
      )
    ) {
      method(
        $out,
        "append",
        at(
          at($CRACK_ACTION, "hint"),
          mod(
            method($f, "get", "crack_hint_idx", 0),
            $len(at($CRACK_ACTION, "hint")),
          ),
        ),
      );
      $f["crack_hint_pending"] = false;
    }
    if (
      truth(
        and(
          () => method($f, "get", "shelter_hint_pending"),
          () => $turn >= method($f, "get", "shelter_hint_due", plus($turn, 1)),
        ),
      )
    ) {
      method(
        $out,
        "append",
        at(
          at($SHELTER_ACTION, "hint"),
          mod(
            method($f, "get", "shelter_hint_idx", 0),
            $len(at($SHELTER_ACTION, "hint")),
          ),
        ),
      );
      $f["shelter_hint_pending"] = false;
    }
    return $out;
  }
  // engine.py:7701
  function $_cmd_status($state: any): any {
    let $arrive_day: any;
    let $aw: any;
    let $best: any;
    let $by_troph: any;
    let $comment: any;
    let $de_a: any;
    let $dims: any;
    let $do_a: any;
    let $env: any;
    let $hy: any;
    let $inv: any;
    let $label: any;
    let $lines: any;
    let $locked: any;
    let $name: any;
    let $names: any;
    let $nu_a: any;
    let $pc: any;
    let $pe: any;
    let $pop: any;
    let $s: any;
    let $score: any;
    let $seg: any;
    let $species_counts: any;
    let $tag: any;
    let $tail: any;
    let $troph: any;
    let $troph_label: any;
    let $unlocked: any;
    let $word: any;
    let $worst: any;
    $pop = at($state, "populations");
    $env = at($state, "env");
    $lines = ["═══ 详细状态面板 ═══"];
    method(
      $lines,
      "append",
      mod("第 %d 天 · %s季 · 第 %d 年 · %s", [
        at($state, "turn"),
        at($state, "season"),
        plus(floorDiv(at($state, "turn"), $YEAR_LEN), 1),
        method($state, "get", "weather", "晴"),
      ]),
    );
    method($lines, "append", "─ 环境参数 ─");
    $pe = or(
      () => method($state, "get", "prev_env"),
      () => ({}),
    );
    $do_a = $_trend_arrow(
      at($env, "dissolved_oxygen"),
      method($pe, "get", "dissolved_oxygen"),
    );
    $nu_a = $_trend_arrow(
      at($env, "nutrients"),
      method($pe, "get", "nutrients"),
      0.5,
    );
    $de_a = $_trend_arrow(
      at($env, "detritus"),
      method($pe, "get", "detritus"),
      0.5,
    );
    method(
      $lines,
      "append",
      mod("  水温 %.1f℃ | 溶氧 %.1f %s mg/L | 光照 %.2f", [
        at($env, "water_temp"),
        at($env, "dissolved_oxygen"),
        $do_a,
        at($env, "light"),
      ]),
    );
    method(
      $lines,
      "append",
      mod("  营养盐 %.0f %s | 有机碎屑 %.0f %s | 浑浊度 %.2f", [
        at($env, "nutrients"),
        $nu_a,
        at($env, "detritus"),
        $de_a,
        at($env, "turbidity"),
      ]),
    );
    method($lines, "append", "─ 种群数量 ─（仅显示已解锁物种）");
    $unlocked = $_unlocked_set($state);
    $by_troph = {};
    for ($name of iter($RESIDENT_SPECIES)) {
      method(
        method($by_troph, "setdefault", at(at($SPECIES, $name), "trophic"), []),
        "append",
        $name,
      );
    }
    $troph_label = {
      ["producer"]: "生产者",
      ["primary"]: "初级消费者",
      ["secondary"]: "次级消费者",
      ["apex"]: "顶级捕食者",
      ["decomposer"]: "分解者",
    };
    for ($troph of iter([
      "producer",
      "primary",
      "secondary",
      "apex",
      "decomposer",
    ])) {
      $names = Array.from(
        (function* (): Generator<any> {
          for (const $n of iter(method($by_troph, "get", $troph, [])))
            if (truth(inside($n, $unlocked))) yield $n;
        })(),
      );
      $locked = Array.from(
        (function* (): Generator<any> {
          for (const $n of iter(method($by_troph, "get", $troph, [])))
            if (truth(!inside($n, $unlocked))) yield $n;
        })(),
      );
      $seg = or(
        () =>
          method(
            "  ",
            "join",
            (function* (): Generator<any> {
              for (const $n of iter($names))
                yield mod("%s:%d", [$n, $_ipop($state, $n)]);
            })(),
          ),
        () => "（暂无）",
      );
      $tail = truth($locked) ? mod("  ＋%d 未解锁(???)", $len($locked)) : "";
      method(
        $lines,
        "append",
        mod("  [%s] %s%s", [at($troph_label, $troph), $seg, $tail]),
      );
    }
    if (truth(method($state, "get", "settlers"))) {
      method($lines, "append", "─ 定居者 ─（独立个体，不计入上方种群）");
      $species_counts = {};
      for ($s of iter(at($state, "settlers"))) {
        $species_counts[at($s, "name")] = plus(
          method($species_counts, "get", at($s, "name"), 0),
          1,
        );
      }
      for ($s of iter(at($state, "settlers"))) {
        $label = $_settler_label($s);
        $arrive_day = method($s, "get", "arrive_day", 0);
        $label = mod("[D-%d] %s", [$arrive_day, $label]);
        if (truth(method($s, "get", "juvenile"))) {
          $tag = "幼体";
        } else {
          if (truth(method($s, "get", "hibernating"))) {
            $tag = "冬眠中";
          } else {
            $tag = mod("居 %d 天", at($s, "age"));
          }
        }
        method(
          $lines,
          "append",
          mod("  %s · %s · %s", [
            $label,
            $tag,
            $_health_word(at($s, "health")),
          ]),
        );
      }
    }
    $aw = method($state, "get", "active_weather");
    if (truth($aw)) {
      method($lines, "append", "─ 天气 ─");
      method(
        $lines,
        "append",
        mod("  ⛅ %s进行中（第 %d/%d 天）", [
          at($aw, "kind"),
          at($aw, "elapsed"),
          at($aw, "duration"),
        ]),
      );
    }
    $inv = $_active_invasion($state);
    if (truth($inv)) {
      method($lines, "append", "─ 灾害 ─");
      method($lines, "append", mod("  ⛈ %s进行中", $inv));
    }
    $hy = method(at($state, "flags"), "get", "water_hyacinth");
    if (
      truth(
        and(
          () => instance($hy, "dict"),
          () => at($state, "turn") >= plus(method($hy, "get", "day", 0), 3),
        ),
      )
    ) {
      method(
        $lines,
        "append",
        mod(
          "  ⛈ 水葫芦覆盖 %.0f%%",
          times(method($hy, "get", "cover", 0.0), 100),
        ),
      );
    }
    method(
      $lines,
      "append",
      mod("已解锁成就：%d/%d", [
        $len(at($state, "achievements")),
        $len($ACHIEVEMENTS),
      ]),
    );
    $pc = method($state, "get", "pending_choice");
    if (truth($pc)) {
      method($lines, "append", "⏳ 当前有 1 条待决策事件（输入 choose 查看）");
    }
    [$score, $word, $dims] = $_pond_score($state);
    $best = $max($dims, { key: ($k: any) => at($dims, $k) });
    $worst = $min($dims, { key: ($k: any) => at($dims, $k) });
    $comment = $word;
    if (truth(at($dims, $best) - at($dims, $worst) > 20)) {
      $comment = plus($comment, $_pick_t($state, at($DIMENSION_GOOD, $best)));
      $comment = plus(
        $comment,
        plus("不过", $_pick_t($state, at($DIMENSION_BAD, $worst))),
      );
    }
    method($lines, "append", mod("🌡 池塘评分：%d/100。%s", [$score, $comment]));
    method($lines, "append", $_status_bar($state));
    return method("\n", "join", $lines);
  }
  // engine.py:7777
  function $_visitor_seen($state: any, $folio_keys: any): any {
    let $book: any;
    let $cod: any;
    let $k: any;
    let $recs: any;
    $cod = at($state, "folio");
    for ($book of iter(["visitors", "events"])) {
      $recs = method($cod, "get", $book, {});
      for ($k of iter($folio_keys)) {
        if (
          truth(method(method($recs, "get", $k, {}), "get", "count", 0) > 0)
        ) {
          return true;
        }
      }
    }
    return false;
  }
  // engine.py:7788
  function $_visitor_codex_lines($state: any): any {
    let $h: any;
    let $hint_pool: any;
    let $lines: any;
    let $picks: any;
    let $r: any;
    let $recorded: any;
    let $total: any;
    let $unseen: any;
    $total = $len($VISITOR_DEX);
    $recorded = Array.from(
      (function* (): Generator<any> {
        for (const [$name, $keys] of iter($VISITOR_DEX))
          if (truth($_visitor_seen($state, $keys))) yield $name;
      })(),
    );
    $unseen = Array.from(
      (function* (): Generator<any> {
        for (const [$name, $keys] of iter($VISITOR_DEX))
          if (truth(!truth($_visitor_seen($state, $keys)))) yield $name;
      })(),
    );
    $lines = [mod("🦅 访客（已记录 %d / %d 种）", [$len($recorded), $total])];
    method(
      $lines,
      "append",
      plus(
        "  已记录：",
        truth($recorded)
          ? method("、", "join", $recorded)
          : "（还没有访客来过）",
      ),
    );
    if (truth($unseen)) {
      method(
        $lines,
        "append",
        mod("  未记录：还有 %d 种生灵从未造访过这片池塘。", $len($unseen)),
      );
    }
    $hint_pool = Array.from(
      (function* (): Generator<any> {
        for (const $n of iter($unseen))
          if (truth(inside($n, $VISITOR_HINTS))) yield at($VISITOR_HINTS, $n);
      })(),
    );
    if (truth($hint_pool)) {
      $r = rng(at($state, "turn"));
      $picks = $_gaze_sample($r, $hint_pool, 3);
      method($lines, "append", "——传闻——");
      for ($h of iter($picks)) {
        method($lines, "append", mod("「%s」", $h));
      }
    }
    return $lines;
  }
  // engine.py:7809
  function $_cmd_encyclopedia($state: any): any {
    let $achievements: any;
    let $appeared: any;
    let $cond: any;
    let $hidden: any;
    let $lines: any;
    let $mark: any;
    let $name: any;
    let $seen: any;
    let $unlocked: any;
    let $unlocked_count: any;
    $unlocked = $_unlocked_set($state);
    $seen = method($state, "get", "seen", []);
    $appeared = Array.from(
      (function* (): Generator<any> {
        for (const $n of iter($RESIDENT_SPECIES))
          if (
            truth(
              and(
                () => inside($n, $seen),
                () => inside($n, $unlocked),
              ),
            )
          )
            yield $n;
      })(),
    );
    $lines = ["📖 图鉴"];
    method(
      $lines,
      "append",
      "（已出现 = 曾在池塘中存活过；已解锁 = 可用 summon 投放）",
    );
    method(
      $lines,
      "append",
      mod("已出现物种（%d/%d）：", [$len($appeared), $len($RESIDENT_SPECIES)]),
    );
    method(
      $lines,
      "append",
      plus(
        "  ",
        truth($appeared) ? method("、", "join", $appeared) : "（暂无）",
      ),
    );
    $hidden = $len($RESIDENT_SPECIES) - $len($appeared);
    if (truth($hidden)) {
      method(
        $lines,
        "append",
        mod("  尚未现身：%d 种（??? —— 还在水底的迷雾里等待被解锁）", $hidden),
      );
    }
    method($lines, "append", "");
    method($lines, "extend", $_visitor_codex_lines($state));
    method($lines, "append", "");
    $achievements = $_visible_achievements($state);
    $unlocked_count = $sum(
      (function* (): Generator<any> {
        for (const [$name, $_cond] of iter($achievements))
          yield inside($name, at($state, "achievements"));
      })(),
    );
    method(
      $lines,
      "append",
      mod("🏆 成就（%d/%d）：", [$unlocked_count, $len($achievements)]),
    );
    for ([$name, $cond] of iter($achievements)) {
      $mark = truth(inside($name, at($state, "achievements"))) ? "✅" : "🔒";
      method($lines, "append", mod("  %s %s —— %s", [$mark, $name, $cond]));
    }
    return method("\n", "join", $lines);
  }
  // engine.py:7834
  function $_cmd_folio($state: any): any {
    let $appeared: any;
    let $cod: any;
    let $current: any;
    let $day_text: any;
    let $days: any;
    let $e: any;
    let $ext: any;
    let $fd: any;
    let $first: any;
    let $here: any;
    let $key: any;
    let $lines: any;
    let $ms: any;
    let $name: any;
    let $note: any;
    let $peak: any;
    let $rec: any;
    let $residents: any;
    let $shown: any;
    let $state_word: any;
    let $summonable: any;
    let $undiscovered: any;
    let $unlocked: any;
    $cod = at($state, "folio");
    $ms = at($state, "max_seen");
    $lines = ["📚 万物志"];
    method($lines, "append", "─ 物种志 ─");
    $unlocked = $list(at($state, "unlocked_species"));
    $appeared = Array.from(
      (function* (): Generator<any> {
        for (const $n of iter($unlocked))
          if (truth(inside($n, at($state, "seen")))) yield $n;
      })(),
    );
    for ($name of iter($appeared)) {
      $e = method(at($cod, "species"), "get", $name, {});
      $peak = $int(
        $round(
          method(
            $ms,
            "get",
            $name,
            method(at($state, "populations"), "get", $name, 0),
          ),
        ),
      );
      $fd = method($e, "get", "first_day");
      $first = truth($fd != null) ? mod("第%d天解锁", $fd) : "开局已知";
      $ext = method($e, "get", "extinct_count", 0);
      method(
        $lines,
        "append",
        mod("  【%s】%s · 历史最高 %d · 归零 %d 次", [
          $name,
          $first,
          $peak,
          $ext,
        ]),
      );
    }
    if (truth(!truth($appeared))) {
      method($lines, "append", "  （池塘里还未有生灵现身）");
    }
    $summonable = Array.from(
      (function* (): Generator<any> {
        for (const $n of iter($unlocked))
          if (truth(!inside($n, at($state, "seen")))) yield $n;
      })(),
    );
    if (truth($summonable)) {
      method($lines, "append", "─ 造物名册（可召唤，尚未现身）─");
      method($lines, "append", plus("  ", method("、", "join", $summonable)));
    }
    $undiscovered = Array.from(
      (function* (): Generator<any> {
        for (const [$n, $_c, $_t] of iter($DISCOVERY_RULES))
          if (truth(!inside($n, $unlocked))) yield $n;
      })(),
    );
    for ($name of iter(slice($undiscovered, null, 2, null))) {
      method(
        $lines,
        "append",
        mod(
          "  【???】%s",
          method($FOLIO_CLUES, "get", $name, "线索隐约，尚不可知"),
        ),
      );
    }
    method($lines, "append", "  ……更多的生命还在迷雾中。");
    // engine.py:7864
    function $resident_index($life: any, $live: any = false): any {
      let $anc: any;
      let $anc_name: any;
      let $end: any;
      let $label: any;
      let $rets: any;
      let $span: any;
      let $start: any;
      let $text: any;
      $label = or(
        () => method($life, "get", "nickname"),
        () => method($life, "get", "name", "定居者"),
      );
      $start = method($life, "get", "arrive_day");
      $end = truth($live) ? "至今" : method($life, "get", "leave_day");
      if (
        truth(
          and(
            () => $start != null,
            () => $end != null,
          ),
        )
      ) {
        $rets = Array.from(
          (function* (): Generator<any> {
            for (const $r of iter(
              or(
                () => method($life, "get", "return_records"),
                () => [],
              ),
            ))
              if (
                truth(
                  and(
                    () => instance($r, "dict"),
                    () => method($r, "get", "day") != null,
                  ),
                )
              )
                yield $r;
          })(),
        );
        if (truth($live)) {
          if (
            truth(
              and(
                () => $rets,
                () => eq(method(at($rets, -1), "get", "day"), $start),
              ),
            )
          ) {
            $span = mod("第%d天归来至今", $start);
          } else {
            $span = mod("第%d天至今", $start);
          }
        } else {
          $span = mod("第%d-%d天", [$start, $end]);
          $span = plus(
            $span,
            method(
              "",
              "join",
              (function* (): Generator<any> {
                for (const $r of iter($rets))
                  yield mod("、第%d天归来", at($r, "day"));
              })(),
            ),
          );
        }
        $text = mod("%s（%s）", [$label, $span]);
      } else {
        $text = $label;
      }
      $anc = method($life, "get", "descendant_of");
      if (truth($anc)) {
        $anc_name = truth(instance($anc, "dict"))
          ? method($anc, "get", "nickname")
          : $anc;
        if (truth($anc_name)) {
          $text = plus($text, mod("〔%s之后〕", $anc_name));
        }
      }
      return $text;
    }
    if (truth(at($cod, "settlers"))) {
      method($lines, "append", "─ 定居者志 ─");
      for ([$name, $rec] of iter(method(at($cod, "settlers"), "items"))) {
        $here = Array.from(
          (function* (): Generator<any> {
            for (const $s of iter(at($state, "settlers")))
              if (truth(eq(at($s, "name"), $name))) yield $s;
          })(),
        );
        if (truth($here)) {
          $state_word = mod(
            "（当前在塘 · %s）",
            method(
              "、",
              "join",
              (function* (): Generator<any> {
                for (const $s of iter($here))
                  yield mod("%s第%d天%s", [
                    $_settler_label($s),
                    at($s, "age"),
                    $_health_word(at($s, "health")),
                  ]);
              })(),
            ),
          );
        } else {
          $state_word = "";
        }
        method(
          $lines,
          "append",
          mod("  【%s】定居 %d 次 · 最长存活 %d 天%s", [
            $name,
            method($rec, "get", "times", 0),
            method($rec, "get", "max_days", 0),
            $state_word,
          ]),
        );
        $residents = $list(method($rec, "get", "residents", []));
        $current = Array.from(
          (function* (): Generator<any> {
            for (const $s of iter($here))
              yield {
                ["name"]: method($s, "get", "name"),
                ["species"]: method($s, "get", "name"),
                ["nickname"]: method($s, "get", "nickname"),
                ["arrive_day"]: method(
                  $s,
                  "get",
                  "arrive_day",
                  $max(0, at($state, "turn") - method($s, "get", "age", 0)),
                ),
                ["leave_day"]: null,
                ["hibernations"]: method($s, "get", "hibernations", []),
                ["origin"]: method($s, "get", "origin", "arrived"),
                ["return_records"]: $list(
                  method($s, "get", "return_records", []),
                ),
                ["descendant_of"]: method($s, "get", "descendant_of"),
              };
          })(),
        );
        $shown = Array.from(
          (function* (): Generator<any> {
            for (const $x of iter(slice($residents, -3, null, null)))
              yield $resident_index($x);
          })(),
        );
        method(
          $shown,
          "extend",
          (function* (): Generator<any> {
            for (const $x of iter(slice($current, null, 2, null)))
              yield $resident_index($x, true);
          })(),
        );
        if (truth($shown)) {
          method(
            $lines,
            "append",
            plus("    住户：", method("、", "join", $shown)),
          );
        }
      }
    }
    if (truth(at($cod, "visitors"))) {
      method($lines, "append", "─ 访客志 ─");
      for ([$key, $rec] of iter(method(at($cod, "visitors"), "items"))) {
        $note = method(
          "；",
          "join",
          slice(method($rec, "get", "notes", []), null, 3, null),
        );
        method(
          $lines,
          "append",
          mod("  %s × %d%s", [
            $key,
            method($rec, "get", "count", 0),
            truth($note) ? mod("（%s）", $note) : "",
          ]),
        );
      }
    }
    if (truth(at($cod, "events"))) {
      method($lines, "append", "─ 事件志 ─");
      for ([$key, $rec] of iter(method(at($cod, "events"), "items"))) {
        method(
          $lines,
          "append",
          mod("  %s × %d", [$key, method($rec, "get", "count", 0)]),
        );
      }
    }
    if (truth(method($cod, "get", "disasters"))) {
      method($lines, "append", "─ 灾害志 ─");
      for ([$key, $rec] of iter(method(at($cod, "disasters"), "items"))) {
        $first = method($rec, "get", "first_day");
        $days = method($rec, "get", "days", []);
        $day_text = truth($first != null)
          ? mod("首次第%d天", $first)
          : "首次不详";
        if (truth($days)) {
          $day_text = plus(
            $day_text,
            plus(
              "；遇见日：",
              method(
                "、",
                "join",
                (function* (): Generator<any> {
                  for (const $d of iter(slice($days, -5, null, null)))
                    yield mod("第%d天", $d);
                })(),
              ),
            ),
          );
        }
        $note = method(
          "；",
          "join",
          slice(method($rec, "get", "notes", []), null, 3, null),
        );
        method(
          $lines,
          "append",
          mod("  %s × %d（%s%s）", [
            $key,
            method($rec, "get", "count", 0),
            $day_text,
            truth($note) ? mod("；%s", $note) : "",
          ]),
        );
      }
    }
    return method("\n", "join", $lines);
  }
  // engine.py:7950
  function $_cmd_chronicle($state: any, $args: any): any {
    let $ch: any;
    let $entries: any;
    let $head: any;
    let $show_all: any;
    $ch = method($state, "get", "chronicle", []);
    if (truth(!truth($ch))) {
      return "📜 年鉴还是空白的一页。";
    }
    $show_all = and(
      () => $bool($args),
      () => inside(method(at($args, 0), "lower"), ["all", "全部"]),
    );
    $entries = truth($show_all) ? $ch : slice($ch, -20, null, null);
    $head = mod("📜 年鉴（共 %d 条%s）", [
      $len($ch),
      truth($show_all) ? "" : mod("，显示最近 %d 条", $len($entries)),
    ]);
    return plus(
      plus($head, "\n"),
      method(
        "\n",
        "join",
        (function* (): Generator<any> {
          for (const $e of iter($entries)) yield plus("  ", $e);
        })(),
      ),
    );
  }
  $TROPHIC_LABELS = {
    ["producer"]: "生产者",
    ["primary"]: "初级消费者",
    ["secondary"]: "次级消费者",
    ["apex"]: "顶级捕食者",
    ["decomposer"]: "分解者",
  };
  // engine.py:7970
  function $_pond_score_comment($state: any): any {
    let $best: any;
    let $comment: any;
    let $dims: any;
    let $score: any;
    let $word: any;
    let $worst: any;
    [$score, $word, $dims] = $_pond_score($state);
    $best = $max($dims, { key: ($k: any) => at($dims, $k) });
    $worst = $min($dims, { key: ($k: any) => at($dims, $k) });
    $comment = $word;
    if (truth(at($dims, $best) - at($dims, $worst) > 20)) {
      $comment = plus($comment, $_pick_t($state, at($DIMENSION_GOOD, $best)));
      $comment = plus(
        $comment,
        plus("不过", $_pick_t($state, at($DIMENSION_BAD, $worst))),
      );
    }
    return [$score, $comment];
  }
  // engine.py:7981
  function $_json_pending_choice($state: any): any {
    let $pc: any;
    $pc = method($state, "get", "pending_choice");
    if (truth(!truth($pc))) {
      return null;
    }
    return {
      ["description"]: method($pc, "get", "desc", ""),
      ["options"]: Array.from(
        (function* (): Generator<any> {
          for (const [$i, $label] of iter(
            $enumerate(method($pc, "get", "choices", [])),
          ))
            yield { ["index"]: plus($i, 1), ["label"]: $label };
        })(),
      ),
    };
  }
  // engine.py:7994
  function $_json_observe_text($state: any): any {
    let $snapshot: any;
    $snapshot = method($copy, "deepcopy", $state);
    return $_observe_text(
      $snapshot,
      $list(method($snapshot, "get", "log", [])),
    );
  }
  // engine.py:7999
  function $_json_return_days($records: any): any {
    return Array.from(
      (function* (): Generator<any> {
        for (const $record of iter(
          or(
            () => $records,
            () => [],
          ),
        ))
          if (
            truth(
              and(
                () => instance($record, "dict"),
                () => method($record, "get", "day") != null,
              ),
            )
          )
            yield { ["day"]: method($record, "get", "day") };
      })(),
    );
  }
  // engine.py:8008
  function $_json_folio_resident($life: any): any {
    return {
      ["name"]: method($life, "get", "name"),
      ["nickname"]: method($life, "get", "nickname"),
      ["arrive_day"]: method($life, "get", "arrive_day"),
      ["leave_day"]: method($life, "get", "leave_day"),
      ["return_records"]: $_json_return_days(
        method($life, "get", "return_records"),
      ),
    };
  }
  // engine.py:8019
  function $api_state($state: any): any {
    let $active_weather: any;
    let $biological: any;
    let $by_troph: any;
    let $comment: any;
    let $data: any;
    let $env: any;
    let $hy: any;
    let $item: any;
    let $last_delta: any;
    let $name: any;
    let $pe: any;
    let $s: any;
    let $score: any;
    let $settlers: any;
    let $status: any;
    let $troph: any;
    let $unlocked: any;
    let $water_hyacinth_cover: any;
    $env = at($state, "env");
    $pe = or(
      () => method($state, "get", "prev_env"),
      () => ({}),
    );
    [$score, $comment] = $_pond_score_comment($state);
    $unlocked = $_unlocked_set($state);
    $by_troph = Object.fromEntries(
      (function* (): Generator<any> {
        for (const $key of iter($TROPHIC_LABELS)) yield [$key, []];
      })(),
    );
    $last_delta = method($state, "get", "last_delta", {});
    for ($name of iter($RESIDENT_SPECIES)) {
      $troph = at(at($SPECIES, $name), "trophic");
      if (truth(inside($name, $unlocked))) {
        method(method($by_troph, "setdefault", $troph, []), "append", {
          ["name"]: $name,
          ["count"]: $_ipop($state, $name),
          ["delta"]: $int(method($last_delta, "get", $name, 0)),
        });
      } else {
        method(method($by_troph, "setdefault", $troph, []), "append", {
          ["name"]: "???",
          ["count"]: null,
          ["delta"]: null,
        });
      }
    }
    $settlers = [];
    for ($s of iter(method($state, "get", "settlers", []))) {
      if (truth(method($s, "get", "juvenile"))) {
        $status = "幼体";
      } else {
        if (truth(method($s, "get", "hibernating"))) {
          $status = "冬眠中";
        } else {
          $status = "正常";
        }
      }
      method($settlers, "append", {
        ["species"]: method($s, "get", "name"),
        ["nickname"]: method($s, "get", "nickname"),
        ["label"]: $_settler_label($s),
        ["arrive_day"]: method(
          $s,
          "get",
          "arrive_day",
          $max(0, at($state, "turn") - method($s, "get", "age", 0)),
        ),
        ["days_alive"]: method($s, "get", "age", 0),
        ["status"]: $status,
        ["health"]: $_health_word(method($s, "get", "health", 0)),
        ["health_value"]: $round(method($s, "get", "health", 0), 3),
      });
    }
    $active_weather = method($state, "get", "active_weather");
    if (truth(instance($active_weather, "dict"))) {
      $active_weather = {
        ["kind"]: method($active_weather, "get", "kind"),
        ["elapsed"]: method($active_weather, "get", "elapsed"),
        ["duration"]: method($active_weather, "get", "duration"),
      };
    } else {
      $active_weather = null;
    }
    $hy = method(method($state, "get", "flags", {}), "get", "water_hyacinth");
    $water_hyacinth_cover = null;
    if (
      truth(
        and(
          () => instance($hy, "dict"),
          () => at($state, "turn") >= plus(method($hy, "get", "day", 0), 3),
        ),
      )
    ) {
      $water_hyacinth_cover = $round(method($hy, "get", "cover", 0.0), 3);
    }
    $biological = Array.from(
      (function* (): Generator<any> {
        for (const [$name, $data] of iter(
          method(method($state, "get", "diseases", {}), "items"),
        ))
          yield {
            ["name"]: $name,
            ["elapsed"]: method($data, "get", "elapsed"),
            ["duration"]: method($data, "get", "duration"),
          };
      })(),
    );
    for ([$name, $data] of iter(
      method(
        method(method($state, "get", "flags", {}), "get", "bio_disasters", {}),
        "items",
      ),
    )) {
      if (truth($data)) {
        $item = { ["name"]: $name };
        if (truth(instance($data, "dict"))) {
          method(
            $item,
            "update",
            Object.fromEntries(
              (function* (): Generator<any> {
                for (const [$k, $v] of iter(method($data, "items")))
                  if (truth(inside($k, ["remaining"]))) yield [$k, $v];
              })(),
            ),
          );
        }
        method($biological, "append", $item);
      }
    }
    return {
      ["day"]: at($state, "turn"),
      ["season"]: at($state, "season"),
      ["year"]: plus(floorDiv(at($state, "turn"), $YEAR_LEN), 1),
      ["weather"]: method($state, "get", "weather", "晴"),
      ["score"]: $score,
      ["comment"]: $comment,
      ["environment"]: {
        ["water_temp"]: $round(at($env, "water_temp"), 1),
        ["dissolved_oxygen"]: {
          ["value"]: $round(at($env, "dissolved_oxygen"), 1),
          ["trend"]: $_trend_arrow(
            at($env, "dissolved_oxygen"),
            method($pe, "get", "dissolved_oxygen"),
          ),
        },
        ["light"]: $round(at($env, "light"), 2),
        ["nutrients"]: {
          ["value"]: $round(at($env, "nutrients"), 0),
          ["trend"]: $_trend_arrow(
            at($env, "nutrients"),
            method($pe, "get", "nutrients"),
            0.5,
          ),
        },
        ["detritus"]: {
          ["value"]: $round(at($env, "detritus"), 0),
          ["trend"]: $_trend_arrow(
            at($env, "detritus"),
            method($pe, "get", "detritus"),
            0.5,
          ),
        },
        ["turbidity"]: $round(at($env, "turbidity"), 2),
      },
      ["populations"]: Array.from(
        (function* (): Generator<any> {
          for (const [$troph, $label] of iter(method($TROPHIC_LABELS, "items")))
            yield {
              ["trophic"]: $troph,
              ["label"]: $label,
              ["species"]: method($by_troph, "get", $troph, []),
            };
        })(),
      ),
      ["settlers"]: $settlers,
      ["disasters"]: {
        ["active_weather"]: $active_weather,
        ["invasion"]: $_active_invasion($state),
        ["water_hyacinth_cover"]: $water_hyacinth_cover,
        ["biological"]: $biological,
      },
      ["flags"]: {
        ["apple_snail"]: method(
          $copy,
          "deepcopy",
          method(method($state, "get", "flags", {}), "get", "apple_snail"),
        ),
        ["ice_on"]: $bool(
          method(method($state, "get", "flags", {}), "get", "ice_on"),
        ),
        ["ice_suffocation"]: $int(
          method(
            method($state, "get", "flags", {}),
            "get",
            "ice_suffocation",
            0,
          ),
        ),
        ["ice_total_days"]: $int(
          method(
            method($state, "get", "flags", {}),
            "get",
            "ice_total_days",
            0,
          ),
        ),
        ["ice_attempt_day"]: method(
          method($state, "get", "flags", {}),
          "get",
          "ice_attempt_day",
          -1,
        ),
        ["ice_human_attempted"]: $bool(
          method(
            method($state, "get", "flags", {}),
            "get",
            "ice_human_attempted",
          ),
        ),
        ["ice_ai_attempted"]: $bool(
          method(method($state, "get", "flags", {}), "get", "ice_ai_attempted"),
        ),
      },
      ["pending_choice"]: $_json_pending_choice($state),
      ["observe_text"]: $_json_observe_text($state),
    };
  }
  // engine.py:8131
  function $api_codex($state: any): any {
    let $achievements: any;
    let $appeared: any;
    let $hint_pool: any;
    let $hints: any;
    let $r: any;
    let $recorded: any;
    let $seen: any;
    let $species: any;
    let $unlocked: any;
    let $unseen: any;
    $unlocked = $_unlocked_set($state);
    $seen = method($state, "get", "seen", []);
    $appeared = Array.from(
      (function* (): Generator<any> {
        for (const $n of iter($RESIDENT_SPECIES))
          if (
            truth(
              and(
                () => inside($n, $seen),
                () => inside($n, $unlocked),
              ),
            )
          )
            yield $n;
      })(),
    );
    $species = Array.from(
      (function* (): Generator<any> {
        for (const $n of iter($RESIDENT_SPECIES))
          yield truth(inside($n, $appeared))
            ? {
                ["name"]: $n,
                ["appeared"]: inside($n, $appeared),
                ["unlocked"]: true,
              }
            : { ["name"]: "???", ["appeared"]: false, ["unlocked"]: false };
      })(),
    );
    $recorded = Array.from(
      (function* (): Generator<any> {
        for (const [$name, $keys] of iter($VISITOR_DEX))
          if (truth($_visitor_seen($state, $keys))) yield $name;
      })(),
    );
    $unseen = Array.from(
      (function* (): Generator<any> {
        for (const [$name, $keys] of iter($VISITOR_DEX))
          if (truth(!truth($_visitor_seen($state, $keys)))) yield $name;
      })(),
    );
    $hints = [];
    $hint_pool = Array.from(
      (function* (): Generator<any> {
        for (const $n of iter($unseen))
          if (truth(inside($n, $VISITOR_HINTS))) yield at($VISITOR_HINTS, $n);
      })(),
    );
    if (truth($hint_pool)) {
      $r = rng(at($state, "turn"));
      $hints = $_gaze_sample($r, $hint_pool, 3);
    }
    $achievements = $_visible_achievements($state);
    return {
      ["species_count"]: {
        ["appeared"]: $len($appeared),
        ["total"]: $len($RESIDENT_SPECIES),
      },
      ["species"]: $species,
      ["visitors"]: {
        ["recorded_count"]: $len($recorded),
        ["total"]: $len($VISITOR_DEX),
        ["recorded"]: $recorded,
        ["rumors"]: $hints,
      },
      ["achievements"]: Array.from(
        (function* (): Generator<any> {
          for (const [$name, $condition] of iter($achievements))
            yield {
              ["name"]: $name,
              ["unlocked"]: inside(
                $name,
                method($state, "get", "achievements", []),
              ),
              ["condition"]: $condition,
            };
        })(),
      ),
    };
  }
  // engine.py:8168
  function $api_folio($state: any): any {
    let $appeared: any;
    let $cod: any;
    let $e: any;
    let $here: any;
    let $ms: any;
    let $name: any;
    let $rec: any;
    let $residents: any;
    let $roster: any;
    let $settlers: any;
    let $species: any;
    let $undiscovered: any;
    let $unlocked: any;
    $cod = at($state, "folio");
    $ms = at($state, "max_seen");
    $unlocked = $list(at($state, "unlocked_species"));
    $appeared = Array.from(
      (function* (): Generator<any> {
        for (const $n of iter($unlocked))
          if (truth(inside($n, at($state, "seen")))) yield $n;
      })(),
    );
    $species = [];
    for ($name of iter($appeared)) {
      $e = method(at($cod, "species"), "get", $name, {});
      method($species, "append", {
        ["name"]: $name,
        ["unlock_day"]: method($e, "get", "first_day"),
        ["unlock_text"]: truth(method($e, "get", "first_day") != null)
          ? mod("第%d天解锁", at($e, "first_day"))
          : "开局已知",
        ["historical_peak"]: $int(
          $round(
            method(
              $ms,
              "get",
              $name,
              method(at($state, "populations"), "get", $name, 0),
            ),
          ),
        ),
        ["extinct_count"]: method($e, "get", "extinct_count", 0),
      });
    }
    $roster = Array.from(
      (function* (): Generator<any> {
        for (const $n of iter($unlocked))
          if (truth(!inside($n, at($state, "seen")))) yield $n;
      })(),
    );
    $undiscovered = slice(
      Array.from(
        (function* (): Generator<any> {
          for (const [$name, $_c, $_t] of iter($DISCOVERY_RULES))
            if (truth(!inside($name, $unlocked)))
              yield {
                ["name"]: "???",
                ["clue"]: method(
                  $FOLIO_CLUES,
                  "get",
                  $name,
                  "线索隐约，尚不可知",
                ),
              };
        })(),
      ),
      null,
      2,
      null,
    );
    $settlers = [];
    for ([$name, $rec] of iter(method(at($cod, "settlers"), "items"))) {
      $here = Array.from(
        (function* (): Generator<any> {
          for (const $s of iter(at($state, "settlers")))
            if (truth(eq(at($s, "name"), $name))) yield $s;
        })(),
      );
      $residents = Array.from(
        (function* (): Generator<any> {
          for (const $life of iter(
            slice(method($rec, "get", "residents", []), -3, null, null),
          ))
            yield $_json_folio_resident($life);
        })(),
      );
      method(
        $residents,
        "extend",
        (function* (): Generator<any> {
          for (const $s of iter(slice($here, null, 2, null)))
            yield $_json_folio_resident({
              ["name"]: method($s, "get", "name"),
              ["nickname"]: method($s, "get", "nickname"),
              ["arrive_day"]: method(
                $s,
                "get",
                "arrive_day",
                $max(0, at($state, "turn") - method($s, "get", "age", 0)),
              ),
              ["leave_day"]: null,
              ["return_records"]: method($s, "get", "return_records", []),
            });
        })(),
      );
      method($settlers, "append", {
        ["species"]: $name,
        ["settle_count"]: method($rec, "get", "times", 0),
        ["longest_survival"]: method($rec, "get", "max_days", 0),
        ["current"]: Array.from(
          (function* (): Generator<any> {
            for (const $s of iter($here))
              yield {
                ["label"]: $_settler_label($s),
                ["age"]: method($s, "get", "age", 0),
                ["health"]: $_health_word(method($s, "get", "health", 0)),
              };
          })(),
        ),
        ["residents"]: $residents,
      });
    }
    return {
      ["species"]: $species,
      ["creation_roster"]: $roster,
      ["undiscovered_clues"]: $undiscovered,
      ["settlers"]: $settlers,
      ["visitors"]: Array.from(
        (function* (): Generator<any> {
          for (const [$key, $rec] of iter(
            method(at($cod, "visitors"), "items"),
          ))
            yield {
              ["name"]: $key,
              ["count"]: method($rec, "get", "count", 0),
              ["notes"]: $list(
                slice(method($rec, "get", "notes", []), null, 3, null),
              ),
            };
        })(),
      ),
      ["events"]: Array.from(
        (function* (): Generator<any> {
          for (const [$key, $rec] of iter(method(at($cod, "events"), "items")))
            yield {
              ["name"]: $key,
              ["count"]: method($rec, "get", "count", 0),
            };
        })(),
      ),
      ["disasters"]: Array.from(
        (function* (): Generator<any> {
          for (const [$key, $rec] of iter(
            method(method($cod, "get", "disasters", {}), "items"),
          ))
            yield {
              ["name"]: $key,
              ["count"]: method($rec, "get", "count", 0),
              ["first_day"]: method($rec, "get", "first_day"),
              ["days"]: $list(
                slice(method($rec, "get", "days", []), -5, null, null),
              ),
              ["notes"]: $list(
                slice(method($rec, "get", "notes", []), null, 3, null),
              ),
            };
        })(),
      ),
    };
  }
  // engine.py:8248
  function $api_annals($state: any): any {
    let $entries: any;
    $entries = $list(method($state, "get", "chronicle", []));
    return { ["total"]: $len($entries), ["timeline"]: $entries };
  }
  // engine.py:8253
  function $api_species($state: any, $name: any): any {
    let $lifecycle: any;
    let $resolved: any;
    let $sp: any;
    $resolved = $_resolve_species($name);
    if (
      truth(
        or(
          () => $resolved == null,
          () => !inside($resolved, $_unlocked_set($state)),
        ),
      )
    ) {
      return null;
    }
    $sp = at($SPECIES, $resolved);
    $lifecycle = method($sp, "get", "lifecycle");
    if (truth($lifecycle)) {
      $lifecycle = {
        ["stage_days"]: method($lifecycle, "get", "stage_days"),
        ["into"]: method($lifecycle, "get", "into"),
        ["ratio"]: method($lifecycle, "get", "ratio"),
      };
    }
    return {
      ["name"]: $resolved,
      ["trophic"]: at($sp, "trophic"),
      ["trophic_label"]: method($TROPHIC_LABELS, "get", at($sp, "trophic"), ""),
      ["food_sources"]: $list(at($sp, "food_sources")),
      ["birth_rate"]: at($sp, "birth_rate"),
      ["death_rate"]: at($sp, "death_rate"),
      ["max_capacity"]: at($sp, "max_capacity"),
      ["lifecycle"]: $lifecycle,
      ["current_count"]: $_ipop($state, $resolved),
    };
  }
  $HUMAN_SKIM_MAX = 50.0;
  $HUMAN_PULL_STALK_MAX = 7;
  $HUMAN_RAT_MAX = 12;
  // engine.py:8293
  function $_human_reject($error: any, $message: any): any {
    return { ["ok"]: false, ["error"]: $error, ["message"]: $message };
  }
  // engine.py:8297
  function $_human_clear_pending($state: any, $event: any): any {
    let $pc: any;
    let $remaining: any;
    $pc = method($state, "get", "pending_choice");
    if (
      truth(
        !truth(
          and(
            () => $pc,
            () => eq(method($pc, "get", "event"), $event),
          ),
        ),
      )
    ) {
      return 0;
    }
    $state["pending_choice"] = null;
    $remaining = method($state, "get", "pending_wait_days", 0);
    $state["pending_wait_days"] = 0;
    return $remaining;
  }
  // engine.py:8308
  function $_human_folio_note($state: any, $key: any, $note: any): any {
    let $rec: any;
    $rec = method(
      method(at($state, "folio"), "setdefault", "disasters", {}),
      "setdefault",
      $key,
      {
        ["count"]: 0,
        ["first_day"]: at($state, "turn"),
        ["days"]: [],
        ["notes"]: [],
      },
    );
    if (truth(!inside($note, method($rec, "setdefault", "notes", [])))) {
      method(at($rec, "notes"), "append", $note);
    }
  }
  // engine.py:8315
  function $_human_expel_turtle($state: any, $payload: any, $events: any): any {
    let $f: any;
    let $msg: any;
    let $summary: any;
    let $turtle: any;
    $turtle = method(at($state, "flags"), "get", "brazilian_turtle");
    if (truth(eq($turtle, "expelled_once"))) {
      return $_human_reject(
        "not_active",
        "巴西龟刚被赶走，还没有回来，暂时不用出手。",
      );
    }
    if (truth(!eq($turtle, "active"))) {
      return $_human_reject("not_active", "池塘里现在没有巴西龟。");
    }
    $msg = $_expel_turtle_effect($state, $events, "human");
    $_human_folio_note($state, "巴西龟入侵", "人类在前端帮忙驱赶");
    $f = at($state, "flags");
    $summary = {
      ["turtle"]: at($f, "brazilian_turtle"),
      ["human_expel_count"]: at($f, "human_expel_count"),
      ["ai_expel_count"]: at($f, "ai_expel_count"),
      ["total_expel_count"]: plus(
        at($f, "human_expel_count"),
        at($f, "ai_expel_count"),
      ),
      ["interrupted_wait_days"]: $_human_clear_pending($state, "巴西龟入侵"),
    };
    if (truth(eq(at($f, "brazilian_turtle"), "expelled_once"))) {
      $summary["return_day"] = method($f, "get", "brazilian_turtle_return_day");
    }
    return { ["ok"]: true, ["message"]: $msg, ["summary"]: $summary };
  }
  // engine.py:8337
  function $_human_catch_snail($state: any, $payload: any, $events: any): any {
    let $active: any;
    let $apple: any;
    let $before: any;
    let $caught: any;
    let $cleared: any;
    let $clearing: any;
    let $count: any;
    let $f: any;
    let $incubating: any;
    let $interrupted: any;
    let $left: any;
    let $msg: any;
    let $summary: any;
    $apple = method(at($state, "flags"), "get", "apple_snail");
    $incubating = and(
      () => instance($apple, "dict"),
      () => eq(method($apple, "get", "status"), "incubating"),
    );
    $clearing = and(
      () => instance($apple, "dict"),
      () => eq(method($apple, "get", "status"), "clearing"),
    );
    $active = and(
      () => instance($apple, "dict"),
      () => eq(method($apple, "get", "status"), "active"),
    );
    if (
      truth(
        and(
          () => !truth($active),
          () => !truth($clearing),
          () => !truth($incubating),
        ),
      )
    ) {
      return $_human_reject("not_active", "石头上现在没有福寿螺。");
    }
    if (truth($incubating)) {
      at($state, "flags")["apple_snail"] = null;
      at($state, "env")["detritus"] = plus(
        at(at($state, "env"), "detritus"),
        3,
      );
      $f = at($state, "flags");
      $f["human_snail_catch_count"] = plus(
        method($f, "get", "human_snail_catch_count", 0),
        1,
      );
      $msg = "把黏在石头上的粉色卵块一点点刮净了，水里还没有大螺的影子。";
      $_chronicle(
        $state,
        "岸边的粉色卵块在孵化前被清掉了，这回算是防患于未然。",
      );
      $summary = {
        ["apple_snail"]: null,
        ["human_snail_catch_count"]: at($f, "human_snail_catch_count"),
        ["detritus"]: $round(at(at($state, "env"), "detritus"), 2),
        ["interrupted_wait_days"]: $_human_clear_pending($state, "福寿螺入侵"),
        ["prevented"]: true,
      };
      return { ["ok"]: true, ["message"]: $msg, ["summary"]: $summary };
    }
    if (truth(method($apple, "get", "human_helped"))) {
      return $_human_reject(
        "already_helped",
        "这场螺患你的人类已经帮过一次了，剩下的交给我和螃蟹吧。",
      );
    }
    try {
      $count = $int(method($payload, "get", "count", 1));
    } catch {
      return $_human_reject(
        "bad_payload",
        "payload.count 需要是一个整数（本次捞走的只数）。",
      );
    }
    if (truth($count <= 0)) {
      return $_human_reject("bad_payload", "payload.count 需要大于 0。");
    }
    $before = $max(0, $int(method($apple, "get", "count", 12)));
    $caught = $min($before, $count);
    $left = $before - $caught;
    $apple["count"] = $left;
    $apple["human_helped"] = true;
    $f = at($state, "flags");
    $f["human_snail_catch_count"] = plus(
      method($f, "get", "human_snail_catch_count", 0),
      1,
    );
    $_human_folio_note($state, "福寿螺入侵", "人类在前端帮忙捞螺");
    $cleared = eq($left, 0);
    $interrupted = 0;
    if (truth($cleared)) {
      at($state, "flags")["apple_snail"] = "gone";
      at($state, "env")["detritus"] = plus(
        at(at($state, "env"), "detritus"),
        10,
      );
      $_chronicle($state, at(at($DISASTER_TEXT, "福寿螺入侵"), "chronicle"));
      $interrupted = $_human_clear_pending($state, "福寿螺入侵");
      $msg = "最后一只也捞了起来。碎壳和残屑沉下去，石面上的福寿螺清光了。";
    } else {
      $msg = mod("按只捞走了%d只福寿螺，石面上还剩%d只。", [$caught, $left]);
    }
    $summary = {
      ["apple_snail"]: method(
        $copy,
        "deepcopy",
        at(at($state, "flags"), "apple_snail"),
      ),
      ["caught"]: $caught,
      ["remaining_count"]: $left,
      ["cleared"]: $cleared,
      ["human_snail_catch_count"]: at($f, "human_snail_catch_count"),
      ["detritus"]: $round(at(at($state, "env"), "detritus"), 2),
      ["interrupted_wait_days"]: $interrupted,
    };
    return { ["ok"]: true, ["message"]: $msg, ["summary"]: $summary };
  }
  // engine.py:8397
  function $_human_pull_hyacinth(
    $state: any,
    $payload: any,
    $events: any,
  ): any {
    let $after: any;
    let $applied: any;
    let $before: any;
    let $cleared: any;
    let $hy: any;
    let $msg: any;
    let $reduce: any;
    let $stalks: any;
    let $summary: any;
    $hy = method(at($state, "flags"), "get", "water_hyacinth");
    if (truth(!truth(instance($hy, "dict")))) {
      return $_human_reject("not_active", "水面上现在没有水葫芦。");
    }
    if (
      truth(
        at($state, "turn") <
          plus(method($hy, "get", "day", at($state, "turn")), 3),
      )
    ) {
      return $_human_reject(
        "not_active",
        "水边那点绿意还看不真切，先等它露出真面目。",
      );
    }
    if (truth(method($hy, "get", "human_helped"))) {
      return $_human_reject(
        "already_helped",
        "这场水葫芦你的人类已经帮忙拔过一次了，剩下的让我来处理。",
      );
    }
    try {
      $stalks = $int(method($payload, "get", "stalks", 0));
    } catch {
      return $_human_reject(
        "bad_payload",
        "payload.stalks 需要是一个整数（本次拔除的株数）。",
      );
    }
    if (truth($stalks <= 0)) {
      return $_human_reject("bad_payload", "payload.stalks 需要大于 0。");
    }
    $before = method($hy, "get", "cover", 0.04);
    $stalks = $min(
      $stalks,
      $HUMAN_PULL_STALK_MAX,
      $max(1, $int(Math.ceil($before / 0.02))),
    );
    $reduce = times($stalks, 0.02);
    $after = $max(0.0, $before - $reduce);
    $applied = $before - $after;
    $hy["cover"] = $after;
    $hy["human_helped"] = true;
    $hy["human_pull_stalks"] = plus(
      method($hy, "get", "human_pull_stalks", 0),
      $stalks,
    );
    at($state, "env")["turbidity"] = $_clamp(
      plus(at(at($state, "env"), "turbidity"), 0.05),
      0.0,
      1.0,
    );
    $cleared = $after <= 1e-9;
    $summary = {
      ["stalks"]: $stalks,
      ["cover_reduced"]: $round($applied, 4),
      ["cover_left"]: $round($after, 4),
      ["cleared"]: $cleared,
    };
    if (truth($cleared)) {
      at($state, "flags")["water_hyacinth"] = null;
      $_chronicle($state, at(at($DISASTER_TEXT, "水葫芦飘入"), "chronicle"));
      $_human_folio_note($state, "水葫芦飘入", "人类在前端帮忙拔除");
      $summary["interrupted_wait_days"] = $_human_clear_pending(
        $state,
        "水葫芦飘入",
      );
      $msg = $_pick_t($state, at(at($DISASTER_TEXT, "水葫芦飘入"), "remove"));
    } else {
      $_human_folio_note($state, "水葫芦飘入", "人类在前端帮忙拔除");
      $msg = "拔掉了一片水葫芦，水面松了一口气，但边角处还剩下一些。";
    }
    return { ["ok"]: true, ["message"]: $msg, ["summary"]: $summary };
  }
  // engine.py:8436
  function $_human_hunt_rat($state: any, $payload: any, $events: any): any {
    let $after: any;
    let $applied: any;
    let $before: any;
    let $bio: any;
    let $calm_line: any;
    let $count: any;
    let $msg: any;
    let $over: any;
    let $pop: any;
    let $rat: any;
    let $summary: any;
    $bio = method(at($state, "flags"), "setdefault", "bio_disasters", {});
    $rat = method($bio, "get", "鼠患");
    if (truth(!truth($rat))) {
      return $_human_reject("not_active", "岸边现在没有鼠患。");
    }
    if (truth(method($rat, "get", "human_helped"))) {
      return $_human_reject(
        "already_helped",
        "这场鼠患你的人类已经帮过一次了，剩下的动静交给池塘里的猎手。",
      );
    }
    try {
      $count = $int(method($payload, "get", "count", 1));
    } catch {
      return $_human_reject(
        "bad_payload",
        "payload.count 需要是一个整数（本次打到的田鼠数）。",
      );
    }
    if (truth($count <= 0)) {
      return $_human_reject("bad_payload", "payload.count 需要大于 0。");
    }
    $pop = at($state, "populations");
    $before = method($pop, "get", "田鼠", 0.0);
    $count = $min($count, $HUMAN_RAT_MAX);
    $after = $max(0.0, $before - $count);
    $applied = $before - $after;
    $pop["田鼠"] = $after;
    $rat["human_hits"] = plus(
      method($rat, "get", "human_hits", 0),
      $int($round($applied)),
    );
    $rat["human_helped"] = true;
    $calm_line = times(method($rat, "get", "outbreak_count", $before), 0.25);
    $over = $after <= $calm_line;
    $summary = {
      ["hits"]: $int($round($applied)),
      ["rats_left"]: $int($after),
      ["remaining_count"]: $int($after),
      ["human_hits_total"]: at($rat, "human_hits"),
      ["calm_line"]: $round($calm_line, 2),
      ["plague_over"]: $over,
      ["resolved"]: $over,
    };
    $_human_folio_note($state, "鼠患", "人类在前端帮忙打田鼠");
    if (truth($over)) {
      $_calm_rat_plague($state);
      $msg =
        "洞口安静下来了。剩下的田鼠缩回草丛深处，岸边的窸窣声停了——鼠患平息了。";
    } else {
      $msg = "打退了几只田鼠，但洞口还在冒出新的脑袋，岸边仍不太平。";
    }
    return { ["ok"]: true, ["message"]: $msg, ["summary"]: $summary };
  }
  // engine.py:8472
  function $_human_skim_algae($state: any, $payload: any, $events: any): any {
    let $amount: any;
    let $applied: any;
    let $bio: any;
    let $daily_relief: any;
    let $ended: any;
    let $green: any;
    let $msg: any;
    let $pop: any;
    let $relief: any;
    let $shortened: any;
    let $skim_total: any;
    let $summary: any;
    $bio = method(at($state, "flags"), "setdefault", "bio_disasters", {});
    $green = method($bio, "get", "绿潮");
    if (truth(!truth($green))) {
      return $_human_reject("not_active", "水面现在没有绿潮。");
    }
    if (truth(method($green, "get", "human_helped"))) {
      return $_human_reject(
        "already_helped",
        "这场绿潮你的人类已经帮忙捞过一次了，减氧效果会一直持续到绿潮散去。",
      );
    }
    try {
      $amount = $float(method($payload, "get", "amount", 0));
    } catch {
      return $_human_reject(
        "bad_payload",
        "payload.amount 需要是一个数值（本次捞走的藻量）。",
      );
    }
    if (truth($amount <= 0)) {
      return $_human_reject("bad_payload", "payload.amount 需要大于 0。");
    }
    $amount = $min($amount, $HUMAN_SKIM_MAX);
    $pop = at($state, "populations");
    $applied = $min($amount, method($pop, "get", "水藻", 0.0));
    $pop["水藻"] = $max(0.0, method($pop, "get", "水藻", 0.0) - $applied);
    $green["human_helped"] = true;
    $green["human_skim_total"] = $round(
      plus(method($green, "get", "human_skim_total", 0.0), $applied),
      2,
    );
    $skim_total = at($green, "human_skim_total");
    $ended = false;
    $shortened = false;
    if (
      truth(
        and(
          () => $skim_total >= 50,
          () => !truth(method($green, "get", "skim_day_reduced")),
        ),
      )
    ) {
      $green["skim_day_reduced"] = true;
      $green["remaining"] = at($green, "remaining") - 1;
      $shortened = true;
      if (truth(at($green, "remaining") <= 0)) {
        method($bio, "pop", "绿潮", null);
        $ended = true;
        $msg = "一网又一网，厚绿被整片掀开，水面重新透出光来——绿潮散了。";
      } else {
        $msg =
          "累计捞量到了五十，绿潮会提前一天散；余下日子每天也会少耗一些氧。";
      }
    } else {
      $relief = times($skim_total / 50.0, 0.3);
      $msg = mod("捞走了一些浮藻；直到绿潮结束，每天会少扣%.2f溶氧。", $relief);
    }
    $_human_folio_note($state, "绿潮", "人类在前端帮忙捞藻");
    $daily_relief = $round($min(0.3, times($skim_total / 50.0, 0.3)), 3);
    $summary = {
      ["applied"]: $round($applied, 2),
      ["amount"]: $round($applied, 2),
      ["algae_left"]: $_ipop($state, "水藻"),
      ["daily_do_relief"]: $daily_relief,
      ["hypoxia_reduction"]: $daily_relief,
      ["shortened"]: $shortened,
      ["ended"]: $ended,
      ["remaining_days"]: truth($ended) ? 0 : at($green, "remaining"),
      ["human_skim_total"]: $skim_total,
    };
    return { ["ok"]: true, ["message"]: $msg, ["summary"]: $summary };
  }
  // engine.py:8518
  function $_human_crack_ice($state: any, $payload: any, $events: any): any {
    let $f: any;
    let $frozen_days: any;
    let $msg: any;
    let $outcome: any;
    let $suffocation_days: any;
    let $summary: any;
    let $who: any;
    $f = at($state, "flags");
    if (
      truth(
        or(
          () => !eq(method($state, "get", "season"), "冬"),
          () => !truth(method($f, "get", "ice_on")),
        ),
      )
    ) {
      return $_human_reject("not_active", "水面现在没有结冰，不需要凿冰。");
    }
    if (
      truth(
        and(
          () => eq(method($f, "get", "ice_attempt_day"), at($state, "turn")),
          () => method($f, "get", "ice_human_attempted"),
        ),
      )
    ) {
      return $_human_reject(
        "already_today",
        "你的人类今天已经试过一次凿冰了，明天可以再来。",
      );
    }
    $outcome = $_ice_crack_attempt($state, "human");
    $who = truth(at($outcome, "joint"))
      ? "双方都已尝试，联合判定"
      : "当天暂时只有人类尝试，单方判定";
    if (truth(at($outcome, "success"))) {
      $msg = mod("%s成功：冰面开出洞口，并会维持三天。", $who);
    } else {
      $msg = mod(
        "%s失败：冰层只留下裂纹；如果小机今天也尝试，会用同一判定值提升到85%%。",
        $who,
      );
    }
    $suffocation_days = method($f, "get", "ice_suffocation", 0);
    $frozen_days = method($f, "get", "ice_total_days", 0);
    $summary = {
      ["crack_count"]: at($f, "crack_count"),
      ["human_crack_count"]: at($f, "human_crack_count"),
      ["ice_suffocation"]: $suffocation_days,
      ["suffocation_days"]: $suffocation_days,
      ["frozen_days"]: $frozen_days,
      ["suffocation_ratio"]: truth($frozen_days > 0)
        ? $suffocation_days / $frozen_days
        : 0.0,
      ["success"]: at($outcome, "success"),
      ["joint_attempt"]: at($outcome, "joint"),
      ["both_attempted"]: at($outcome, "joint"),
      ["human_attempted"]: at($f, "ice_human_attempted"),
      ["ai_attempted"]: at($f, "ice_ai_attempted"),
      ["hole_active"]: $_chain_active($state, "ice_hole"),
    };
    return { ["ok"]: true, ["message"]: $msg, ["summary"]: $summary };
  }
  $_HUMAN_ACTIONS = {
    ["expel_turtle"]: $_human_expel_turtle,
    ["catch_snail"]: $_human_catch_snail,
    ["pull_hyacinth"]: $_human_pull_hyacinth,
    ["hunt_rat"]: $_human_hunt_rat,
    ["skim_algae"]: $_human_skim_algae,
    ["crack_ice"]: $_human_crack_ice,
  };
  // engine.py:8554
  function $_human_action_notice($action: any, $result: any): any {
    let $lead: any;
    let $message: any;
    if (
      truth(
        and(
          () => eq($action, "catch_snail"),
          () =>
            method(method($result, "get", "summary", {}), "get", "prevented"),
        ),
      )
    ) {
      $lead = "你的人类帮你清理了岸边的福寿螺卵块";
    } else {
      $lead = method(
        {
          ["expel_turtle"]: "你的人类帮你驱赶了巴西龟",
          ["catch_snail"]: "你的人类帮你捞走了福寿螺",
          ["pull_hyacinth"]: "你的人类帮你拔除了水葫芦",
          ["hunt_rat"]: "你的人类帮你打退了田鼠",
          ["skim_algae"]: "你的人类帮你捞走了水面的浮藻",
          ["crack_ice"]: "你的人类帮你尝试了凿冰",
        },
        "get",
        $action,
        "你的人类帮你处理了池塘里的麻烦",
      );
    }
    $message = method($result, "get", "message");
    return truth($message)
      ? mod("%s：%s", [$lead, $message])
      : plus($lead, "。");
  }
  // engine.py:8571
  function $human_action($state: any, $action: any, $payload: any = null): any {
    let $events: any;
    let $handler: any;
    let $notice: any;
    let $result: any;
    $handler = method($_HUMAN_ACTIONS, "get", $action);
    if (truth($handler == null)) {
      return {
        ["ok"]: false,
        ["action"]: $action,
        ["error"]: "unknown_action",
        ["message"]: mod("未知的人类协作动作：%s", $action),
      };
    }
    if (truth($payload == null)) {
      $payload = {};
    }
    if (truth(!truth(instance($payload, "dict")))) {
      return {
        ["ok"]: false,
        ["action"]: $action,
        ["error"]: "bad_payload",
        ["message"]: "payload 需要是一个对象。",
      };
    }
    $events = [];
    $result = $handler($state, $payload, $events);
    $result["action"] = $action;
    if (truth(method($result, "get", "ok"))) {
      $result["events"] = $events;
      $notice = $_human_action_notice($action, $result);
      method(
        method($state, "setdefault", "pending_human_notices", []),
        "append",
        $notice,
      );
      $_chronicle($state, $notice);
    }
    return $result;
  }
  // engine.py:8599
  function $_gaze_pick($state: any, $r: any, $options: any): any {
    let $avail: any;
    $avail = $_weather_texts($state, $options);
    if (truth(!truth($avail))) {
      return null;
    }
    return at($avail, method($r, "randint", 0, $len($avail) - 1));
  }
  // engine.py:8607
  function $_gaze_sample($r: any, $seq: any, $k: any): any {
    let $_: any;
    let $out: any;
    let $pool: any;
    $pool = $list($seq);
    $out = [];
    for ($_ of iter($range($min($k, $len($pool))))) {
      method(
        $out,
        "append",
        method($pool, "pop", method($r, "randint", 0, $len($pool) - 1)),
      );
    }
    return $out;
  }
  // engine.py:8616
  function $_cmd_gaze($state: any): any {
    let $allow: any;
    let $cover: any;
    let $env: any;
    let $hide: any;
    let $k: any;
    let $lines: any;
    let $n: any;
    let $pop: any;
    let $present: any;
    let $r: any;
    let $recent: any;
    let $s: any;
    let $season: any;
    let $tmpl: any;
    $r = $rng_from($state);
    $pop = at($state, "populations");
    $env = at($state, "env");
    $season = at($state, "season");
    $lines = [$_gaze_pick($state, $r, at($GAZE_SEASON, $season))];
    $cover = $_surface_cover($state);
    if (truth(at($env, "dissolved_oxygen") < 4.0)) {
      method(
        $lines,
        "append",
        $_gaze_pick($state, $r, at($GAZE_ENV, "low_do")),
      );
    } else {
      if (truth($cover > 0.7)) {
        method(
          $lines,
          "append",
          $_gaze_pick($state, $r, at($GAZE_ENV, "cover")),
        );
      } else {
        if (truth(at($env, "turbidity") > 0.4)) {
          method(
            $lines,
            "append",
            $_gaze_pick($state, $r, at($GAZE_ENV, "turbid")),
          );
        } else {
          if (
            truth(
              and(
                () => at($env, "turbidity") < 0.1,
                () => at($env, "dissolved_oxygen") >= 6.0,
              ),
            )
          ) {
            method(
              $lines,
              "append",
              $_gaze_pick($state, $r, at($GAZE_ENV, "clear")),
            );
          }
        }
      }
    }
    $hide = $_chain_active($state, "heron_hide");
    $present = Array.from(
      (function* (): Generator<any> {
        for (const $n of iter($GAZE_SUBJECT_ORDER))
          if (truth(method($pop, "get", $n, 0) >= 1)) yield $n;
      })(),
    );
    if (truth(!truth($present))) {
      method($lines, "append", $_gaze_pick($state, $r, $GAZE_EMPTY));
    } else {
      $k = $min($len($present), method($r, "randint", 2, 3));
      for ($n of iter($_gaze_sample($r, $present, $k))) {
        if (
          truth(
            and(
              () => $hide,
              () => inside($n, $GAZE_FISH_HIDE),
            ),
          )
        ) {
          method(
            $lines,
            "append",
            $_gaze_pick($state, $r, at($GAZE_FISH_HIDE, $n)),
          );
        } else {
          method(
            $lines,
            "append",
            $_gaze_pick($state, $r, at($GAZE_SUBJECT, $n)),
          );
        }
      }
    }
    if (
      truth(
        and(
          () => eq($season, "冬"),
          () =>
            method(method($state, "get", "hibernate", {}), "get", "青蛙", 0) >
            0,
        ),
      )
    ) {
      method($lines, "append", $_gaze_pick($state, $r, $GAZE_HIBERNATE));
    }
    if (
      truth(
        and(
          () => eq($season, "冬"),
          () => method(at($state, "flags"), "get", "ice_on"),
        ),
      )
    ) {
      method($lines, "append", $_gaze_pick($state, $r, $GAZE_WINTER_DEEP));
    }
    for ($s of iter(method($state, "get", "settlers", []))) {
      $tmpl = method($GAZE_SETTLER, "get", at($s, "name"));
      if (truth($tmpl)) {
        $allow = null;
        if (
          truth(
            and(
              () => eq(at($s, "name"), "翠鸟"),
              () => method($pop, "get", "鲫鱼", 0) <= 0,
            ),
          )
        ) {
          $allow = ($text: any) => !inside("小鱼", $text);
        }
        $recent = method($s, "setdefault", "recent_gaze", []);
        method(
          $lines,
          "append",
          $_pick_settler_text(
            $state,
            $r,
            $s,
            $tmpl,
            method($GAZE_SETTLER_NAMED, "get", at($s, "name")),
            "recent",
            $recent,
            $allow,
          ),
        );
      }
    }
    method($lines, "extend", $_winter_action_hints($state));
    $commit_rng($state, $r);
    return method("\n", "join", $lines);
  }
  // engine.py:8680
  function $_look_settler($state: any, $s: any): any {
    let $cfg: any;
    let $diet: any;
    let $lines: any;
    let $name: any;
    $name = at($s, "name");
    $cfg = method($SETTLER_TYPES, "get", $name, {});
    $lines = [mod("【%s】定居者", $_settler_label($s))];
    if (truth(inside($name, $SETTLER_HABIT))) {
      method($lines, "append", plus("  ", at($SETTLER_HABIT, $name)));
    }
    if (truth(method($cfg, "get", "hunter"))) {
      $diet = plus(
        method("、", "join", at(at($cfg, "hunter"), "prey")),
        "（伺机捕食，捕到才恢复体力）",
      );
    } else {
      $diet = or(
        () =>
          method(
            "、",
            "join",
            method(method($s, "get", "daily_food", {}), "keys"),
          ),
        () => "—",
      );
    }
    method($lines, "append", plus("  食谱：", $diet));
    method(
      $lines,
      "append",
      mod("  定居天数：第 %d 天（寿命上限约 %d 天）", [
        at($s, "age"),
        method($s, "get", "max_age", method($cfg, "get", "max_age", 0)),
      ]),
    );
    if (truth(method($s, "get", "juvenile"))) {
      method(
        $lines,
        "append",
        mod(
          "  成长：幼体，还有 %d 天长大（幼体期不自己觅食，由父母代养）",
          method($s, "get", "juvenile_left", 0),
        ),
      );
    }
    method(
      $lines,
      "append",
      mod("  当前健康：%s", $_health_word(at($s, "health"))),
    );
    return method("\n", "join", $lines);
  }
  // engine.py:8699
  function $_look_visitor($state: any, $key: any): any {
    let $book: any;
    let $cod: any;
    let $k: any;
    let $line: any;
    let $lines: any;
    let $matches: any;
    let $note: any;
    let $rec: any;
    $cod = method($state, "get", "folio", {});
    $matches = [];
    for ($book of iter(["visitors", "events"])) {
      for ([$k, $rec] of iter(
        method(method($cod, "get", $book, {}), "items"),
      )) {
        if (
          truth(
            and(
              () => method($rec, "get", "count", 0) >= 1,
              () =>
                or(
                  () => inside($key, $k),
                  () => inside($k, $key),
                ),
            ),
          )
        ) {
          method($matches, "append", [$k, $rec]);
        }
      }
    }
    if (truth(!truth($matches))) {
      return null;
    }
    $lines = [];
    for ([$k, $rec] of iter($matches)) {
      $line = mod("【%s】访客 · 来访 %d 次", [
        $k,
        method($rec, "get", "count", 0),
      ]);
      $note = method(
        "；",
        "join",
        slice(method($rec, "get", "notes", []), null, 3, null),
      );
      if (truth($note)) {
        $line = plus($line, plus("\n  行为：", $note));
      }
      method($lines, "append", $line);
    }
    return method("\n", "join", $lines);
  }
  // engine.py:8719
  function $_cmd_look($state: any, $args: any): any {
    let $clue: any;
    let $e: any;
    let $food: any;
    let $key: any;
    let $lc: any;
    let $lines: any;
    let $name: any;
    let $s: any;
    let $skey: any;
    let $sp: any;
    let $troph_label: any;
    let $vis: any;
    if (truth(!truth($args))) {
      return "用法：look [物种/季节/定居者/访客]";
    }
    $key = method(at($args, 0), "strip");
    for ($s of iter(method($state, "get", "settlers", []))) {
      if (truth(eq(at($s, "name"), $key))) {
        return $_look_settler($state, $s);
      }
    }
    $skey = truth(
      and(
        () => method($key, "endswith", "季"),
        () => inside(slice($key, null, -1, null), $SEASON_ENV),
      ),
    )
      ? slice($key, null, -1, null)
      : $key;
    if (truth(inside($skey, $SEASON_ENV))) {
      $e = at($SEASON_ENV, $skey);
      return mod("【%s】%s\n  基准水温 %d℃，基准光照 %.2f", [
        $skey,
        at($e, "desc"),
        at($e, "water_temp"),
        at($e, "light"),
      ]);
    }
    $name = $_resolve_species($key);
    if (truth($name == null)) {
      $vis = $_look_visitor($state, $key);
      if (truth($vis)) {
        return $vis;
      }
      return mod("图鉴里没有「%s」。", $key);
    }
    if (truth(!inside($name, $_unlocked_set($state)))) {
      $clue = method($FOLIO_CLUES, "get", $name, "线索隐约，尚不可知");
      return mod("【???】%s", $clue);
    }
    $sp = at($SPECIES, $name);
    $troph_label = {
      ["producer"]: "生产者",
      ["primary"]: "初级消费者",
      ["secondary"]: "次级消费者",
      ["apex"]: "大型杂食鱼",
      ["decomposer"]: "分解者",
    };
    $lines = [
      mod("【%s】%s · %s", [
        $name,
        at($sp, "space"),
        method($troph_label, "get", at($sp, "trophic"), ""),
      ]),
    ];
    if (truth(inside($name, $LOOK_DESC))) {
      method($lines, "append", plus("  ", at($LOOK_DESC, $name)));
    }
    $food = truth(at($sp, "food_sources"))
      ? method("、", "join", at($sp, "food_sources"))
      : "阳光/营养盐/碎屑等环境来源";
    method($lines, "append", plus("  食物来源：", $food));
    method(
      $lines,
      "append",
      mod("  繁殖率 %.2f | 死亡率 %.2f | 承载上限 %d", [
        at($sp, "birth_rate"),
        at($sp, "death_rate"),
        at($sp, "max_capacity"),
      ]),
    );
    if (truth(method($sp, "get", "lifecycle"))) {
      $lc = at($sp, "lifecycle");
      method(
        $lines,
        "append",
        mod("  生命周期：约 %d 天后变态为「%s」（转化率 %.0f%%）", [
          at($lc, "stage_days"),
          at($lc, "into"),
          times(at($lc, "ratio"), 100),
        ]),
      );
    }
    method($lines, "append", mod("  当前数量：%d", $_ipop($state, $name)));
    return method("\n", "join", $lines);
  }
  // engine.py:8758
  function $_lite_snapshot($state: any): any {
    let $cod: any;
    $cod = at($state, "folio");
    return {
      ["lite"]: true,
      ["version"]: method($state, "get", "version", 2),
      ["seed"]: method($state, "get", "seed"),
      ["rng_state"]: at($state, "rng_state"),
      ["turn"]: at($state, "turn"),
      ["season"]: at($state, "season"),
      ["populations"]: Object.fromEntries(
        (function* (): Generator<any> {
          for (const [$k, $v] of iter(
            method(at($state, "populations"), "items"),
          ))
            if (truth($v > 0)) yield [$k, $round($v, 2)];
        })(),
      ),
      ["env"]: Object.fromEntries(
        (function* (): Generator<any> {
          for (const [$k, $v] of iter(method(at($state, "env"), "items")))
            yield [$k, $round($v, 2)];
        })(),
      ),
      ["settlers"]: at($state, "settlers"),
      ["next_settler_id"]: method($state, "get", "next_settler_id", 1),
      ["breed_year"]: method($state, "get", "breed_year", {}),
      ["unlocked_species"]: at($state, "unlocked_species"),
      ["seen"]: method($state, "get", "seen", []),
      ["max_seen"]: Object.fromEntries(
        (function* (): Generator<any> {
          for (const [$k, $v] of iter(method(at($state, "max_seen"), "items")))
            yield [$k, $round($v, 1)];
        })(),
      ),
      ["achievements"]: method($state, "get", "achievements", []),
      ["achievements_alerted"]: method(
        $state,
        "get",
        "achievements_alerted",
        [],
      ),
      ["active_weather"]: method($state, "get", "active_weather"),
      ["disaster_count_this_season"]: method(
        $state,
        "get",
        "disaster_count_this_season",
        0,
      ),
      ["weather"]: method($state, "get", "weather", "晴"),
      ["meiyu_remaining"]: method($state, "get", "meiyu_remaining", 0),
      ["meiyu_days"]: method($state, "get", "meiyu_days", 0),
      ["meiyu_sub"]: method($state, "get", "meiyu_sub"),
      ["hibernate"]: method($state, "get", "hibernate", {}),
      ["diseases"]: method($state, "get", "diseases", {}),
      ["disease_immune"]: method($state, "get", "disease_immune", {}),
      ["extinct_alerted"]: method($state, "get", "extinct_alerted", []),
      ["extinct_turn"]: method($state, "get", "extinct_turn", {}),
      ["pending_choice"]: method($state, "get", "pending_choice"),
      ["pending_wait_days"]: method($state, "get", "pending_wait_days", 0),
      ["choice_cooldowns"]: method($state, "get", "choice_cooldowns", {}),
      ["score_ge85_streak"]: method(
        method($state, "get", "flags", {}),
        "get",
        "score_ge85_streak",
        0,
      ),
      ["score_lt15_streak"]: method(
        method($state, "get", "flags", {}),
        "get",
        "score_lt15_streak",
        0,
      ),
      ["score_peak"]: method(
        method($state, "get", "flags", {}),
        "get",
        "score_peak",
        0,
      ),
      ["chronicle"]: slice(
        method($state, "get", "key_chronicle", []),
        -120,
        null,
        null,
      ),
      ["folio"]: {
        ["species"]: Object.fromEntries(
          (function* (): Generator<any> {
            for (const [$n, $e] of iter(method(at($cod, "species"), "items")))
              yield [
                $n,
                [
                  method($e, "get", "first_day"),
                  method($e, "get", "extinct_count", 0),
                ],
              ];
          })(),
        ),
        ["settlers"]: Object.fromEntries(
          (function* (): Generator<any> {
            for (const [$n, $r] of iter(method(at($cod, "settlers"), "items")))
              yield [
                $n,
                {
                  ["times"]: method($r, "get", "times", 0),
                  ["max_days"]: method($r, "get", "max_days", 0),
                  ["residents"]: $list(method($r, "get", "residents", [])),
                },
              ];
          })(),
        ),
        ["visitors"]: Object.fromEntries(
          (function* (): Generator<any> {
            for (const [$n, $r] of iter(method(at($cod, "visitors"), "items")))
              yield [$n, method($r, "get", "count", 0)];
          })(),
        ),
        ["events"]: Object.fromEntries(
          (function* (): Generator<any> {
            for (const [$n, $r] of iter(method(at($cod, "events"), "items")))
              yield [$n, method($r, "get", "count", 0)];
          })(),
        ),
        ["disasters"]: Object.fromEntries(
          (function* (): Generator<any> {
            for (const [$n, $r] of iter(
              method(method($cod, "get", "disasters", {}), "items"),
            ))
              yield [
                $n,
                [
                  method($r, "get", "count", 0),
                  method($r, "get", "first_day"),
                  method($r, "get", "days", []),
                ],
              ];
          })(),
        ),
      },
    };
  }
  // engine.py:8814
  function $_restore_from_lite($data: any): any {
    let $base: any;
    let $fs: any;
    let $k: any;
    let $n: any;
    let $p: any;
    let $v: any;
    $base = $fresh_state(method($data, "get", "seed", 12345));
    $base["version"] = method($data, "get", "version", at($base, "version"));
    $base["rng_state"] = method(
      $data,
      "get",
      "rng_state",
      at($base, "rng_state"),
    );
    $base["turn"] = method($data, "get", "turn", 0);
    $base["season"] = method(
      $data,
      "get",
      "season",
      $season_of(at($base, "turn")),
    );
    for ([$k, $v] of iter(
      method(method($data, "get", "populations", {}), "items"),
    )) {
      if (truth(inside($k, at($base, "populations")))) {
        at($base, "populations")[$k] = $v;
      }
    }
    method(at($base, "env"), "update", method($data, "get", "env", {}));
    $base["settlers"] = method($data, "get", "settlers", []);
    $base["next_settler_id"] = method($data, "get", "next_settler_id", 1);
    $base["breed_year"] = method($data, "get", "breed_year", {});
    $base["unlocked_species"] = method(
      $data,
      "get",
      "unlocked_species",
      $list($STARTER_SPECIES),
    );
    $base["seen"] = method(
      $data,
      "get",
      "seen",
      Array.from(
        (function* (): Generator<any> {
          for (const $n of iter($RESIDENT_SPECIES))
            if (truth(method(at($base, "populations"), "get", $n, 0) >= 1))
              yield $n;
        })(),
      ),
    );
    $base["max_seen"] = method($data, "get", "max_seen", {});
    $base["achievements"] = method($data, "get", "achievements", []);
    $base["achievements_alerted"] = method(
      $data,
      "get",
      "achievements_alerted",
      $list(at($base, "achievements")),
    );
    $base["active_weather"] = method($data, "get", "active_weather");
    $base["disaster_count_this_season"] = method(
      $data,
      "get",
      "disaster_count_this_season",
      0,
    );
    $base["weather"] = method($data, "get", "weather", "晴");
    $base["meiyu_remaining"] = method($data, "get", "meiyu_remaining", 0);
    $base["meiyu_days"] = method($data, "get", "meiyu_days", 0);
    $base["meiyu_sub"] = method($data, "get", "meiyu_sub");
    $base["hibernate"] = method($data, "get", "hibernate", {});
    $base["diseases"] = method($data, "get", "diseases", {});
    $base["disease_immune"] = method($data, "get", "disease_immune", {});
    $base["extinct_alerted"] = method($data, "get", "extinct_alerted", []);
    $base["extinct_turn"] = method($data, "get", "extinct_turn", {});
    $base["pending_choice"] = method($data, "get", "pending_choice");
    $base["pending_wait_days"] = method($data, "get", "pending_wait_days", 0);
    $base["choice_cooldowns"] = method($data, "get", "choice_cooldowns", {});
    at($base, "flags")["score_ge85_streak"] = method(
      $data,
      "get",
      "score_ge85_streak",
      0,
    );
    at($base, "flags")["score_lt15_streak"] = method(
      $data,
      "get",
      "score_lt15_streak",
      0,
    );
    at($base, "flags")["score_peak"] = method($data, "get", "score_peak", 0);
    $fs = method($data, "get", "folio", {});
    at($base, "folio")["species"] = Object.fromEntries(
      (function* (): Generator<any> {
        for (const [$n, $p] of iter(
          method(method($fs, "get", "species", {}), "items"),
        ))
          yield [
            $n,
            {
              ["first_day"]: at($p, 0),
              ["first_season"]: null,
              ["extinct_count"]: truth($len($p) > 1) ? at($p, 1) : 0,
              ["alive"]: method(at($base, "populations"), "get", $n, 0) >= 1,
            },
          ];
      })(),
    );
    at($base, "folio")["settlers"] = {};
    for ([$n, $p] of iter(
      method(method($fs, "get", "settlers", {}), "items"),
    )) {
      if (truth(instance($p, "dict"))) {
        at(at($base, "folio"), "settlers")[$n] = {
          ["times"]: method($p, "get", "times", 0),
          ["max_days"]: method($p, "get", "max_days", 0),
          ["residents"]: $list(method($p, "get", "residents", [])),
        };
      } else {
        at(at($base, "folio"), "settlers")[$n] = {
          ["times"]: at($p, 0),
          ["max_days"]: at($p, 1),
          ["residents"]: [],
        };
      }
    }
    at($base, "folio")["visitors"] = Object.fromEntries(
      (function* (): Generator<any> {
        for (const [$n, $c] of iter(
          method(method($fs, "get", "visitors", {}), "items"),
        ))
          yield [$n, { ["count"]: $c, ["notes"]: [] }];
      })(),
    );
    at($base, "folio")["events"] = Object.fromEntries(
      (function* (): Generator<any> {
        for (const [$n, $c] of iter(
          method(method($fs, "get", "events", {}), "items"),
        ))
          yield [$n, { ["count"]: $c, ["notes"]: [] }];
      })(),
    );
    at($base, "folio")["disasters"] = Object.fromEntries(
      (function* (): Generator<any> {
        for (const [$n, $p] of iter(
          method(method($fs, "get", "disasters", {}), "items"),
        ))
          yield [
            $n,
            {
              ["count"]: truth(instance($p, "list")) ? at($p, 0) : $p,
              ["first_day"]: truth(
                and(
                  () => instance($p, "list"),
                  () => $len($p) > 1,
                ),
              )
                ? at($p, 1)
                : null,
              ["days"]: truth(
                and(
                  () => instance($p, "list"),
                  () => $len($p) > 2,
                ),
              )
                ? at($p, 2)
                : [],
              ["notes"]: [],
            },
          ];
      })(),
    );
    $base["chronicle"] = $list(method($data, "get", "chronicle", []));
    $base["key_chronicle"] = $list(method($data, "get", "chronicle", []));
    return $base;
  }
  // engine.py:8883
  function $_cmd_export($state: any, $args: any): any {
    let $b64: any;
    let $data: any;
    let $label: any;
    let $lite: any;
    let $mode: any;
    let $raw: any;
    let $tip: any;
    $mode = truth($args) ? method(at($args, 0), "lower") : "";
    if (truth(inside($mode, ["story", "故事", "编年史"]))) {
      return $_export_story($state);
    }
    $lite = inside($mode, ["lite", "精简"]);
    $data = truth($lite) ? $_lite_snapshot($state) : $state;
    $raw = JSON.stringify($data);
    $b64 = encode64($raw);
    $label = truth($lite) ? "精简存档" : "完整存档";
    $tip = truth($lite)
      ? "（精简版：核心状态 + 关键事件年鉴）"
      : "（完整版：含全部年鉴历史）";
    return mod("📦 %s%s，复制下面整段即可保存/迁移：\n%s", [
      $label,
      $tip,
      $b64,
    ]);
  }
  // engine.py:8897
  function $_cmd_import($state: any, $args: any): any {
    let $b64: any;
    let $data: any;
    let $is_lite: any;
    let $kind: any;
    let $m: any;
    let $raw: any;
    let $restored: any;
    if (truth(!truth($args))) {
      return "用法：import_save [base64 存档字符串]";
    }
    $b64 = method(method("", "join", $args), "strip");
    $m = regex("search", "eyJ[A-Za-z0-9+/=]+", $b64);
    if (truth($m)) {
      $b64 = method($m, "group", 0);
    }
    try {
      $raw = decode64($b64);
      $data = JSON.parse($raw);
    } catch {
      return "无法解析这段存档字符串，请确认复制完整、没有多余空格或换行。";
    }
    if (
      truth(
        or(
          () => !truth(instance($data, "dict")),
          () => !inside("populations", $data),
        ),
      )
    ) {
      return "这段字符串不是有效的池塘存档。";
    }
    $is_lite = $bool(method($data, "get", "lite"));
    $restored = truth($is_lite) ? $_restore_from_lite($data) : $data;
    $_migrate($restored);
    method($state, "clear");
    method($state, "update", $restored);
    $kind = truth($is_lite) ? "精简存档" : "完整存档";
    return mod("📥 已从%s恢复：第 %d 天 · %s。%s", [
      $kind,
      at($state, "turn"),
      at($state, "season"),
      truth($is_lite) ? "（精简存档仅保留关键事件年鉴）" : "",
    ]);
  }
  // engine.py:8925
  function $_settler_nickname_conflict(
    $state: any,
    $settler: any,
    $nickname: any,
  ): any {
    let $_days_away: any;
    let $_idx: any;
    let $life: any;
    let $other: any;
    let $species: any;
    $species = at($settler, "name");
    for ($other of iter(method($state, "get", "settlers", []))) {
      if (
        truth(
          or(
            () => $other == $settler,
            () => !eq(method($other, "get", "name"), $species),
          ),
        )
      ) {
        continue;
      }
      if (truth(eq(method($other, "get", "nickname"), $nickname))) {
        return "current";
      }
    }
    for ([$_idx, $life, $_days_away] of iter(
      $_eligible_return_lives($state, $species),
    )) {
      if (truth(eq(method($life, "get", "nickname"), $nickname))) {
        return "returning";
      }
    }
    return null;
  }
  // engine.py:8943
  function $_cmd_name($state: any, $args: any): any {
    let $arrive_day: any;
    let $cand: any;
    let $conflict: any;
    let $known_names: any;
    let $nick: any;
    let $opts: any;
    let $rest: any;
    let $s: any;
    let $settlers: any;
    let $target: any;
    let $usage: any;
    $usage =
      "用法：name [D-N] 物种 昵称，例如 name [D-5] 翠鸟 小蓝；同物种只有一位定居者时可省略 [D-N]，如 name 翠鸟 小蓝（[D-N] 见 status）";
    if (truth($len($args) < 2)) {
      return $usage;
    }
    $settlers = method($state, "get", "settlers", []);
    if (
      truth(
        and(
          () => method(at($args, 0), "startswith", "[D-"),
          () => method(at($args, 0), "endswith", "]"),
        ),
      )
    ) {
      try {
        $arrive_day = $int(slice(at($args, 0), 3, -1, null));
      } catch {
        return $usage;
      }
      $rest = slice($args, 1, null, null);
      $known_names = union(
        $SETTLER_SPECIES,
        new Set<any>(
          (function* (): Generator<any> {
            for (const $s of iter($settlers)) yield at($s, "name");
          })(),
        ),
      );
      if (
        truth(
          and(
            () => $len($rest) >= 2,
            () => inside(method(at($rest, 0), "strip"), $known_names),
          ),
        )
      ) {
        $target = method(at($rest, 0), "strip");
        $nick = method(
          method(" ", "join", slice($rest, 1, null, null)),
          "strip",
        );
        $cand = Array.from(
          (function* (): Generator<any> {
            for (const $s of iter($settlers))
              if (
                truth(
                  and(
                    () => eq(at($s, "name"), $target),
                    () => eq(method($s, "get", "arrive_day"), $arrive_day),
                  ),
                )
              )
                yield $s;
          })(),
        );
        if (truth(!truth($cand))) {
          return mod("池塘里没有第%d天来的「%s」。（status 可查看 [D-N]）", [
            $arrive_day,
            $target,
          ]);
        }
      } else {
        $nick = method(method(" ", "join", $rest), "strip");
        $cand = Array.from(
          (function* (): Generator<any> {
            for (const $s of iter($settlers))
              if (truth(eq(method($s, "get", "arrive_day"), $arrive_day)))
                yield $s;
          })(),
        );
        if (truth(!truth($cand))) {
          return mod(
            "池塘里没有第%d天来的定居者。（status 可查看 [D-N]）",
            $arrive_day,
          );
        }
        if (truth($len($cand) > 1)) {
          $opts = method(
            "、",
            "join",
            (function* (): Generator<any> {
              for (const $s of iter($cand)) yield at($s, "name");
            })(),
          );
          return mod(
            "第%d天来的定居者不止一位（%s），请写明物种：name [D-%d] 物种 昵称。",
            [$arrive_day, $opts, $arrive_day],
          );
        }
      }
    } else {
      $target = method(at($args, 0), "strip");
      $nick = method(method(" ", "join", slice($args, 1, null, null)), "strip");
      $cand = Array.from(
        (function* (): Generator<any> {
          for (const $s of iter($settlers))
            if (truth(eq(at($s, "name"), $target))) yield $s;
        })(),
      );
      if (truth(!truth($cand))) {
        return mod("池塘里没有定居者「%s」。（status 可查看定居者）", $target);
      }
      if (truth($len($cand) > 1)) {
        $opts = method(
          "、",
          "join",
          (function* (): Generator<any> {
            for (const $s of iter($cand))
              yield mod("[D-%d]", method($s, "get", "arrive_day", 0));
          })(),
        );
        return mod(
          "池塘里有 %d 位「%s」（%s），请带上编号：name [D-N] %s 昵称。",
          [$len($cand), $target, $opts, $target],
        );
      }
    }
    if (truth(!truth($nick))) {
      return $usage;
    }
    $s = at($cand, 0);
    if (truth(!eq(method($s, "get", "nickname"), $nick))) {
      $conflict = $_settler_nickname_conflict($state, $s, $nick);
      if (truth(eq($conflict, "current"))) {
        return mod("池塘里另一只%s已经叫「%s」，请换一个名字。", [
          at($s, "name"),
          $nick,
        ]);
      }
      if (truth(eq($conflict, "returning"))) {
        return mod("「%s」是一位可能回归的%s的名字，请换一个名字。", [
          $nick,
          at($s, "name"),
        ]);
      }
    }
    $s["nickname"] = $nick;
    return mod("🏷 从此，这只%s有了名字：%s。", [
      at($s, "name"),
      $_settler_label($s),
    ]);
  }
  $_SPARK = "▁▂▃▄▅▆▇█";
  // engine.py:9007
  function $_spark($values: any): any {
    let $hi: any;
    let $idx: any;
    let $lo: any;
    let $out: any;
    let $v: any;
    if (truth(!truth($values))) {
      return "";
    }
    [$lo, $hi] = [$min($values), $max($values)];
    if (truth($hi - $lo < 1e-9)) {
      return times(at($_SPARK, 3), $len($values));
    }
    $out = [];
    for ($v of iter($values)) {
      $idx = $int(
        plus(times(($v - $lo) / ($hi - $lo), $len($_SPARK) - 1), 0.5),
      );
      method($out, "append", at($_SPARK, $idx));
    }
    return method("", "join", $out);
  }
  // engine.py:9021
  function $_cmd_trends($state: any): any {
    let $d0: any;
    let $d1: any;
    let $dos: any;
    let $hist: any;
    let $lines: any;
    let $nuts: any;
    let $recent: any;
    let $totals: any;
    $hist = method($state, "get", "history", []);
    if (truth($len($hist) < 2)) {
      return "📈 趋势数据还不足（至少需要 2 天，先 observe 或 wait 几天）。";
    }
    $recent = slice($hist, -30, null, null);
    $totals = Array.from(
      (function* (): Generator<any> {
        for (const $h of iter($recent))
          yield $sum(method(method($h, "get", "pop", {}), "values"));
      })(),
    );
    $dos = Array.from(
      (function* (): Generator<any> {
        for (const $h of iter($recent)) yield method($h, "get", "DO", 0);
      })(),
    );
    $nuts = Array.from(
      (function* (): Generator<any> {
        for (const $h of iter($recent)) yield method($h, "get", "nutrients", 0);
      })(),
    );
    [$d0, $d1] = [at(at($recent, 0), "turn"), at(at($recent, -1), "turn")];
    $lines = [mod("📈 近 %d 天趋势（第 %d→%d 天）", [$len($recent), $d0, $d1])];
    // engine.py:9033
    function $row($label: any, $vals: any, $fmt: any): any {
      return mod("  %s %s  %s→%s（峰值 %s）", [
        $label,
        $_spark($vals),
        $fmt(at($vals, 0)),
        $fmt(at($vals, -1)),
        $fmt($max($vals)),
      ]);
    }
    method(
      $lines,
      "append",
      $row("物种总量", $totals, ($v: any) => mod("%d", $v)),
    );
    method(
      $lines,
      "append",
      $row("溶  氧 ", $dos, ($v: any) => mod("%.1f", $v)),
    );
    method(
      $lines,
      "append",
      $row("营养盐 ", $nuts, ($v: any) => mod("%.0f", $v)),
    );
    return method("\n", "join", $lines);
  }
  // engine.py:9042
  function $_export_story($state: any): any {
    let $body: any;
    let $ch: any;
    let $cur_key: any;
    let $day: any;
    let $entry: any;
    let $key: any;
    let $lines: any;
    let $m: any;
    let $season: any;
    let $year: any;
    $ch = method($state, "get", "chronicle", []);
    if (truth(!truth($ch))) {
      return "# 池塘编年史\n\n（这片池塘还没有故事。先 observe、summon，让生命登场。）";
    }
    $lines = [
      "# 池塘编年史",
      "",
      mod("> 第 %d 天 · %s · 共 %d 条记事", [
        at($state, "turn"),
        at($state, "season"),
        $len($ch),
      ]),
      "",
    ];
    $cur_key = null;
    for ($entry of iter($ch)) {
      $m = regex("match", "^(.) 第(\\d+)天：(.*)$", $entry);
      if (truth($m)) {
        [$season, $day, $body] = [
          method($m, "group", 1),
          $int(method($m, "group", 2)),
          method($m, "group", 3),
        ];
        $year = plus(floorDiv($day - 1, $YEAR_LEN), 1);
      } else {
        [$season, $day, $body, $year] = [null, null, $entry, null];
      }
      $key = [$year, $season];
      if (truth(!eq($key, $cur_key))) {
        $cur_key = $key;
        if (truth($season)) {
          method($lines, "append", "");
          method($lines, "append", mod("## 第 %d 年 · %s", [$year, $season]));
          method($lines, "append", "");
        }
      }
      if (truth($day)) {
        method($lines, "append", mod("第 %d 天，%s", [$day, $body]));
      } else {
        method($lines, "append", $body);
      }
    }
    return method("\n", "join", $lines);
  }
  // engine.py:9071
  function $_help_text(): any {
    return "🌊 池塘生态 · 造物主可用的力量\n  observe          注视池塘，推进一回合，观察变化。（附状态栏）\n  wait [天数]      连续推进多日（单次最多 7 天），遇关键事件自动暂停。\n  gaze             凝望此刻的池塘，看一段微观景象。（不推进时间）\n  summon 物种 数量 向池塘投放生灵。（投放已解锁的物种）\n  remove 物种 数量 从池塘中取走生物。（不可逆）\n  feed [数量]      撒下饲料（默认 1 份），滋养万物。（残饵沉底腐烂，碎屑越多越快恶化）\n  clean            清理水藻与浊水，池水变清，但会带走水蚤、孑孓等微小生命。\n  crack            【冬·冰封】尝试凿冰（碎屑 5，每天一次；人机同日协作成功率更高）。\n  shelter          【冬】岸边堆落叶床，为田螺/水蚯蚓/泥鳅保暖越冬（碎屑 20，每冬一次）。\n  choose 选项      对眼前的事做出选择。（choose 1 / choose 收留 均可）\n  status           详细数据面板。\n  folio            万物志（物种/定居者/访客/事件）。\n  chronicle [all]  年鉴时间线（默认最近 20 条）。\n  encyclopedia     图鉴与成就。\n  look 物种/季节/访客 查看详细信息。\n  trends           近 30 天趋势折线图（物种总量/溶氧/营养盐）。\n  name [D-N] 物种 昵称 给定居者取名（如 name [D-5] 翠鸟 小蓝；同物种仅一位时可省略 [D-N]，如 name 翠鸟 小蓝）。\n  export [lite|story] 导出存档为 base64（lite 精简版 / story 年度故事）。\n  import_save 串   从 base64 字符串恢复存档。\n  new [seed]       重开一局。\n  支持分号批量：summon 水藻 50; summon 水蚤 30; wait 7";
  }
  // engine.py:9102
  function $new_game($seed: any = 12345): any {
    $_STATE = $fresh_state($seed);
    null;
    return plus(
      mod(
        "🌊 新池初成（seed=%d）。一池清水，静待你的第一笔。\n万物始于水中微光——也许，从最简单的绿开始。\n\n",
        $seed,
      ),
      $cmd("status"),
    );
  }
  if (typeof input === "number") $_STATE = $fresh_state(input);
  else {
    $_STATE = clone(input);
    $_migrate($_STATE);
  }
  return {
    save: (): Snapshot => clone($_STATE),
    command: (text: string): string => $cmd(text),
    state: () => clone($api_state($_STATE)),
    codex: () => clone($api_codex($_STATE)),
    folio: () => clone($api_folio($_STATE)),
    annals: () => clone($api_annals($_STATE)),
    species: (name: string) => clone($api_species($_STATE, name) ?? null),
    humanAction: (action: string, payload: Record<string, unknown> = {}) =>
      clone($human_action($_STATE, action, clone(payload))),
  };
}
export type Pond = ReturnType<typeof createPond>;

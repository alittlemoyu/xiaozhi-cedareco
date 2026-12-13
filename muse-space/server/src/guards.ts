// Blind-play guards between the pond engine and every action response:
// command interception, score/achievement text filtering, and the human
// collaboration payload mapping. Pure functions, unit-verified against
// isolated engine instances; the formal pond is never touched by tests.

export type HumanAction =
  | "expel_turtle"
  | "catch_snail"
  | "pull_hyacinth"
  | "hunt_rat"
  | "skim_algae"
  | "crack_ice";

// ---------------------------------------------------------------------------
// Command interception. The engine accepts several synonyms for the three
// commands that would expose the full save or reset the one formal pond,
// and splits batch commands on both ASCII and full-width semicolons. Block
// every synonym in every segment, exactly as the engine would parse it:
// segment head token, lowercased.
// ---------------------------------------------------------------------------
const BLOCKED_VERBS = new Set([
  "export",
  "导出",
  "import_save",
  "import",
  "导入",
  "new",
  "reset",
  "新游戏",
  "重开",
]);

export function blockedSegment(command: string): string | null {
  for (const segment of command.split(/[;；]/)) {
    const head = segment.trim().split(/\s+/)[0]?.toLowerCase();
    if (head && BLOCKED_VERBS.has(head)) return head;
  }
  return null;
}

// ---------------------------------------------------------------------------
// Text filtering: no score, no comment, no achievements, anywhere. Engine
// text surfaces achievements in several shapes, all scrubbed here:
//   - unlock notices and wait/observe key-event lines (🏆 / 解锁成就)
//   - the status panel count line (已解锁成就：x/y)
//   - the encyclopedia achievement section: a 🏆 成就（x/y）header followed
//     by ✅/🔒 entry lines (the section is last, but we stop at the first
//     line that is not an entry so later text would survive)
//   - the periodic observe line mentioning achievements and export
//   - help lines advertising the blocked export/import/new commands, and
//     the encyclopedia help line (rewritten to just 图鉴)
//   - the trailing machine-readable JSON state line (pond_score / pop)
// ---------------------------------------------------------------------------
export function scrubText(text: string): string {
  const out: string[] = [];
  let inAchievementSection = false;
  for (const rawLine of text.split("\n")) {
    let line = rawLine;
    const t = line.trim();

    if (inAchievementSection) {
      if (/^(✅|🔒)/.test(t)) continue;
      inAchievementSection = false;
      // fall through: this line is ordinary text again
    }
    if (/^🏆\s*成就/.test(t)) {
      inAchievementSection = true;
      continue;
    }
    // Help line for the encyclopedia: keep the command, drop the rest.
    if (t.includes("图鉴与成就")) {
      line = line.replace("图鉴与成就", "图鉴");
    } else if (
      t.includes("成就") ||
      t.includes("🏆") ||
      /achievement/i.test(t)
    ) {
      continue;
    }
    if (t.includes("池塘评分") || t.includes("pond_score")) continue;
    // Help lines advertising blocked commands.
    if (/^(export|import_save|import|new|reset)\b/i.test(t)) continue;
    if (/^(导出|导入|新游戏|重开)(\s|$)/.test(t)) continue;
    // Trailing machine-readable JSON state line the engine appends.
    if (t.startsWith("{") && t.endsWith("}")) {
      try {
        const parsed = JSON.parse(t) as Record<string, unknown>;
        if ("pond_score" in parsed || "pop" in parsed) continue;
      } catch {
        /* not JSON, keep the line */
      }
    }
    out.push(line);
  }
  return out
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

// Structured filtering: drop score/comment/achievement keys at any depth
// and scrub every string value, so annals timelines, folio notes, pending
// choices and human-help results cannot carry achievement text either.
// Strings scrubbed to empty are dropped from arrays (e.g. annals lines).
const HIDDEN_KEY =
  /^(score|comment|pond_score|achievements|achievements_alerted|achievement)$/i;

export function scrubDeep(value: unknown): unknown {
  if (typeof value === "string") return scrubText(value);
  if (Array.isArray(value)) {
    return value
      .map(scrubDeep)
      .filter((v) => !(typeof v === "string" && v === ""));
  }
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (HIDDEN_KEY.test(k)) continue;
      out[k] = scrubDeep(v);
    }
    return out;
  }
  return value;
}

// ---------------------------------------------------------------------------
// Human collaboration payload mapping. The UI/agent sends one generic
// `amount`; each engine handler reads its own field name (and clamps to
// its own cap). Map per action so the number the human chose is the number
// the handler actually applies. Actions that take no quantity get {}.
// ---------------------------------------------------------------------------
export function mapHumanPayload(
  action: HumanAction,
  amount: number | undefined,
): Record<string, unknown> {
  switch (action) {
    case "catch_snail":
    case "hunt_rat":
      return { count: Math.max(1, Math.round(amount ?? 1)) };
    case "pull_hyacinth":
      return { stalks: Math.max(1, Math.round(amount ?? 1)) };
    case "skim_algae":
      return { amount: Math.max(1, amount ?? 10) };
    case "expel_turtle":
    case "crack_ice":
      return {};
  }
}

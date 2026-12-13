// Which human-collaboration buttons to show, derived from the disaster
// state the engine actually exposes in state(). Each help is keyed to the
// same source its engine handler checks, so a button only appears when
// the handler would accept it:
//
//   expel_turtle   disasters.invasion reports the turtle (handler: active)
//   catch_snail    flags.apple_snail status incubating/active/clearing —
//                  invasion alone misses the incubating stage and is
//                  masked while another invasion is reported first;
//                  hidden once this outbreak was already helped
//   pull_hyacinth  disasters.water_hyacinth_cover is non-null — the engine
//                  only exposes cover once the growth is recognisable,
//                  which is exactly when the handler starts accepting
//   hunt_rat       disasters.biological contains the rat outbreak by name
//                  (it never appears in invasion)
//   skim_algae     disasters.biological contains the green tide by name
//   crack_ice      flags.ice_on in winter, and the human has not already
//                  attempted today (flags.ice_attempt_day /
//                  flags.ice_human_attempted)

export type HelpState = {
  day: number;
  season: string;
  disasters: {
    invasion: string | null;
    water_hyacinth_cover: number | null;
    biological: { name: string }[];
  };
  flags: {
    ice_on: boolean;
    apple_snail?: unknown;
    ice_attempt_day?: number;
    ice_human_attempted?: boolean;
    [k: string]: unknown;
  };
};

export type HelpDef = {
  action: string;
  label: string;
  hint: string;
  needsAmount: boolean;
  defaultAmount: number;
  unit: string;
};

function snailStatus(state: HelpState): { status: string; helped: boolean } | null {
  const raw = state.flags.apple_snail;
  if (raw && typeof raw === "object") {
    const rec = raw as Record<string, unknown>;
    if (typeof rec.status === "string") {
      return { status: rec.status, helped: rec.human_helped === true };
    }
  }
  return null;
}

export function availableHelps(s: HelpState): HelpDef[] {
  const helps: HelpDef[] = [];
  const inv = s.disasters.invasion ?? "";
  const bioNames = s.disasters.biological.map((b) => b.name);

  if (inv.includes("巴西龟")) {
    helps.push({
      action: "expel_turtle",
      label: "帮忙驱赶巴西龟",
      hint: inv,
      needsAmount: false,
      defaultAmount: 1,
      unit: "",
    });
  }

  const snail = snailStatus(s);
  if (snail && snail.status === "incubating") {
    helps.push({
      action: "catch_snail",
      label: "帮忙清掉卵块",
      hint: "岸边石头上黏着福寿螺的卵块",
      needsAmount: false,
      defaultAmount: 1,
      unit: "",
    });
  } else if (
    (snail &&
      (snail.status === "active" || snail.status === "clearing") &&
      !snail.helped) ||
    (!snail && inv.includes("福寿螺"))
  ) {
    helps.push({
      action: "catch_snail",
      label: "帮忙捞福寿螺",
      hint: "福寿螺入侵",
      needsAmount: true,
      defaultAmount: 1,
      unit: "只",
    });
  }

  if (s.disasters.water_hyacinth_cover != null) {
    helps.push({
      action: "pull_hyacinth",
      label: "帮忙捞水葫芦",
      hint: `水葫芦已覆住 ${Math.round(s.disasters.water_hyacinth_cover * 100)}% 水面`,
      needsAmount: true,
      defaultAmount: 1,
      unit: "株",
    });
  }

  if (bioNames.includes("鼠患")) {
    helps.push({
      action: "hunt_rat",
      label: "帮忙赶鼠",
      hint: "鼠患",
      needsAmount: true,
      defaultAmount: 1,
      unit: "只",
    });
  }

  if (bioNames.includes("绿潮")) {
    helps.push({
      action: "skim_algae",
      label: "帮忙捞浮藻",
      hint: "绿潮",
      needsAmount: true,
      defaultAmount: 10,
      unit: "份藻量",
    });
  }

  const attemptedToday =
    s.flags.ice_attempt_day === s.day && s.flags.ice_human_attempted === true;
  if (s.flags.ice_on && s.season === "冬" && !attemptedToday) {
    helps.push({
      action: "crack_ice",
      label: "帮忙凿冰",
      hint: "冰封",
      needsAmount: false,
      defaultAmount: 1,
      unit: "",
    });
  }

  return helps;
}

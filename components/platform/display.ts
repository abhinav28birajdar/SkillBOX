// Shared layout, type and surface tokens for all routed screens.
export const space = {
  micro: 4,
  xs: 8,
  sm: 16,
  md: 24,
  lg: 32,
  xl: 40,
  touch: 48,
  section: 64,
} as const;
export const type = { caption: 12, body: 14, heading: 20, page: 32 } as const;
export const radius = {
  small: 8,
  input: 16,
  card: 24,
  sheet: 32,
  pill: 999,
} as const;
export const depth = {
  blur: 16,
  opacity: { pressed: 0.84, disabled: 0.64, glass: "ef", card: "f5" },
  shadow: { color: "#153e80", opacity: 0.09, radius: 16, offset: 4 },
  elevation: { card: 2, floating: 6 },
} as const;
export function layout(width: number) {
  return {
    gutter: width < 600 ? space.sm : width < 960 ? space.md : space.lg,
    inset: width < 400 ? space.sm : space.md,
    wide: width >= 880,
    max: 800,
    spread: 1088,
  };
}
export type Display = {
  theme: "system" | "light" | "dark";
  large: boolean;
  contrast: boolean;
};
export function parseDisplay(raw: string | null): Display {
  let data;
  try {
    data = JSON.parse(raw || "{}");
  } catch {
    data = {};
  }
  return {
    theme:
      data?.theme === "dark" || data?.theme === "light" ? data.theme : "system",
    large: data?.large === true,
    contrast: data?.contrast === true,
  };
}
export function palette(d: Display, system: string | null | undefined) {
  const dark = (d.theme === "system" ? system : d.theme) === "dark";
  const normal = dark
    ? {
        paper: "#0b1426",
        ink: "#f8fbff",
        card: "#17253b",
        accent: "#83c4ff",
        muted: "#b9cbe2",
      }
    : {
        paper: "#edf5ff",
        ink: "#0c192e",
        card: "#ffffff",
        accent: "#005abd",
        muted: "#495e77",
      };
  const bold = dark
    ? {
        paper: "#000000",
        card: "#111111",
        ink: "#ffffff",
        muted: "#ffffff",
        accent: "#aefaff",
      }
    : {
        paper: "#ffffff",
        card: "#f4f4f4",
        ink: "#000000",
        muted: "#000000",
        accent: "#18118a",
      };
  const base = d.contrast ? bold : normal;
  const scale = d.large ? 1.25 : 1;
  return {
    ...base,
    contrast: d.contrast,
    scale,
    space,
    radius,
    depth,
    size: {
      caption: type.caption * scale,
      body: type.body * scale,
      heading: type.heading * scale,
      page: type.page * scale,
    },
    leading: {
      caption: 16 * scale,
      body: 24 * scale,
      heading: 28 * scale,
      page: 40 * scale,
    },
    surface: d.contrast ? base.card : base.card + depth.opacity.card,
    glass: d.contrast ? base.card : base.card + depth.opacity.glass,
    edge: d.contrast ? base.ink : dark ? "#83c4ff38" : "#ffffffde",
    inputEdge: d.contrast ? base.ink : dark ? "#83c4ff" : "#495e77",
    shadow: dark ? "#000000" : depth.shadow.color,
    veil: dark ? "#0b1426b8" : "#071d3e66",
    navy: "#082c61",
    dark,
    blue: "#0083ff",
    line: d.contrast ? bold.ink : dark ? "#2b405d" : "#dceafa",
    fill: d.contrast ? bold.ink : "#0083ff",
    onFill: d.contrast ? bold.paper : "#021125",
    tint: d.contrast ? base.paper : dark ? "#203c5e" : "#daebff",
    gold: "#cfe3ff",
    warn: dark ? "#ffb8a7" : "#9f3218",
  };
}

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
  return {
    ...(d.contrast ? bold : normal),
    scale: d.large ? 1.25 : 1,
    dark,
    blue: "#0083ff",
    line: d.contrast ? bold.ink : dark ? "#2b405d" : "#dceafa",
    fill: d.contrast ? bold.ink : "#0083ff",
    onFill: d.contrast ? bold.paper : "#021125",
    tint: dark ? "#203c5e" : "#daebff",
    gold: "#cfe3ff",
    warn: dark ? "#ffb8a7" : "#9f3218",
  };
}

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
        paper: "#102420",
        ink: "#fffaf0",
        card: "#1c3430",
        accent: "#a6e5c8",
        muted: "#b5c9c2",
      }
    : {
        paper: "#f8f7f1",
        ink: "#132e29",
        card: "#ffffff",
        accent: "#206451",
        muted: "#536a62",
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
    line: d.contrast ? bold.ink : dark ? "#38524a" : "#dce5de",
    fill: dark ? "#b7e9d1" : "#123b33",
    onFill: dark ? "#102420" : "#ffffff",
    tint: dark ? "#264941" : "#d9efe3",
    gold: "#ffda79",
    warn: dark ? "#ffb8a7" : "#9f3218",
  };
}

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
        paper: "#101225",
        ink: "#fafaff",
        card: "#20243c",
        accent: "#aaaaff",
        muted: "#bcc3dc",
      }
    : {
        paper: "#f5f6fc",
        ink: "#151836",
        card: "#ffffff",
        accent: "#4843cd",
        muted: "#535978",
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
  return { ...(d.contrast ? bold : normal), scale: d.large ? 1.25 : 1, dark };
}

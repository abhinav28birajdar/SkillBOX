import test from "node:test";
import assert from "node:assert/strict";
import ts from "typescript";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
const require = createRequire(import.meta.url);
const src = readFileSync("components/ThemedText.tsx", "utf8");
const { outputText } = ts.transpileModule(src, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
});
const exports = {};
const colors = [];
function load(id) {
  if (id === "react-native")
    return {
      StyleSheet: { create: (s) => s },
      Text: ({ style, children }) => {
        colors.push(style[0].color);
        return createElement("span", null, children);
      },
    };
  if (id === "@/hooks/useThemeColor")
    return { useThemeColor: ({ light, dark }) => light || dark || "default" };
  return require(id);
}
new Function("exports", "require", outputText)(exports, load);
for (const [prop, color] of [
  ["lightColor", "white"],
  ["darkColor", "black"],
  ["type", "default"],
]) {
  test("ThemedText renders children with " + prop, () => {
    assert.equal(
      renderToStaticMarkup(
        createElement(exports.ThemedText, { [prop]: color }, "SkillBOX"),
      ),
      "<span>SkillBOX</span>",
    );
    assert.equal(colors.pop(), color);
  });
}

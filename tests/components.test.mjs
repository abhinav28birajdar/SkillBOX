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
function loadPure(name) {
  const src = readFileSync("components/platform/" + name + ".ts", "utf8");
  const { outputText } = ts.transpileModule(src, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  });
  const api = {};
  new Function("exports", outputText)(api);
  return api;
}
test("restore only local signed-in destinations with valid identifiers", () => {
  const { destination } = loadPure("destination");
  const id = "01234567-1234-1234-1234-123456789abc";
  assert.deepEqual(
    destination("/groups", {
      circle: id,
      redirect: "https://example.com",
      course: ["bad"],
    }),
    { pathname: "/groups", params: { circle: id } },
  );
  assert.equal(destination("/courses/" + id, {}).params.id, id);
  for (const path of [
    "//example.com",
    "/auth/callback",
    "/courses/bad",
    "/admin",
    "/lessons/" + id + "/video/extra",
    "/payment",
  ])
    assert.equal(destination(path, {}), null);
});
test("printable certificate treats every supplied field as text", () => {
  const { certificateHTML } = loadPure("credential");
  const html = certificateHTML("<img src=x>", "A & B", '"date"', "<script>");
  assert.doesNotMatch(html, /<img|<script>/);
  assert.match(html, /A &amp; B/);
  assert.match(html, /&lt;img src=x&gt;/);
});
test("catalog escapes pattern operators and limits personal history", () => {
  const { escapeLike, interests, recentSearch } = loadPure("discovery");
  assert.equal(escapeLike("50%_"), "50\\%\\_");
  assert.deepEqual(interests("React, react;Math"), ["react", "math"]);
  assert.deepEqual(recentSearch(" React ", ["react", "iOS"]), ["React", "iOS"]);
  assert.equal(
    recentSearch(
      "new",
      Array.from({ length: 10 }, (_, i) => String(i)),
    ).length,
    8,
  );
});

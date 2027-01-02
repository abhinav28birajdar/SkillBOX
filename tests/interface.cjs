// Read-only layout and keyboard checks against the same web export used in CI.
const assert = require("node:assert/strict");
const { once } = require("node:events");
const fs = require("node:fs");
const path = require("node:path");
const { chromium } = require("playwright-core");
const app = require("connect")();
app.use(require("serve-static")("dist"));
app.use((_req, res) => {
  res.setHeader("Content-Type", "text/html");
  fs.createReadStream("dist/index.html").pipe(res);
});

async function main() {
  const browser = await chromium.launch({ channel: "chrome" });
  const server = app.listen(0, "127.0.0.1");
  try {
    await once(server, "listening");
    const baseURL = "http://127.0.0.1:" + server.address().port;
    const issues = [];
    for (const width of [320, 390, 768, 1280]) {
      for (const colorScheme of ["light", "dark"]) {
        const page = await browser.newPage({
          baseURL,
          colorScheme,
          reducedMotion: "reduce",
          viewport: { width, height: width === 320 ? 640 : 844 },
        });
        const key = colorScheme + "-" + width;
        page.setDefaultTimeout(18000);
        page.on("pageerror", (e) =>
          issues.push([key, e.message.slice(0, 120)]),
        );
        for (const [url, title] of [
          ["/welcome", "Learn at your pace"],
          ["/role-selection", "How do you want to start?"],
          ["/login", "Welcome back"],
          ["/signup", "Create your account"],
          ["/verify-email", "Verify your email"],
          ["/forgot-password", "Recover your account"],
          ["/reset-password", "Choose a password"],
        ]) {
          await page.goto(url);
          await page.getByText(title, { exact: true }).last().waitFor();
          await page.evaluate(() => document.fonts.ready);
          const result = await page.evaluate(() => {
            const errors = [];
            if (document.documentElement.scrollWidth > innerWidth)
              errors.push("horizontal overflow");
            for (const el of document.querySelectorAll(
              'input,button,[role="button"],[role="link"],[role="heading"]',
            )) {
              const r = el.getBoundingClientRect();
              if (!r.width || !r.height) continue;
              if (r.left < -1 || r.right > innerWidth + 1)
                errors.push(
                  "clipped: " + (el.getAttribute("aria-label") || el.innerText),
                );
              if (r.height < 24 && el.getAttribute("role") !== "heading")
                errors.push("short target: " + el.innerText);
            }
            return errors;
          });
          if (result.length) issues.push([key, url, result]);
          if (process.env.SCREENSHOT_DIR && [390, 1280].includes(width))
            await page.screenshot({
              path: path.join(
                process.env.SCREENSHOT_DIR,
                key + "-" + url.slice(1) + ".png",
              ),
            });
          if (process.env.CHECK_AXE && [390, 1280].includes(width)) {
            await page.addScriptTag({
              path: require.resolve("axe-core/axe.min.js"),
            });
            const violations = await page.evaluate(async () =>
              (
                await window.axe.run(document, {
                  runOnly: {
                    type: "tag",
                    values: [
                      "wcag2a",
                      "wcag2aa",
                      "wcag21a",
                      "wcag21aa",
                      "wcag22aa",
                    ],
                  },
                })
              ).violations.map((v) => [
                v.id,
                v.nodes.map((n) => n.html.slice(0, 92)),
              ]),
            );
            if (violations.length) issues.push([key, url, violations]);
          }
          if (url === "/welcome") {
            const btn = page.getByRole("button", {
              name: "Get started",
              exact: true,
            });
            for (let i = 0; i < 9; i++) {
              await page.keyboard.press("Tab");
              if (await btn.evaluate((el) => el === document.activeElement))
                break;
            }
            if (
              !(await btn.evaluate(
                (el) =>
                  el === document.activeElement &&
                  getComputedStyle(el).outlineStyle === "solid",
              ))
            )
              issues.push([key, "keyboard focus"]);
            else {
              await page.keyboard.press("Enter");
              await page
                .getByText("How do you want to start?", { exact: true })
                .last()
                .waitFor();
            }
          }
        }
        console.log("Checked", key, "7 routes");
        await page.close();
      }
    }
    if (issues.length) console.log(JSON.stringify(issues).slice(0, 2000));
    assert.equal(issues.length, 0, "Layout or accessibility checks failed");
  } finally {
    server.close();
    await browser.close();
  }
}
main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});

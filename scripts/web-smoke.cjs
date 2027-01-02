const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const app = require("connect")();
app.use(require("serve-static")("dist"));
app.use((q, r) => {
  r.setHeader("Content-Type", "text/html");
  fs.createReadStream("dist/index.html").pipe(r);
});
async function check() {
  assert.ok(fs.existsSync("dist/index.html"));
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  const server = app.listen(0, "127.0.0.1");
  try {
    await require("node:events").once(server, "listening");
    const baseURL = "http://127.0.0.1:" + server.address().port;
    for (const colorScheme of ["light", "dark"]) {
      const page = await browser.newPage({
        baseURL,
        colorScheme,
        viewport: { width: colorScheme === "light" ? 360 : 1100, height: 760 },
        reducedMotion: "reduce",
      });
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.setDefaultTimeout(12000);
      const click = (name) =>
        page.getByRole("button", { name, exact: true }).last().click();
      const see = async (name) => {
        await page.getByText(name, { exact: true }).last().waitFor();
        assert.ok(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        );
        console.log(colorScheme, name);
      };
      await page.goto("/groups");
      await see("Learn at your pace");
      await page.waitForURL("**/welcome");
      if (process.env.SCREENSHOT_DIR)
        await page.screenshot({
          path: require("node:path").join(
            process.env.SCREENSHOT_DIR,
            colorScheme + "-welcome.png",
          ),
        });
      await click("Next");
      await see("Work with your class");
      await click("Next");
      await see("Build a record of your work");
      await click("Review tour");
      await see("Learn at your pace");
      await click("Help and contact");
      await see("Help center");
      await click("How do I start a course?");
      await see("Sign in to contact support");
      await click("About SkillBOX");
      await see("About SkillBOX");
      await page.goto("/welcome");
      if (process.env.SKILLBOX_LIVE_CATALOG === "1") {
        const result = page.waitForResponse(
          (r) =>
            r.request().method() === "POST" &&
            new URL(r.url()).pathname === "/rest/v1/rpc/browse_courses",
        );
        await click("Explore free courses");
        const response = await result;
        assert.equal(response.status(), 200);
        const summaries = JSON.parse(await response.json());
        assert.ok(Array.isArray(summaries));
        if (summaries.length) {
          await see(summaries[0].title);
          await click("Sign in to view course");
          await see("Welcome back");
        } else await see("No courses here yet");
        await page.goto("/welcome");
      }
      await click("Get started");
      await click(/^Coach .*Start instructor application$/);
      await see("Create your account");
      await see("Coach");
      await page.goto("/welcome");
      await click("Get started");
      await click(/^Learner .*Create learner account$/);
      await see("Create your account");
      await see("Learner");
      await click("Continue");
      await see("Enter a valid email address.");
      await page.goto("/login");
      await see("Welcome back");
      await page
        .getByLabel("Email", { exact: true })
        .fill("test@example.invalid");
      await click("Sign in");
      await see("Enter your password.");
      await click("Verify an email address");
      await see("Verify your email");
      // The router keeps the previous login form mounted behind this screen.
      assert.equal(
        await page.getByLabel("Email", { exact: true }).last().inputValue(),
        "test@example.invalid",
      );
      assert.ok(!page.url().includes("example"));
      await see("Resend email");
      await click("Continue");
      await see("Enter the numeric code from your email.");
      await click("I've confirmed my email · Sign in");
      await see("Welcome back");
      await click("Forgot password?");
      await see("Recover your account");
      assert.ok(!page.url().includes("example"));
      await click("Send recovery email");
      await see("Enter a valid email address.");
      await page.goto("/auth/callback");
      await see("This link is invalid, expired or opened on another device.");
      await click("Request another confirmation");
      await see("Verify your email");
      await page.goto("/verify/malformed");
      await see("No matching certificate");
      await page.goto("/admin");
      await see("Learn at your pace");
      assert.deepEqual(errors, []);
      await page.close();
    }
  } finally {
    server.close();
    await browser.close();
  }
}
check().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

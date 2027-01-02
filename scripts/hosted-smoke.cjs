// Read-only smoke test of the SkillBOX Expo deployment. Never submit credentials.
const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const baseURL = process.argv[2];
assert.match(
  baseURL,
  /^https:\/\/skillbox-abhinav28birajdar(?:--[a-z0-9-]+)?\.expo\.app$/,
);
async function check() {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    for (const colorScheme of ["light", "dark"]) {
      const page = await browser.newPage({
        baseURL,
        colorScheme,
        reducedMotion: "reduce",
        viewport: { width: colorScheme === "light" ? 375 : 1120, height: 830 },
      });
      const errors = [];
      page.on("pageerror", (err) => errors.push(err.message));
      page.setDefaultTimeout(25000);
      const click = (name) =>
        page.getByRole("button", { name, exact: true }).last().click();
      const see = (name) =>
        page.getByText(name, { exact: true }).last().waitFor();
      const visit = async (url) => {
        const res = await page.goto(url);
        assert.equal(res.status(), 200);
      };
      await visit("/groups");
      await see("Learn at your pace");
      await page.waitForURL("**/welcome");
      const browse = () =>
        page.waitForResponse(
          (r) =>
            r.url() ===
              "https://stvxrheakkrnytwpdpht.supabase.co/rest/v1/rpc/browse_courses" &&
            r.request().method() === "POST",
        );
      const first = browse();
      await click("Explore free courses");
      assert.equal((await first).status(), 200);
      await click("All skills");
      await see("240 skills · 10 categories");
      await click("Musical Instruments");
      const filtered = browse();
      await click("Violin");
      const res = await filtered;
      assert.equal(res.status(), 200);
      assert.equal(res.request().postDataJSON().term, "Violin");
      const courses = JSON.parse(await res.json());
      await see(courses[0]?.title || "No matching courses");
      await visit("/login");
      await see("Welcome back");
      await click("Verify an email address");
      await see("Resend email");
      await click("Resend email");
      await see("Enter a valid email address.");
      await visit("/reset-password");
      await see("Resend recovery email");
      await visit("/role-selection");
      await see("How do you want to start?");
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      assert.deepEqual(errors, []);
      console.log(
        "PASS",
        colorScheme,
        "deep links, route protection, live catalogue, skill filtering, login and role selection",
      );
      await page.close();
    }
  } finally {
    await browser.close();
  }
}
check().catch((e) => {
  console.error(e.message.slice(0, 300));
  process.exitCode = 1;
});

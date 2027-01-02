const { chromium } = require("playwright-core"),
  { PGlite } = require("@electric-sql/pglite"),
  { randomUUID } = require("crypto"),
  fs = require("fs"),
  assert = require("assert/strict");
const local = require("connect")();
local.use(require("serve-static")("dist"));
local.use((q, r) => {
  r.setHeader("Content-Type", "text/html");
  fs.createReadStream("dist/index.html").pipe(r);
});
// All browser requests stay on loopback or are intercepted in the test.
// SQL is performed by the application role in an isolated in-memory database.
// This exercises real screens and RLS, not hosted Auth, PostgREST or Realtime.
const actors = {
  admin: randomUUID(),
  teacher: randomUUID(),
  learner: randomUUID(),
  applicant: randomUUID(),
};
const displayNames = { learner: "Mira", teacher: "Alex", admin: "Robin" };
const filming = new WeakSet();
// Capture only scripted interactions with local identities. Never record authentication.
async function film(actor, scene, task) {
  const page = actor.page,
    dir = process.env.SKILLBOX_MOVIE_DIR;
  if (!dir) return task();
  const destination = require("node:path").join(dir, scene);
  fs.mkdirSync(destination, { recursive: true });
  let recording = true,
    index = 0;
  async function frame() {
    const bytes = await page.screenshot({
      type: "jpeg",
      quality: 91,
      scale: "css",
      timeout: 5000,
    });
    fs.writeFileSync(
      require("node:path").join(
        destination,
        String(index++).padStart(4, "0") + ".jpg",
      ),
      bytes,
    );
  }
  filming.add(page);
  await frame();
  const rolling = (async () => {
    while (recording && index < 55) {
      await new Promise((resolve) => setTimeout(resolve, 80));
      await frame().catch(() => {});
    }
  })();
  try {
    await task();
  } finally {
    recording = false;
    filming.delete(page);
    await rolling;
  }
  await page.waitForTimeout(400);
  await frame();
  fs.writeFileSync(
    require("node:path").join(destination, "count.txt"),
    String(index),
  );
}
async function screenshot(page, file) {
  const dir = process.env.SCREENSHOT_DIR;
  if (!dir) return;
  fs.mkdirSync(dir, { recursive: true });
  await page.waitForFunction(() =>
    Array.from(document.fonts).some(
      (f) => f.family.includes("SkillHeading") && f.status === "loaded",
    ),
  );
  await page.evaluate(() => document.fonts.ready);
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await page.screenshot({
    path: require("node:path").join(dir, file + ".png"),
    animations: "disabled",
  });
}
const db = new PGlite();
const sessions = {};
// Test the actual channel listener without contacting the hosted database. Only forward
// revisions the requesting actor can SELECT. No work, grade or profile content is sent.
const listeners = new Set();
function localSocket(ws, person) {
  const handle = { person, subscriptions: new Map(), ws };
  listeners.add(handle);
  ws.onClose(() => listeners.delete(handle));
  ws.onMessage((bytes) => {
    const { topic, event, ref, payload } = JSON.parse(String(bytes));
    const response = {};
    if (event === "phx_join") {
      const changes = (payload.config.postgres_changes || []).map(
        (value, i) => ({ ...value, id: i + 1 }),
      );
      handle.subscriptions.set(topic, changes);
      response.postgres_changes = changes;
    } else if (event === "phx_leave") handle.subscriptions.delete(topic);
    ws.send(
      JSON.stringify({
        topic,
        event: "phx_reply",
        ref,
        payload: { status: "ok", response },
      }),
    );
  });
}
async function assume(person) {
  if (person === "guest") await db.exec("reset role; set role anon");
  else
    await db.exec(
      "reset role;set role authenticated;set request.jwt.claim.sub='" +
        actors[person] +
        "';set request.jwt.claims='" +
        JSON.stringify({ session_id: sessions[person] }) +
        "'",
    );
}
const sent = new Map();
async function deliverChanges() {
  for (const { person, subscriptions, ws } of listeners) {
    if (!subscriptions.size) continue;
    await assume(person);
    const { rows } = await db.query("select * from activity_updates");
    for (const record of rows) {
      const key = person + record.id;
      const before = sent.get(key);
      if (before === record.revision) continue;
      sent.set(key, record.revision);
      for (const [topic, changes] of subscriptions) {
        const ids = changes
          .filter(
            (c) =>
              c.table === "activity_updates" &&
              (!c.filter || c.filter === "owner=eq." + record.owner),
          )
          .map((c) => c.id);
        if (ids.length)
          ws.send(
            JSON.stringify({
              topic,
              event: "postgres_changes",
              payload: {
                ids,
                data: {
                  schema: "public",
                  table: "activity_updates",
                  type: before ? "UPDATE" : "INSERT",
                  columns: [],
                  record,
                  old_record: {},
                  commit_timestamp: new Date().toISOString(),
                  errors: null,
                },
              },
            }),
          );
      }
    }
  }
}
let actorSerial = Promise.resolve();
const id = (k) => {
  assert.match(k, /^[a-z_][a-z0-9_]*$/);
  return '"' + k + '"';
};
async function rest(route, person, url) {
  const params = url.searchParams,
    req = route.request(),
    path = url.pathname.slice(9),
    body = req.postDataJSON() || {},
    values = [],
    arg = (v) => "$" + values.push(v);
  const rpc = path.startsWith("rpc/");
  const fields = (params.get("select") || "*")
    .split(",")
    .map((k) => (k === "*" ? "*" : id(k)))
    .join(",");
  const conditions = [];
  for (const [key, v] of params) {
    if (
      key === "on_conflict" &&
      path === "recent_courses" &&
      v === "student,course"
    )
      continue;
    if (["select", "order", "offset", "limit"].includes(key)) continue;
    if (v === "is.null") {
      conditions.push(id(key) + " is null");
      continue;
    }
    if (v.startsWith("in.("))
      conditions.push(
        id(key) + " in (" + v.slice(4, -1).split(",").map(arg).join(",") + ")",
      );
    else {
      const [op, ...rest] = v.split(".");
      assert.ok(["eq", "gt", "ilike"].includes(op));
      conditions.push(
        id(key) +
          (op === "eq" ? "=" : op === "ilike" ? " ilike " : ">") +
          arg(rest.join(".")),
      );
    }
  }
  const where = conditions.length ? " where " + conditions.join(" and ") : "";
  const order = params.has("order")
    ? " order by " +
      params
        .get("order")
        .split(",")
        .map(
          (k) => id(k.split(".")[0]) + (k.includes(".desc") ? " desc" : " asc"),
        )
        .join(",")
    : "";
  const limit = params.has("limit")
    ? " limit " + Number(params.get("limit"))
    : "";
  const keys = Object.keys(body);
  let q;
  if (rpc) {
    const name = path.slice(4);
    assert.ok(
      [
        "person",
        "browse_courses",
        "service_status",
        "can_resume",
        "pause_account",
        "resume_account",
        "syllabus",
        "group_directory",
        "moderate",
        "publish_course",
        "add_lesson",
        "enroll",
        "checkpoint",
        "grade",
        "submit_work",
        "append_note",
        "create_assessment",
        "assessment",
      ].includes(name),
      name,
    );
    q =
      "select * from public." +
      id(name) +
      "(" +
      keys.map((k) => id(k) + "=>" + arg(body[k])).join(",") +
      ")";
  } else if (req.method() === "GET")
    q = "select " + fields + " from " + id(path) + where + order + limit;
  else if (req.method() === "POST")
    q =
      "insert into " +
      id(path) +
      "(" +
      keys.map(id).join(",") +
      ") values(" +
      keys.map((k) => arg(body[k])).join(",") +
      ")" +
      (path === "recent_courses"
        ? " on conflict(student,course) do update set viewed=excluded.viewed"
        : "") +
      (params.has("select") ? " returning " + fields : "");
  else if (req.method() === "PATCH" && where)
    q =
      "update " +
      id(path) +
      " set " +
      keys.map((k) => id(k) + "=" + arg(body[k])).join(",") +
      where +
      (params.has("select") ? " returning " + fields : "");
  else throw Error("unsupported operation");
  const task = actorSerial.then(async () => {
    await assume(person);
    const rows = (await db.query(q, values)).rows;
    if (
      req.method() !== "GET" &&
      (!rpc || /^rpc\/(enroll|submit_work|checkpoint|grade|publish)/.test(path))
    )
      await deliverChanges();
    return rows;
  });
  actorSerial = task.catch(() => {});
  const rows = await task;
  if (rpc && path !== "rpc/person")
    return Object.values(rows[0] || {})[0] ?? null;
  if (req.headers().accept?.includes("object")) return rows[0] ?? null;
  return rows;
}
async function main() {
  await (await import("./fixture.mjs")).migrateFixture(db);
  for (const [person, uid] of Object.entries(actors)) {
    await db.query("insert into auth.users values($1,'{}')", [uid]);
    await db.query(
      "update profiles set username=$1,name=$4,role=$2 where id=$3",
      [
        person === "applicant" ? null : person,
        person === "admin" ? "admin" : "student",
        uid,
        displayNames[person] || "",
      ],
    );
  }
  const server = local.listen(0, "127.0.0.1");
  await require("node:events").once(server, "listening");
  const baseURL = "http://127.0.0.1:" + server.address().port;
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  let current;
  const errors = [];
  try {
    async function app(person) {
      const mail = [];
      let verified = false,
        passwordChanged = false;
      const page = await browser.newPage({
        baseURL,
        viewport: { width: 420, height: 830 },
        geolocation: { latitude: 18.528, longitude: 73.855 },
        permissions: ["geolocation"],
        deviceScaleFactor: process.env.SCREENSHOT_DIR ? 2 : 1,
        reducedMotion: "reduce",
        serviceWorkers: "block",
      });
      page.setDefaultTimeout(24000);
      await page.routeWebSocket(/.*/, (ws) => localSocket(ws, person));
      await page.route("**/*", async (route) => {
        const req = route.request(),
          url = new URL(req.url());
        if (url.origin === baseURL) return route.continue();
        if (
          process.env.SKILLBOX_LIVE_MAP === "1" &&
          req.method() === "GET" &&
          [
            "https://www.openstreetmap.org",
            "https://tile.openstreetmap.org",
          ].includes(url.origin)
        )
          return route.continue();
        if (!/^[a-z0-9]+\.supabase\.co$/.test(url.hostname))
          return route.abort();
        const reply = (payload, status = 200) =>
          route.fulfill({
            status,
            headers: {
              "Access-Control-Allow-Origin": "*",
              "Access-Control-Expose-Headers": "X-Supabase-Api-Version",
              "X-Supabase-Api-Version": "2024-01-01",
              "Access-Control-Allow-Headers": "*",
              "Access-Control-Allow-Methods":
                "POST, GET, PATCH, DELETE, OPTIONS",
            },
            contentType: "application/json",
            body: JSON.stringify(payload),
          });
        if (req.method() === "OPTIONS") return reply({});
        if (url.pathname.endsWith("/settings")) return reply({ external: {} });
        const user = {
          id: actors[person],
          email: person + "@example.invalid",
          role: "authenticated",
          email_confirmed_at: new Date().toISOString(),
          user_metadata:
            person === "applicant" ? { account_kind: "business" } : {},
        };
        if (
          url.pathname === "/auth/v1/signup" ||
          url.pathname === "/auth/v1/recover"
        ) {
          const body = req.postDataJSON();
          if (body.email === "unavailable@example.invalid")
            return reply(
              {
                code: "unexpected_failure",
                message: "Error sending confirmation email",
              },
              500,
            );
          if (body.email === "throttle@example.invalid")
            return reply(
              { code: "over_email_send_rate_limit", message: "limited" },
              429,
            );
          if (
            url.pathname.endsWith("/signup") &&
            body.email === "rejected@example.invalid"
          )
            return reply(
              {
                code: "email_address_not_authorized",
                message: "restricted recipient",
              },
              403,
            );
          if (
            body.email !== user.email ||
            !body.code_challenge ||
            !url.searchParams.get("redirect_to")?.endsWith("/auth/callback")
          )
            return reply(
              { message: "Invalid test redirect or challenge" },
              400,
            );
          if (url.pathname.endsWith("/signup")) {
            assert.deepEqual(body.data, { account_kind: "business" });
            mail.push("signup");
            return reply({ ...user, email_confirmed_at: null });
          }
          mail.push("recovery");
          verified = false;
          return reply({});
        }
        if (url.pathname === "/auth/v1/resend") {
          const payload = req.postDataJSON();
          assert.equal(payload.type, "signup");
          assert.equal(
            url.searchParams.get("redirect_to"),
            baseURL + "/auth/callback",
          );
          if (payload.email === "blocked@example.invalid")
            return reply(
              {
                code: "email_address_not_authorized",
                message: "team sender only",
              },
              403,
            );
          if (payload.email === "limited@example.invalid")
            return reply(
              { code: "over_email_send_rate_limit", message: "email limit" },
              429,
            );
          assert.equal(payload.email, user.email);
          mail.push("signup");
          return reply({});
        }
        if (url.pathname === "/auth/v1/verify") {
          const body = req.postDataJSON();
          if (
            verified ||
            body.type !== mail.at(-1) ||
            body.email !== user.email ||
            body.token !== "362759"
          )
            return reply({ code: "otp_expired", message: "Code expired" }, 403);
          verified = true;
        }
        if (
          url.pathname === "/auth/v1/token" ||
          url.pathname === "/auth/v1/verify"
        ) {
          sessions[person] = randomUUID();
          const start = actorSerial.then(async () => {
            await db.exec("reset role");
            await db.query(
              "insert into auth.sessions(id,user_id) values($1,$2)",
              [sessions[person], actors[person]],
            );
          });
          actorSerial = start.catch(() => {});
          await start;
          return reply({
            user,
            expires_in: 3599,
            access_token: "test-only-" + person,
            refresh_token: "local-only",
            token_type: "bearer",
          });
        }
        if (url.pathname === "/auth/v1/user") {
          if (req.method() === "PUT") {
            assert.equal(verified, true);
            assert.equal(mail.at(-1), "recovery");
            assert.equal(
              req.headers().authorization,
              "Bearer test-only-" + person,
            );
            assert.equal(req.postDataJSON().password, "replacement-local-only");
            passwordChanged = true;
          }
          return reply(user);
        }
        if (url.pathname === "/auth/v1/logout") return reply({});
        if (!url.pathname.startsWith("/rest/v1/")) return route.abort();
        try {
          if (
            [
              "/rest/v1/rpc/service_status",
              "/rest/v1/rpc/browse_courses",
            ].includes(url.pathname)
          )
            return await reply(await rest(route, "guest", url));
          if (req.headers().authorization !== "Bearer test-only-" + person)
            throw Error("missing test actor");
          return await reply(await rest(route, person, url));
        } catch (e) {
          errors.push([url.pathname, e.message.slice(0, 130)]);
          return reply({ message: "fixture query error" }, 400);
        }
      });
      page.on("console", (m) => {
        if (m.type() === "error")
          console.log(
            "Error in UI",
            m
              .text()
              .replace(/(https?:\/\/\S+|sb_publishable_\S+)/g, "url")
              .slice(0, 300),
          );
      });
      page.on("pageerror", (e) => errors.push(e.message.slice(0, 120)));
      const act = {
        page,
        go: async (url) => {
          current = page;
          await page.goto(url);
        },
        see: async (label) => {
          current = page;
          await page.getByText(label, { exact: true }).last().waitFor();
          console.log(person, "saw", label);
        },
        click: async (name) => {
          current = page;
          const control = page
            .getByRole("button", { name, exact: true })
            .last();
          if (filming.has(page)) {
            await control.scrollIntoViewIfNeeded();
            await control.evaluate((el) => {
              const rect = el.getBoundingClientRect();
              const dot = document.createElement("div");
              dot.style.cssText =
                "pointer-events:none;z-index:2147483600;position:fixed;left:" +
                (rect.x + rect.width / 2 - 15) +
                "px;top:" +
                (rect.y + rect.height / 2 - 15) +
                "px;width:26px;height:26px;border-radius:100%;background:#0083ff80;border:2px solid #fff;box-shadow:0 0 0 5px #0083ff38";
              document.body.append(dot);
              setTimeout(() => dot.remove(), 440);
            });
            await page.waitForTimeout(350);
          }
          await control.click();
          if (filming.has(page)) await page.waitForTimeout(520);
          console.log(person, "pressed", name);
        },
        fill: async (k, v) => {
          current = page;
          await page.getByLabel(k, { exact: true }).last().fill(v);
          if (filming.has(page)) await page.waitForTimeout(470);
        },
      };
      if (person === "applicant") {
        await act.go("/verify-email");
        await act.fill("Email", "blocked@example.invalid");
        await act.click("Resend email");
        await act.see(
          "The email service currently accepts team addresses only. Contact SkillBOX support to enable delivery to your address.",
        );
        await act.fill("Email", "limited@example.invalid");
        await act.click("Resend email");
        await act.see(
          "Too many email requests. Check spam and use the newest email. If none arrives, wait before requesting another.",
        );
        await page
          .getByRole("button", { name: /^Resend in / })
          .last()
          .waitFor();
        assert.deepEqual(mail, []);
        await act.go("/role-selection");
        await act.click(/^Coach .*Start instructor application$/);
        await act.see("Coach");
        await act.fill("Email", "throttle@example.invalid");
        await act.fill("Password", "only-for-local-ui");
        await act.click("Continue");
        const retry = page
          .getByRole("button", { name: /^Try again in / })
          .last();
        await retry.waitFor();
        assert.equal(await retry.isEnabled(), false);
        assert.equal(
          await page
            .getByRole("button", { name: "Return to verification" })
            .count(),
          0,
        );
        await act.fill("Email", "unavailable@example.invalid");
        await act.click("Continue");
        await act.see(
          "The email service couldn’t send a message. Try again later or contact SkillBOX support.",
        );
        assert.deepEqual(mail, []);
        await act.fill("Email", "rejected@example.invalid");
        await act.fill("Password", "only-for-local-ui");
        await act.click("Continue");
        await act.see(
          "The email service currently accepts team addresses only. Contact SkillBOX support to enable delivery to your address.",
        );
        assert.deepEqual(mail, []);
        await act.fill("Email", "applicant@example.invalid");
        await act.click("Continue");
        await act.see("Verify your email");
        assert.deepEqual(mail, ["signup"]);
        assert.ok(!page.url().includes("applicant"));
        await page
          .getByRole("button", { name: /^Resend in / })
          .last()
          .waitFor();
        await page.reload();
        await act.see("Verify your email");
        await act.fill("Email", "applicant@example.invalid");
        await act.click("Resend email");
        await act.see(
          "Request accepted. Check your inbox and spam folder for the newest email.",
        );
        assert.deepEqual(mail, ["signup", "signup"]);
        await act.fill("Email code", "111111");
        await act.click("Continue");
        await act.see(
          "This code is invalid or expired. Use the newest email or request another.",
        );
        await act.fill("Email code", "362 759");
        await act.click("Continue");
        await act.see("Set up your profile");
        await act.fill("Name", "Jules");
        await act.fill("Username", "jules");
        await act.click("Save profile");
        await page.waitForURL((url) =>
          ["/home", "/account"].includes(url.pathname),
        );
        if (new URL(page.url()).pathname === "/home") await act.go("/account");
        await act.see("Coach applicant · @jules");
        await act.see("Teach on SkillBOX");
        await act.click("Sign out");
        await act.see("Learn at your pace");
        await act.go("/forgot-password");
        await act.fill("Email", "applicant@example.invalid");
        await act.click("Send recovery email");
        await act.see("Choose a password");
        assert.deepEqual(mail, ["signup", "signup", "recovery"]);
        await page
          .getByRole("button", { name: /^Resend in / })
          .last()
          .waitFor();
        await page.reload();
        await act.see("Choose a password");
        await act.fill("Email", "applicant@example.invalid");
        await act.click("Resend recovery email");
        await act.see(
          "Request accepted. Check your inbox and spam folder for the newest email.",
        );
        assert.deepEqual(mail, ["signup", "signup", "recovery", "recovery"]);
        await act.fill("Email code", "111111");
        await act.fill("Password", "replacement-local-only");
        await act.click("Update password");
        await act.see(
          "This code is invalid or expired. Use the newest email or request another.",
        );
        assert.equal(passwordChanged, false);
        await act.fill("Email code", "362759");
        await act.click("Update password");
        await act.see("Hello, Jules");
        assert.equal(passwordChanged, true);
        await page.reload();
        await act.see("Hello, Jules");
        await page.close();
        return;
      }
      await act.go("/login");
      await act.fill("Email", person + "@example.invalid");
      await act.fill("Password", "only-for-local-ui");
      await act.click("Sign in");
      await act.see("Hello, " + displayNames[person]);
      await page.reload();
      await act.see("Hello, " + displayNames[person]);
      return act;
    }
    await app("applicant");
    const t = await app("teacher");
    await t.click("Switch to Coach");
    await t.see("Teach on SkillBOX");
    await t.fill(
      "Describe your teaching experience",
      "I have taught math for five years.",
    );
    await t.click("Apply");
    await t.see("pending");
    const a = await app("admin");
    await a.go("/admin/dashboard");
    await a.fill("Review reason", "Reviewed credentials");
    await a.click("Mark approved");
    await a.click("Confirm approved");
    await a.see("No pending applications.");
    await t.click("Check application status");
    await t.go("/home");
    await t.see("Hello, Alex");
    await film(t, "coach", async () => {
      await t.click("Switch to Coach");
      await t.see("Coach studio");
    });
    await t.page.reload();
    await t.see("Coach studio");
    await screenshot(t.page, "empty-studio");
    await t.click("Switch to Learner");
    await t.see("Hello, Alex");
    await t.click("Switch to Coach");
    await t.see("Coach studio");
    await t.click("Manage my venue");
    await t.fill("Business name", "Riverside Academy");
    await t.fill("City or area", "Pune");
    await t.fill("Latitude", "18.52041");
    await t.fill("Longitude", "73.85672");
    await t.click("Publish venue");
    await t.click("Confirm public venue");
    await t.see("Listed on the map");
    await t.go("/instructor/dashboard");
    await t.click("Create course");
    await t.click("Other");
    await t.fill("Other skill", "Kite design");
    await t.fill("Title", "Algebra basics");
    await t.click("Save draft and exit");
    await t.click("Continue draft");
    assert.equal(
      await t.page
        .getByLabel("Other skill", { exact: true })
        .last()
        .inputValue(),
      "Kite design",
    );
    await t.fill("Title", "");
    await film(t, "skills", async () => {
      await t.click("All skills");
      await t.see("240 skills · 10 categories");
      await screenshot(t.page, "skills");
      await t.click("Professional Skills");
      await t.click("Mathematics");
    });
    await film(t, "draft", async () => {
      await t.fill("Title", "Algebra basics");
      await t.fill("Description", "A lesson on linear equations.");
    });
    await t.click("Save draft and exit");
    await t.click("Continue draft");
    await t.click("Save and continue");
    await t.fill("Module", "Section A");
    await t.fill("Lesson title", "Intro");
    await t.fill("Content or instructions", "Read about the variable x.");
    await t.click("Add lesson");
    await t.see("1. Intro");
    await t.click("quiz");
    await t.fill("Lesson title", "Variables");
    await t.fill("Content or instructions", "Choose a number.");
    await t.fill("Minutes allowed (0 for untimed)", "5");
    await t.fill("Question", "Which is larger?");
    await t.fill("Choices, one per line", "Four\nThree");
    await t.fill("Correct choice number (starts at 1)", "1");
    await t.click("Save quiz to draft");
    await t.see("2. Variables");
    await t.click("assignment");
    await t.fill("Lesson title", "Practice");
    await t.fill("Content or instructions", "Solve x + 1 = 4.");
    await t.click("Add lesson");
    await t.see("3. Practice");
    const l = await app("learner");
    await l.see("No courses here yet.");
    const tiles = [];
    l.page.on("response", (res) => {
      const url = new URL(res.url());
      if (
        url.hostname === "tile.openstreetmap.org" &&
        res.ok() &&
        res.headers()["content-type"] === "image/png"
      )
        tiles.push(url.pathname);
    });
    await l.go("/skills");
    await l.click("All skills");
    await l.fill("Search skills and categories", "Cajon");
    await l.click("Cajón");
    await l.see("No matching courses yet.");
    await l.go("/home");
    await l.click("Training map");
    await l.see("Riverside Academy");
    await l.fill("City or area", "Pune");
    await l.click("Find venues");
    await l.see("Riverside Academy");
    await l.click("Show Riverside Academy");
    if (process.env.SKILLBOX_LIVE_MAP === "1") {
      if (!tiles.some((v) => /^\/(1[2-9])\//.test(v)))
        await l.page.waitForResponse(
          (res) =>
            /^https:\/\/tile\.openstreetmap\.org\/1[2-9]\//.test(res.url()) &&
            res.ok() &&
            res.headers()["content-type"] === "image/png",
          { timeout: 30000 },
        );
      await l.page.waitForFunction(
        () => {
          const tiles = Array.from(document.images).filter((img) =>
            img.src.startsWith("https://tile.openstreetmap.org/14/"),
          );
          return (
            tiles.length >= 4 &&
            tiles.every((img) => img.complete && img.naturalWidth === 256)
          );
        },
        null,
        { timeout: 40000 },
      );
      console.log("PASS live OpenStreetMap marker and tiles");
    }
    await film(l, "map", async () => {
      await l.click("Find nearest coaches");
      await l.see("0.9 km away");
    });
    await screenshot(l.page, "map");
    if (process.env.SKILLBOX_LIVE_MAP !== "1") {
      await l.click("Zoom in");
      await l.click("Center venue");
    }
    await l.click("Football");
    await l.see("No matching venues");
    await l.click("Clear filters");
    await l.see("Riverside Academy");
    await l.go("/home");
    await l.see("No courses here yet.");
    await t.click("Save and continue");
    await t.see("Free enrollment. Only enrolled learners can open lessons.");
    await t.click("Save and continue");
    await t.see("4 of 5 · Preview");
    await t.click("Save and continue");
    await t.click("Publish course");
    await t.see("0 learners");
    await l.see("Algebra basics");
    console.log("PASS learner received catalog change");
    await l.go("/home");
    await l.see("Algebra basics");
    await screenshot(l.page, "dashboard");
    await film(l, "guide", async () => {
      await l.click("Open skill guide");
      await l.see("Skill guide");
      await l.fill("Ask about a skill", "What should I learn this year?");
      await l.click("Send question");
      await l.click("Football");
      await l.see("Find football coaches");
    });
    await screenshot(l.page, "guide");
    await l.click("Weekly plan");
    await l.page
      .getByText(/Day 7 · Compare/)
      .last()
      .waitFor();
    await l.fill("Ask about a skill", "Mathematics");
    await l.click("Send question");
    await l.see("Algebra basics");
    await l.click("Find mathematics coaches");
    await l.see("Riverside Academy");
    await l.go("/home");
    await l.see("Algebra basics");
    await l.click("Explore courses");
    await l.see("Algebra basics");
    await film(l, "discover", async () => {
      await l.click("Switch to dark mode");
      await l.see("Browse courses");
    });
    await l.see("Browse courses");
    await l.page
      .getByRole("button", { name: "Switch to light mode" })
      .last()
      .waitFor();
    await screenshot(l.page, "discovery");
    await l.click("Switch to light mode");
    await l.click("View course");
    await l.see("1. Section A · Intro · article");
    assert.equal(
      await l.page
        .getByText("Read about the variable x.", { exact: true })
        .count(),
      0,
    );
    await film(l, "enroll", async () => {
      await l.click("Enroll for free");
      await l.click("Confirm free enrollment");
      await l.click("Start course");
      await l.see("Read about the variable x.");
    });
    await l.click("Mark complete");
    await l.see("✓ Completed");
    await l.click("Next · Variables");
    await film(l, "quiz", async () => {
      await l.click("Start quiz");
      await l.click("Four");
      await l.see("Question 1 of 1 · 1 saved");
    });
    await l.page.reload();
    await l.see("Question 1 of 1 · 1 saved");
    await l.click("Submit quiz");
    await l.see("✓ Completed");
    await l.click("Next · Practice");
    await l.fill("Your solution", "x is three.");
    await l.click("Submit work");
    await l.see("x is three. · Awaiting review");
    await t.see("1 learner");
    console.log("PASS teacher received enrollment");
    await t.go("/home");
    await t.see("Your classes");
    await t.see("Algebra basics");
    await t.page.getByText("1", { exact: true }).nth(2).waitFor();
    await screenshot(t.page, "studio");
    await t.click("View course");
    await t.click("Practice");
    await t.see("x is three.");
    await film(t, "grade", async () => {
      await t.fill("Score out of 100", "90");
      await t.fill("Feedback", "Correct answer");
      await t.click("Submit grade");
      await t.see("90/100 · Correct answer");
    });
    await l.see("x is three. · 90 Correct answer");
    console.log("PASS learner received feedback");
    await t.go("/instructor/dashboard");
    await t.click("View course");
    await t.click("Course announcements");
    await t.fill("Announcement", "Check your feedback this week.");
    await t.click("Post announcement");
    await t.see("Check your feedback this week.");
    await l.go("/announcements");
    await l.see("Check your feedback this week.");
    await l.click("Algebra basics");
    await l.click("Study groups");
    await l.fill("Group name", "Algebra club");
    await l.click("Create group");
    await l.click("Open");
    await l.fill("Message", "How did everyone do?");
    await l.click("Post");
    await l.click("View and reply");
    await l.see("Write the first reply.");
    await film(l, "group", async () => {
      await l.fill("Message", "Challenge complete!");
      await l.click("Reply");
      await l.see("Challenge complete!");
    });
    await l.click("Group members");
    await l.see("You · Group founder");
    await l.go("/feed");
    await l.see("Challenge complete!");
    await l.go("/learning");
    await l.see("Algebra basics");
    await l.see("✓ Completed");
    await screenshot(l.page, "learning");
    await l.go("/home");
    await l.see("1 day streak");
    await l.page
      .getByText("1 day streak", { exact: true })
      .last()
      .evaluate((el) => el.scrollIntoView({ block: "center" }));
    await screenshot(l.page, "streak");
    await film(l, "streak", async () => {
      await l.click("1 day streak. View achievements");
      await l.see("Achievements");
    });
    await l.go("/learning");
    await l.see("✓ Completed");
    await l.click("Assignments");
    await l.see("90/100 · Correct answer");
    await l.click("Quizzes");
    await l.see("Passed");
    await l.go("/account");
    await l.click("Sign out");
    await l.see("Learn at your pace");
    await l.page.reload();
    await l.see("Learn at your pace");
    await l.click("Explore free courses");
    await l.see("Algebra basics");
    await l.fill("Search courses", "chemistry");
    await l.click("Search");
    await l.see("No matching courses");
    await l.click("Clear search");
    await l.click("Sign in to view course");
    const loginAgain = async () => {
      await l.fill("Email", "learner@example.invalid");
      await l.fill("Password", "only-for-local-ui");
      await l.click("Sign in");
    };
    await loginAgain();
    await l.page.waitForURL((url) =>
      /^\/courses\/[a-f0-9-]+$/.test(url.pathname),
    );
    await l.see("Algebra basics");
    await l.go("/instructor/dashboard");
    await l.see("Access restricted");
    await l.click("Go to Profile");
    await l.click("Edit profile");
    await l.fill("Bio", "Studying algebra");
    await l.click("Save profile");
    await l.see("Studying algebra");
    await l.page.reload();
    await l.see("Studying algebra");
    await l.go("/settings/appearance");
    await l.click("Large text off");
    await l.see("Large text on");
    await l.click("High contrast off");
    await l.see("High contrast on");
    await l.page.reload();
    await l.see("High contrast on");
    await l.see("Large text on");
    await l.click("Restore default appearance");
    await l.see("Large text off");
    await l.go("/learning/study-timer");
    await l.click("Short break");
    await l.click("Start");
    await l.see("Pause");
    await l.click("Reset");
    await l.see("Start");
    await l.go("/settings/privacy");
    await l.click("Pause my account");
    await l.click("Confirm pause and sign out");
    await l.see("Learn at your pace");
    await l.click("Sign in");
    await loginAgain();
    await l.see("Account paused");
    await l.click("Resume my account");
    await l.see("Hello, Mira");
    await l.go("/learning");
    await l.see("✓ Completed");
    async function changeAvailability(maintenance, version) {
      await actorSerial;
      await db.exec("reset role");
      await db.query(
        "update platform_settings set maintenance=$1,minimum_version=$2",
        [maintenance, version],
      );
    }
    await changeAvailability(true, "0.0.0");
    await l.page.reload();
    await l.see("Maintenance in progress");
    await changeAvailability(false, "99.0.0");
    await l.click("Check again");
    await l.see("Update required");
    await changeAvailability(false, "0.0.0");
    await l.click("Check again");
    await l.see("✓ Completed");
    assert.deepEqual(errors, []);
    console.log(
      "PASS local multi-account UI with isolated Auth transport and PGlite migrations",
    );
  } catch (e) {
    console.log("Errors", errors.slice(0, 5));
    console.log(
      "Last screen",
      new URL(current.url()).pathname,
      (await current.locator("body").innerText()).slice(-600),
    );
    throw e;
  } finally {
    await browser.close();
    server.close();
    await db.close();
  }
}
main().catch((e) => {
  console.error(e.message.slice(0, 350));
  process.exitCode = 1;
});

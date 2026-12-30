// Render actual signed-out routes from the built web app at phone dimensions.
const { chromium } = require("playwright-core");
const fs = require("node:fs");
const path = require("node:path");
const app = require("connect")();
app.use(require("serve-static")("dist"));
app.use((q, r) => {
  r.setHeader("Content-Type", "text/html");
  fs.createReadStream("dist/index.html").pipe(r);
});
async function capture() {
  if (!fs.existsSync("dist/index.html")) throw Error("Export web first");
  const out = process.env.SCREENSHOT_DIR || "docs/screenshots";
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  const server = app.listen(0, "127.0.0.1");
  try {
    await require("node:events").once(server, "listening");
    const baseURL = "http://127.0.0.1:" + server.address().port;
    const shots = [];
    for (const [pageName, theme, title] of [
      ["welcome", "light", "Learn at your pace"],
      ["role-selection", "dark", "How do you want to start?"],
      ["login", "light", "Welcome back"],
    ]) {
      const page = await browser.newPage({
        baseURL,
        colorScheme: theme,
        reducedMotion: "reduce",
        viewport: { width: 390, height: 848 },
        deviceScaleFactor: 2,
      });
      await page.goto("/" + pageName);
      await page
        .getByText(title, { exact: true })
        .last()
        .waitFor({ timeout: 14000 });
      await page.waitForFunction(
        () =>
          document.fonts.check("24px SkillHeading") &&
          Array.from(document.fonts).some(
            (f) => f.family.includes("SkillHeading") && f.status === "loaded",
          ),
      );
      await page.evaluate(() => document.fonts.ready);
      const image = await page.screenshot({
        path: path.join(out, pageName + "-phone.png"),
        animations: "disabled",
      });
      shots.push(image.toString("base64"));
      await page.close();
    }
    const stage = await browser.newPage({
      viewport: { width: 1460, height: 1060 },
    });
    await stage.setContent(
      `<!doctype html><style>
 body{margin:0;height:1060px;background:#f2f2e8;overflow:hidden;display:flex;align-items:center;justify-content:center;gap:48px}
 body:before,body:after{content:"";position:absolute;border-radius:100%;height:1260px;width:1260px;background:#bce6d3;left:-480px;top:-260px}
 body:after{background:#ffdc79;left:700px;top:160px}
 figure{z-index:1;margin:0;border:9px solid #122723;border-radius:51px;overflow:hidden;box-shadow:0 30px 40px #0e332c32,0 12px 16px #14292020;background:#122723}
 img{display:block;width:390px;height:848px;border-radius:41px}
 figure:first-child{transform:translateY(24px) rotate(-3deg)}
 figure:nth-child(2){transform:translateY(-31px)}
 figure:last-child{transform:translateY(24px) rotate(3deg)}
 </style>` +
        shots
          .map(
            (src) =>
              '<figure><img src="data:image/png;base64,' + src + '"/></figure>',
          )
          .join(""),
    );
    await stage.evaluate(() =>
      Promise.all([...document.images].map((i) => i.decode())),
    );
    await stage.screenshot({ path: path.join(out, "skillbox-preview.png") });
    const pages = ["dashboard", "discovery", "learning"].map((name) =>
      path.join(out, name + ".png"),
    );
    if (pages.every((file) => fs.existsSync(file))) {
      await stage.setContent(
        `<!DOCTYPE html><style>
        body{margin:0;background:linear-gradient(112deg,#daeee4 0 40%,#ffdf89 40% 70%,#f7f4e9 70%);display:flex;align-items:center;justify-content:center;height:1060px;gap:46px}
        figure{margin:0;border:9px solid #102420;background:#102420;border-radius:49px;box-shadow:0 22px 38px #173e3338,0 6px 10px #173e331a}
        figure:nth-child(2){transform:translateY(-32px)}
        img{display:block;object-fit:contain;width:420px;height:830px;border-radius:40px}
      </style>` +
          pages
            .map(
              (file) =>
                '<figure><img src="data:image/png;base64,' +
                fs.readFileSync(file).toString("base64") +
                '"></figure>',
            )
            .join(""),
      );
      await stage.evaluate(() =>
        Promise.all([...document.images].map((i) => i.decode())),
      );
      await stage.screenshot({ path: path.join(out, "learning-preview.png") });
    }
  } finally {
    server.close();
    await browser.close();
  }
}
capture().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});

// Compose a silent walkthrough from recorded test interactions and real app screenshots.
const { chromium } = require("playwright-core");
const fs = require("node:fs"),
  path = require("node:path"),
  { execFileSync } = require("node:child_process");
const input = path.resolve(process.env.SCREENSHOT_DIR || ".cache/blue");
const output = path.resolve("docs/screenshots");
const encoder = process.env.FFMPEG || "ffmpeg";
const temp = path.join(input, "video");
for (const d of [output, temp]) fs.mkdirSync(d, { recursive: true });
const chapters = [
  [
    "welcome-phone",
    "SkillBox",
    "Learn a skill.\nShare one, too.",
    "From your first lesson to coaching a class, here’s how the two workspaces fit together.",
  ],
  [
    "role-selection-phone",
    "Your account",
    "Choose how\nyou’ll start.",
    "Learners can join courses. Coaches submit their experience for review before publishing.",
  ],
  [
    "login-phone",
    "Sign in",
    "One account\nfor both roles.",
    "Use your verified email to sign in. The same profile keeps your learning history when you switch roles.",
  ],
  [
    "coach",
    "Coach studio",
    "Switch to\nCoach.",
    "Approved coaches can move between their own studies and the tools for teaching.",
  ],
  [
    "skills",
    "Skill library",
    "240 skills.\nTen categories.",
    "Browse sports, instruments, languages and more. If you teach a different skill, choose Other and name it.",
  ],
  [
    "draft",
    "Coach studio",
    "Create a\ncourse.",
    "Choose a skill or enter your own. Save the draft, add lessons and assignments, then review before publishing.",
  ],
  [
    "dashboard",
    "Learner home",
    "Choose your\nnext step.",
    "Search courses, pick up a lesson or check your progress for the week.",
  ],
  [
    "guide",
    "Skill guide",
    "Ask where\nto begin.",
    "Get a practice idea, ask for a weekly plan or find courses on a specific skill. The guide runs on your device.",
  ],
  [
    "map",
    "Nearby coaches",
    "Find a place\nto practice.",
    "Search by area or use your location once. Select a listed venue to open the coach’s courses or get directions.",
  ],
  [
    "discover",
    "Explore",
    "Browse in\ndark mode.",
    "Filter published courses by topic, level or language. Your display preference stays on this device.",
  ],
  [
    "enroll",
    "My learning",
    "Join a course.",
    "Preview the syllabus, confirm free enrollment and open the first lesson.",
  ],
  [
    "quiz",
    "Practice",
    "Check what\nyou know.",
    "Answer a timed question. Your saved choice returns if you reload the quiz.",
  ],
  [
    "studio",
    "Coach studio",
    "Check your\nclasses.",
    "See published courses, unique learners and assignments waiting for a grade.",
  ],
  [
    "grade",
    "Coach studio",
    "Give feedback.",
    "Review the submitted work, enter a score and send feedback to the learner.",
  ],
  [
    "group",
    "Community",
    "Learn together.",
    "Share a question in a course group and reply to classmates.",
  ],
  [
    "streak",
    "Achievements",
    "Build a daily\nstreak.",
    "Complete a new lesson to add a study day. Check your activity and best streak in Achievements.",
  ],
  [
    "learning",
    "My learning",
    "See the results.",
    "Review completed courses, quiz results, assignment feedback and certificates.",
  ],
];
const data = (file) => fs.readFileSync(file).toString("base64");
const logo = data("assets/images/skillbox-logo.png");
const font = (weight) =>
  data(
    "node_modules/@expo-google-fonts/dm-sans/" +
      weight +
      "/DMSans_" +
      weight +
      ".ttf",
  );
const medium = font("500Medium"),
  bold = font("700Bold");
const encode = (...args) =>
  execFileSync(encoder, ["-y", "-hide_banner", "-loglevel", "error", ...args], {
    cwd: temp,
    windowsHide: true,
    stdio: ["ignore", "ignore", "inherit"],
  });
async function run() {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  const files = [];
  try {
    const stage = await browser.newPage({
      viewport: { width: 1400, height: 900 },
      deviceScaleFactor: 1,
    });
    for (const [i, [source, section, title, note]] of chapters.entries()) {
      const scene = path.join(input, "scenes", source),
        recorded = fs.existsSync(path.join(scene, "count.txt"));
      const count = recorded
        ? Number(fs.readFileSync(path.join(scene, "count.txt"), "utf8"))
        : 1;
      const still = path.join(input, source + ".png");
      if (!recorded && !fs.existsSync(still)) throw Error("Missing " + source);
      const night = [1, 3, 6, 8, 11, 13].includes(i);
      const bg = night ? "#09162c" : "#edf5ff",
        ink = night ? "#f3f8ff" : "#081c39",
        muted = night ? "#b7cfea" : "#375570",
        blue = night ? "#6db8ff" : "#0064ce";
      const theme = night ? "#10284e" : "#c7e1ff";
      const image = recorded
        ? ""
        : '<img class="shot" src="data:image/png;base64,' + data(still) + '">';
      const html =
        '<!DOCTYPE html><meta charset="utf-8"><style>' +
        "@font-face{font-family:dm;src:url(data:font/ttf;base64," +
        medium +
        ");font-weight:500}@font-face{font-family:dm;src:url(data:font/ttf;base64," +
        bold +
        ");font-weight:700}" +
        "*{box-sizing:border-box}body{margin:0;overflow:hidden;background:" +
        bg +
        ";color:" +
        ink +
        ';font:500 28px dm}body:after{content:"";position:absolute;width:1170px;height:1170px;top:-260px;left:635px;background:linear-gradient(135deg,' +
        theme +
        ',#0083ff);border-radius:50%;z-index:-2}body:before{content:"";position:absolute;border:2px solid #ffffff57;left:770px;top:85px;width:732px;height:732px;border-radius:50%;z-index:-1}' +
        "main{position:absolute;left:94px;top:73px;width:638px}header{display:flex;align-items:center;gap:14px;font-size:36px;font-weight:700;letter-spacing:-1.6px}header img{width:76px;height:76px;border-radius:23px}b{color:" +
        blue +
        "}section{margin-top:119px;color:" +
        blue +
        ";font-weight:700;font-size:22px;letter-spacing:2px;text-transform:uppercase}h1{font-size:82px;line-height:1.04;margin:23px 0;letter-spacing:-4px;white-space:pre-line}p{color:" +
        muted +
        ";margin:0;line-height:1.36;max-width:588px}footer{position:absolute;bottom:63px;left:94px;color:" +
        muted +
        ";font-size:19px}footer div{display:flex;gap:6px;margin-top:18px}i{width:35px;height:6px;border-radius:8px;background:" +
        theme +
        "}i.on{background:#0083ff}.phone{position:absolute;left:838px;top:23px;width:444px;height:854px;border:12px solid #061328;background:#edf5ff;border-radius:55px;box-shadow:0 24px 55px #00193652;overflow:hidden}.shot{width:420px;height:830px;object-fit:cover;object-position:top}.cover{position:absolute;top:695px;left:94px;background:#0083ff;padding:18px 34px;border-radius:44px;font-size:24px;font-weight:700;color:white}</style>" +
        '<main><header><img src="data:image/png;base64,' +
        logo +
        '"><span>Skill<b>Box</b></span></header><section>' +
        String(i + 1).padStart(2, "0") +
        " &nbsp; / &nbsp; " +
        section +
        "</section><h1>" +
        title +
        "</h1><p>" +
        note +
        '</p></main><div class="phone">' +
        image +
        "</div><footer>Product walkthrough &nbsp; · &nbsp; Isolated practice accounts<div>" +
        chapters
          .map((_, k) => '<i class="' + (k <= i ? "on" : "") + '"></i>')
          .join("") +
        "</div></footer>";
      await stage.setContent(html);
      await stage.evaluate(async () => {
        await document.fonts.ready;
        await Promise.all([...document.images].map((i) => i.decode()));
      });
      if (i === 0) {
        await stage.evaluate(() =>
          document.body.insertAdjacentHTML(
            "beforeend",
            '<div class="cover">▶ &nbsp; Watch the walkthrough</div>',
          ),
        );
        await stage.screenshot({
          path: path.join(output, "walkthrough-cover.png"),
        });
        await stage.evaluate(() => document.querySelector(".cover").remove());
      }
      const bgfile = "background-" + i + ".png";
      if (
        (process.env.RESUME_RENDER || process.env.RENDER_SCENE) &&
        fs.existsSync(path.join(temp, "chapter-" + i + ".mp4")) &&
        (process.env.RENDER_SCENE
          ? process.env.RENDER_SCENE !== source
          : i < Number(process.env.RESUME_RENDER))
      ) {
        files.push("file 'chapter-" + i + ".mp4'");
        continue;
      }
      await stage.screenshot({ path: path.join(temp, bgfile) });
      const seconds = recorded ? Math.max(5, Math.min(8, count / 4.8)) : 4.5;
      const frameCount = Math.round(seconds * 24);
      const filters = recorded
        ? "[1:v]scale=420:830:flags=lanczos,setsar=1,format=rgba,geq=r='r(X,Y)':g='g(X,Y)':b='b(X,Y)':a='if(gt(hypot(max(0,abs(X-210)-167),max(0,abs(Y-415)-372)),43),0,255)'[screen];[0:v][screen]overlay=850:35:eof_action=repeat,"
        : "[0:v]";
      const raw = recorded
        ? [
            "-t",
            String(seconds - 1.3),
            "-framerate",
            String(count / (seconds - 1.3)),
            "-start_number",
            "0",
            "-i",
            path.join(scene, "%04d.jpg"),
          ]
        : [];
      const file = "chapter-" + i + ".mp4";
      encode(
        "-loop",
        "1",
        "-framerate",
        "24",
        "-i",
        bgfile,
        ...raw,
        "-filter_complex",
        filters +
          "fade=t=in:s=0:n=6,fade=t=out:s=" +
          (frameCount - 6) +
          ":n=6,format=yuv420p[video]",
        "-map",
        "[video]",
        "-frames:v",
        String(frameCount),
        "-an",
        "-c:v",
        "libx264",
        "-preset",
        "veryfast",
        "-threads",
        "3",
        "-crf",
        "17",
        file,
      );
      files.push("file '" + file + "'");
      console.log("Rendered", source);
    }
  } finally {
    await browser.close();
  }
  fs.writeFileSync(path.join(temp, "chapters.txt"), files.join("\n"));
  encode(
    "-f",
    "concat",
    "-safe",
    "0",
    "-i",
    "chapters.txt",
    "-c",
    "copy",
    "-movflags",
    "+faststart",
    path.join(output, "skillbox-walkthrough.mp4"),
  );
}
run().catch((e) => {
  console.error(e.message.slice(0, 400));
  process.exitCode = 1;
});

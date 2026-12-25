import { chromium } from "playwright";
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import assert from "node:assert/strict";
import { evaluate, fixture } from "./evaluate.mjs";
const env = {
  ...process.env,
  SECRET_KEY: randomUUID(),
  PM_DEMO: "0",
  DATABASE_URL: "sqlite:///" + randomUUID() + ".sqlite3",
  PYTHONUNBUFFERED: "1",
};
const run = (...args) =>
  spawn("../.venv/Scripts/python.exe", ["manage.py", ...args], {
    env,
    cwd: "../backend",
    stdio: ["ignore", "pipe", "inherit"],
  });
const password = randomUUID();
const seed = run("migrate");
seed.stdout.resume();
assert.equal((await once(seed, "exit"))[0], 0);
const user = run(
  "shell",
  "-c",
  `from physioapp.models import *; u=User.objects.create_user('synthetic',password='${password}',is_staff=True); DoctorProfile.objects.create(user=u,hospital=Hospital.objects.create(name='Test clinic',admin=u))`,
);
user.stdout.resume();
assert.equal((await once(user, "exit"))[0], 0);
const server = run("runserver", "127.0.0.1:8127", "--noreload", "--nostatic");
let browser;
try {
  browser = await chromium.launch({
    channel: "msedge",
    headless: true,
    args: [
      "--use-fake-device-for-media-stream",
      "--use-fake-ui-for-media-stream",
    ],
  });
  const page = await browser.newPage();
  page.setDefaultTimeout(15000);
  await page.addInitScript(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 640;
    canvas.height = 480;
    const ctx = canvas.getContext("2d");
    setInterval(() => ctx.fillRect(0, 0, 640, 480), 50);
    Object.defineProperty(navigator, "mediaDevices", {
      value: {
        getUserMedia: async () => {
          if (window.denyCamera) throw new DOMException("Denied", "NotAllowedError");
          if (window.holdCamera) await new Promise(resolve => { window.releaseCamera = resolve; });
          window.testStream = canvas.captureStream(20);
          return window.testStream;
        },
        enumerateDevices: async () => [],
      },
    });
  });
  page.on("pageerror", (e) => console.log(e.message));
  page.on("response", (r) => {
    if (r.status() >= 400) console.log(r.url(), r.status());
  });
  for (let i = 0; i < 40; i++) {
    try {
      await page.goto("http://127.0.0.1:8127");
      break;
    } catch {
      await page.waitForTimeout(250);
    }
  }
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  async function form(values, button) {
    for (const [k, v] of Object.entries(values)) {
      const el = page.locator('[name="' + k + '"]');
      if ((await el.evaluate((e) => e.tagName)) === "SELECT")
        await el.selectOption(v);
      else await el.fill(v);
    }
    await click(button);
  }
  await page
    .waitForResponse((r) => r.url().endsWith("/api/state"), { timeout: 2000 })
    .catch(() => {});
  async function checkLayout(name) {
    for (const width of [320, 390, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.evaluate(() => document.fonts.ready);
      if (
        name === "framing" ||
        name === "position" ||
        name === "cue" ||
        name === "formCue" ||
        name === "reframe" ||
        name === "lost"
      )
        await page
          .locator(".preview")
          .evaluate((el) =>
            el.scrollIntoView({ block: "start", behavior: "instant" }),
          );
      if (name === "trends")
        await page
          .locator(".sessionTrend")
          .evaluate((el) =>
            el.scrollIntoView({ block: "start", behavior: "instant" }),
          );
      if (name === "attendance")
        await page
          .locator(".attendance")
          .evaluate((el) =>
            el.scrollIntoView({ block: "start", behavior: "instant" }),
          );
      if (name === "multi")
        await page
          .locator(".extraMovement")
          .last()
          .evaluate((el) =>
            el.scrollIntoView({ block: "start", behavior: "instant" }),
          );
      if (name === "schedule")
        await page
          .getByText("Weekly schedule")
          .evaluate((el) =>
            el.scrollIntoView({ block: "center", behavior: "instant" }),
          );
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - innerWidth,
      );
      assert.equal(overflow, 0, name + " overflow at " + width);
      if ((process.env.PM_SHOTS || name === "reframe" || name === "formCue") && [390, 1440].includes(width)) {
        await page.waitForTimeout(380);
        await page.screenshot({ path: "preview-" + name + width + ".png" });
      }
    }
  }
  await checkLayout("login");
  assert.equal(await page.getByText("New to PhysioMotion?").count(), 1);
  await page.getByText("Open your clinic.",{exact:true}).waitFor();
  await page.getByText("New to PhysioMotion?").click();
  await page.waitForFunction(()=>localStorage.getItem("pm-sign-in-guide")==="seen");
  await page.reload();
  await page.getByText("Open your clinic.",{exact:true}).waitFor({state:"hidden"});
  await click("Pause illustration");
  await click("Play illustration");
  await form({ username: "synthetic", password }, "Sign in");
  await page.getByText("Clinic overview").waitFor();
  await checkLayout("dashboard");
  await click("Benchmark");
  await page.getByText("1200 / 1200", { exact: true }).waitFor();
  await click("Run model test");
  await page.getByText("Median inference").waitFor({ timeout: 30000 });
  await page.getByLabel("Test condition").selectOption("jump");
  await page.getByText("120 / 120", { exact: true }).waitFor();
  await checkLayout("benchmark");
  const [report] = await Promise.all([
    page.waitForEvent("download"),
    click("Export full report"),
  ]);
  const data = JSON.parse(
    await (
      await import("node:fs/promises")
    ).readFile(await report.path(), "utf8"),
  );
  assert.equal(data.rows.length, 1200);
  assert.equal(data.syntheticExerciseChecks.length,30);
  assert.ok(data.syntheticExerciseChecks.every(r=>r.passed===12));
  assert.ok(data.observerComparisons.every(r=>r.counts===null));
  await page.locator(".exerciseAudit summary").click();
  assert.equal(await page.locator(".exerciseAuditRow").count(),30);
  await page.locator(".exerciseAudit summary").click();
  assert.equal(data.emptyScenes.samples.length, 30);
  console.log(
    "Model results",
    data.emptyScenes.medianMs,
    data.emptyScenes.p95Ms,
    data.emptyScenes.falseFrames,
  );
  await report.saveAs("preview-benchmark.json");
  await click("Clear filters");
  await page.pdf({
    path: "preview-benchmark.pdf",
    format: "A4",
    printBackground: true,
  });
  await page.getByLabel("Test condition").selectOption("hidden");
  await page.getByLabel("Movement").selectOption("elbow");
  await page.locator(".benchMethod").first().getByText("4 / 4").waitFor();
  await click("Clear filters");
  await click("Motion Lab");
  await page.getByLabel("Browse movements").selectOption("armLift");
  assert.ok((await page.locator(".movementView video").getAttribute("src")).endsWith("armLift.mp4"));
  await page.setViewportSize({ width: 390, height: 820 });
  await click("Navigation");
  await click("Exercise library");
  await checkLayout("library");
  await page.setViewportSize({width:390,height:844});
  await page.waitForTimeout(380);
  await page.screenshot({path:"preview-library390.png"});
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({width:390, height:844});
  await page.locator(".guidePicker select").selectOption("hipSide");
  assert.ok((await page.locator(".guideFocus video").getAttribute("src")).endsWith("hipSide.mp4"));
  await page.setViewportSize({width:1440, height:900});
  const choices = page.locator(".guideIndex button");
  assert.equal(await choices.count(), 30);
  for (const row of await choices.all()) {
    await row.click();
    const clip = page.locator(".guideFocus video");
    assert.ok(await clip.evaluate(v => v.paused));
    await page.locator(".guideFocus .startGuide").click();
    await page.waitForFunction(() => document.querySelector(".guideFocus video").currentTime > 0);
    await clip.evaluate(async v => {
      if (!v.videoWidth || !v.duration) throw Error("Missing movement video");
      v.pause();
    });
  }
  await page.getByLabel("Body area").selectOption("Hip");
  assert.equal(await choices.count(), 6);
  await page.getByLabel("Movement problem").selectOption("Lifting the leg");
  await page.getByRole("combobox",{name:"Position"}).selectOption("Seated");
  assert.equal(await choices.count(),1);
  await page.getByText("Seated march",{exact:true}).first().waitFor({state:"attached"});
  await page.getByLabel("Find exercise").fill("elbow");
  await page.getByText(/No exercises match/).waitFor();
  await click("Clear filters");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await click("Motion Lab");
  await click("Register patient");
  await checkLayout("registration");
  await form(
    {
      name: "Test Example",
      dob: "1990-01-01",
      area: "Knee",
      consent: "Granted",
    },
    "Save patient",
  );
  await click("Assessments");
  await click("Add assessment");
  await form({ angle: "80" }, "Save assessment");
  await page.getByText("Clinician entered", { exact: false }).waitFor();
  await click("Plans");
  await click("Create plan");
  await page.getByLabel("Monday", { exact: true }).check();
  await page.getByLabel("Thursday", { exact: true }).check();
  const today = new Date().toLocaleDateString("en-GB", { weekday: "long" });
  await page.getByLabel(today, { exact: true }).check();
  assert.equal(await page.getByLabel("Body area").inputValue(),"Knee");
  await page.getByLabel("Movement problem").selectOption("Straightening the knee");
  await page.locator('[name="exercise"]').selectOption("knee");
  await checkLayout("schedule");
  await form(
    {
      name: "Test movement",
      goals: "Synthetic test",
      start: "2020-01-01",
      review: "2030-01-01",
      status: "Active",
      origin: "40",
      target: "120",
      trunkLimit: "10",
      formLimit: "7",
      sets: "2",
      reps: "1",
    },
    "Save plan",
  );
  await checkLayout("plans");
  await click("Start session");
  await checkLayout("setup");
  await page.getByText("Where to put your phone").waitFor();
  await page.getByText("Put the phone beside your left side.").waitFor();
  await page.setViewportSize({width:390,height:844});
  await page.locator(".placement").scrollIntoViewIfNeeded();
  await page.screenshot({path:"preview-placement390.png"});
  await page.setViewportSize({width:1440,height:900});
  await page.evaluate(() => (window.denyCamera = true));
  await click("Allow camera");
  await page.getByText(/Camera access is off/).waitFor();
  await checkLayout("denied");
  await page.evaluate(() => { window.denyCamera=false; window.holdCamera=true; });
  await click("Reconnect camera");
  await page.waitForFunction(() => !!window.releaseCamera);
  await page.evaluate(() => window.dispatchEvent(new Event("physiomotion-background")));
  await page.getByText(/Camera closed when/).waitFor();
  await page.evaluate(() => { window.holdCamera=false; window.releaseCamera(); });
  await page.waitForFunction(() => window.testStream?.getVideoTracks()[0].readyState === "ended");
  await click("Reconnect camera");
  await page
    .getByText(/ms inference/)
    .waitFor({ timeout: 20000 })
    .catch(async (e) => {
      console.log(await page.locator("body").innerText());
      throw e;
    });
  assert.ok(
    await page.getByRole("button", { name: "Start", exact: true }).isDisabled(),
  );
  await page
    .locator(".cameraSetup")
    .getByText(/left side toward the phone/)
    .waitFor();
  console.log("Model loaded on fake stream, blocked absent body");
  await page.evaluate(() => window.testStream.getVideoTracks()[0].dispatchEvent(new Event("mute")));
  await page.getByText(/Camera frames stopped/).waitFor();
  assert.ok(await page.evaluate(() => !window.testStream.active));
  await click("Cancel");
  const replay = evaluate(fixture("normal"));
  assert.equal(replay.events.length, 2);
  const record = async (day) =>
    page.evaluate(
      async (data) => {
        const db = await (await fetch("/api/state")).json();
        const plan = db.entries.find((e) => e.kind === "plan");
        const res = await fetch("/api/session", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-CSRFToken": document.cookie.split("csrftoken=")[1].split(";")[0],
          },
          body: JSON.stringify({
            ...data,
            patient: plan.patient_id,
            parent: plan.id,
          }),
        });
        return res.status;
      },
      {
        token: randomUUID(),
        events: replay.events.map(e=>({...e,formChange:0,extraChange:0,trunk:0})),
        counterVersion: 7,
        tracking: {...replay.stats, posture:{form:0,torso:0,unseen:0,extra:0,both:0,movement:0}},
        seconds: replay.seconds,
        lost: replay.lost,
        partial: replay.partial,
        started: "2026-01-0" + day + "T12:00:00Z",
        ended: "2026-01-0" + day + "T12:00:08Z",
      },
    );
  assert.equal(await record(1), 200);
  await page.reload();
  await click("Session history");
  await page.getByText(/No measured rep exceeded 10°/).waitFor();
  await click("Record review");
  await form({ outcome: "Approved", notes: "Synthetic review" }, "Save review");
  await page.getByText(/synthetic · Approved/).waitFor();
  await click("Overview");
  await click("Invite patient");
  const username = await page.getByLabel("Patient username").inputValue();
  const code = await page.getByLabel("Invitation code").inputValue();
  const patientPassword = randomUUID();
  await click("Sign out");
  await click("Activate patient account");
  await checkLayout("activation");
  await form(
    {
      username,
      code,
      password: patientPassword,
      confirmation: patientPassword,
    },
    "Activate account",
  );
  await page.getByText("My exercises").waitFor();
  await page
    .locator(".weekSummary")
    .filter({ hasText: "Scheduled today" })
    .waitFor();
  await page.locator(".attendanceRow .saved").waitFor();
  await checkLayout("portal");
  await click("Refresh plans");
  await page.getByText("Plans refreshed.").waitFor();
  assert.equal(await page.getByText("Revise plan").count(), 0);
  await click("Sign out");
  await form({ username, password: patientPassword }, "Sign in");
  await page.getByText("My exercises").waitFor();
  // Edge-only pose provider for a positive UI test, after real WASM rejected a blank stream.
  // Intercept the test server response in memory. The production files are untouched.
  async function installReplay(resume = false) {
    await page.route("http://127.0.0.1:8127/assets/*.js", async (route) => {
      const response = await route.fetch();
      const body = await response.text();
      const patched = body.replaceAll(
        /[$\w]+\.detectForVideo\([^()]+?\)/g,
        "window.nextTestPose()",
      );
      assert.notEqual(patched, body);
      await route.fulfill({ response, body: patched });
    });
    await page.reload();
    const replay = fixture("normal","knee","Left",640,480).frames;
    // The second cycle is a valid recovery attempt without torso lean.
    for (const frame of replay) frame.poses[0][11].x = frame.poses[0][23].x;
    // Retain the initial stationary frames but resume with the second movement.
    const firstMove = replay.findIndex(frame => frame.referenceAngle !== replay[0].referenceAngle);
    if (resume) replay.splice(firstMove, (replay.length - firstMove) / 2);
    else for (const frame of replay.slice(0, firstMove + (replay.length-firstMove)/2)) {
      // Shift hip and shoulder together so the thigh changes without trunk lean.
      const shift = .065 * (frame.referenceAngle - 30) / 105;
      for (const index of [11,23]) frame.poses[0][index].y -= shift;
    }
    // Extend the first hold so the review cue is visible even at high frame rates.
    if (!resume) {
      const target = replay.findIndex(frame => frame.referenceAngle === 135);
      replay.splice(target, 0, ...Array(24).fill(replay[target]));
    }
    await page.evaluate((frames) => {
      let i = 0;
      window.nextTestPose = () => {
        const poses = window.hideTestPose ? [] : frames[i].poses;
        if (window.wrongAngle && poses.length) {
          const copy = structuredClone(poses);
          copy[0][27].x=.5;
          copy[0][27].y=.66;
          return {landmarks:copy};
        }
        if (window.hideShoulder && poses.length) {
          const copy = structuredClone(poses);
          copy[0][11].visibility = .2;
          return { landmarks:copy };
        }
        if (window.edgeTest && poses.length) {
          const copy = structuredClone(poses);
          copy[0][27].x = window.edgeTest === "outside" ? -.02 : .02;
          return { landmarks: copy };
        }
        if (window.runTestFrames) i = Math.min(i + 1, frames.length - 1);
        window.atEnd = i === frames.length - 1;
        return { landmarks: poses };
      };
    }, replay);
  }
  await installReplay();
  await page.evaluate(() => {
    window.spoken = [];
    Object.defineProperty(window, "speechSynthesis", {value: {
      getVoices: () => [{ lang: "en-US", localService: true }],
      speak: u => window.spoken.push(u.text),
      cancel: () => window.spoken.push("cancel"),
    }});
    window.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
  });
  await click("Set up camera");
  await page.getByLabel("Rest between sets").selectOption("15");
  await click("Turn on voice");
  assert.match(await page.evaluate(() => window.spoken[0]), /Seated knee extension/);
  await click("Mute coach");
  assert.equal(await page.evaluate(() => window.spoken.at(-1)), "cancel");
  await click("Turn on voice");
  await click("Allow camera");
  await page.evaluate(() => (window.edgeTest = true));
  await page.locator(".cameraSetup").getByText("Near edge").first().waitFor();
  await checkLayout("framing");
  await page.evaluate(() => (window.edgeTest = false));
  await page.locator(".cameraSetup").getByText("Tracking stable").waitFor();
  assert.equal(
    await page.getByRole("button", { name: "Start", exact: true }).isDisabled(),
    true,
  );
  await page.locator(".jointReadings").getByText("Visible").nth(2).waitFor();
  await page.locator(".baselineRead").getByText(/Personal start/).waitFor();
  await page.evaluate(()=>window.wrongAngle=true);
  await page.getByText(/Check the assigned start angle/).waitFor();
  await page.locator(".cameraSetup").getByText("Assigned start · 40°").waitFor();
  await page.getByRole("checkbox").check();
  assert.ok(await page.getByRole("button",{name:"Start",exact:true}).isDisabled());
  await page.getByRole("checkbox").uncheck();
  await page.evaluate(()=>window.wrongAngle=false);
  await page.locator(".cameraSetup").getByText("Tracking stable").waitFor();
  await page.evaluate(()=>window.hideShoulder=true);
  await page.locator(".postureReadings").getByText("Adjust view").waitFor();
  await page.getByRole("checkbox").check();
  assert.ok(await page.getByRole("button",{name:"Start", exact:true}).isDisabled());
  await page.getByRole("checkbox").uncheck();
  await page.evaluate(()=>window.hideShoulder=false);
  await page.locator(".postureReadings").getByText("In view").nth(1).waitFor();
  await checkLayout("position");
  await page.setViewportSize({width:390,height:844});
  await page.locator(".cameraSetup").evaluate(el=>el.scrollIntoView({block:"center",behavior:"instant"}));
  await page.screenshot({path:"preview-calibration390.png"});
  await page.setViewportSize({width:1440,height:900});
  await page.getByRole("checkbox").check();
  await click("Start");
  await page.locator(".liveCue").getByText("Ready", { exact: true }).waitFor();
  await checkLayout("cue");
  await page.evaluate(() => screen.orientation.dispatchEvent(new Event("change")));
  await page.locator(".cameraSetup").getByText("Tracking stable").waitFor();
  assert.equal(await page.getByRole("checkbox").isChecked(), false);
  await page.getByRole("checkbox").check();
  await click("Resume");
  await page.locator(".liveCue").getByText("Ready", {exact:true}).waitFor();
  await page.evaluate(() => window.testStream.getVideoTracks()[0].dispatchEvent(new Event("ended")));
  await page.getByText(/Camera disconnected/).waitFor();
  await page.getByText("Pause saved.").waitFor();
  assert.ok(await page.evaluate(() => !window.testStream.active));
  await click("Reconnect camera");
  await page.locator(".cameraSetup").getByText("Tracking stable").waitFor();
  assert.ok(await page.getByRole("button",{name:"Resume",exact:true}).isDisabled());
  await page.getByRole("checkbox").check();
  await click("Resume");
  await page.locator(".liveCue").getByText("Ready", {exact:true}).waitFor();
  await page.evaluate(() => window.dispatchEvent(new Event("physiomotion-background")));
  await page.getByText(/Camera closed when/).waitFor();
  assert.ok(await page.evaluate(() => !window.testStream.active));
  await click("Reconnect camera");
  await page.locator(".cameraSetup").getByText("Tracking stable").waitFor();
  await page.getByRole("checkbox").check();
  await click("Resume");
  await page.locator(".liveCue").getByText("Ready", {exact:true}).waitFor();
  await page.evaluate(() => (window.hideTestPose = true));
  await page.locator(".liveCue").getByText("Tracking unavailable").waitFor();
  await page.locator(".liveCue").getByText(/left side toward the phone/).waitFor();
  await checkLayout("lost");
  await page.evaluate(() => { window.hideTestPose = false; window.edgeTest = "outside"; });
  await page.locator(".liveCue").getByText(/ankle is at the left edge/).waitFor();
  await checkLayout("reframe");
  await page.evaluate(() => { window.edgeTest = false; window.hideTestPose = true; });
  await page.locator(".liveCue").getByText(/left side toward the phone/).waitFor();
  await page.evaluate(() => (window.hideTestPose = false));
  await page.locator(".liveCue").getByText("Ready", { exact: true }).waitFor();
  await click("Pause");
  assert.equal(await page.locator(".liveCue").count(), 0);
  await click("Resume");
  await page.evaluate(() => (window.runTestFrames = true));
  await page.locator(".liveCue").getByText("Thigh movement").waitFor();
  await page.evaluate(() => (window.runTestFrames = false));
  await page.locator(".liveCue").getByText(/Rep not counted.*thigh/).waitFor();
  await page.locator(".liveCue").getByText("0/2 reps").waitFor();
  await checkLayout("formCue");
  assert.ok(await page.evaluate(() => window.spoken.some(s => /Rep not counted.*thigh/.test(s))));
  assert.ok(await page.evaluate(() => !window.spoken.some(s => /^1[.]/.test(s))));
  await page.evaluate(() => (window.runTestFrames = true));
  await page.getByText(/Progress saved: 1 completed/).waitFor({timeout: 25000});
  await page.getByRole("timer").waitFor();
  await page.evaluate(() => window.runTestFrames = false);
  assert.ok(await page.evaluate(() => window.spoken.includes("1. Rest for 15 seconds.")));
  await page.setViewportSize({width:390,height:844});
  await page.locator(".liveCue").evaluate(el => el.scrollIntoView({block:"center",behavior:"instant"}));
  await page.screenshot({path:"preview-rest390.png"});
  const frozen = await page.getByText(/Set 2 of 2 .* s$/).innerText();
  await page.waitForFunction(() => parseInt(document.querySelector('[role="timer"]').innerText) <= 12);
  assert.equal(await page.getByText(/Set 2 of 2 .* s$/).innerText(), frozen);
  await page.setViewportSize({width:1440,height:900});
  await click("Pause");
  await page.getByText(/Rest paused/).waitFor();
  assert.equal(await page.evaluate(() => window.spoken.at(-1)), "cancel");
  await page.locator(".cameraSetup").getByText("Tracking stable").waitFor();
  await click("Resume");
  await page.getByRole("timer").waitFor();
  await page.locator(".liveCue").getByText("Ready", {exact:true}).waitFor({timeout:20000});
  assert.ok(await page.evaluate(() => window.spoken.includes("3") && window.spoken.includes("1")));
  await page.waitForFunction(() => window.spoken.includes("Rest over. Set 2"));
  await installReplay(true);
  await click("Set up camera");
  await page.getByText(/Recovered progress/).waitFor();
  await page.getByText("1 / 2 reps", {exact: true}).waitFor();
  assert.equal(await page.locator(".liveCue").count(), 0);
  await click("Allow camera");
  await page.locator(".cameraSetup").getByText("Tracking stable").waitFor();
  assert.ok(await page.getByRole("button", {name:"Resume", exact:true}).isDisabled());
  await page.getByRole("checkbox").check();
  await click("Resume");
  await page.locator(".liveCue").getByText("Ready", {exact: true}).waitFor();
  await page.evaluate(() => (window.runTestFrames = true));
  await page
    .getByText("2 / 2 reps", { exact: true })
    .waitFor({ timeout: 25000 });
  await page.locator(".liveCue").getByText("Target count reached").waitFor();
  await click("Stop session");
  await page.getByText("Session summary").waitFor();
  assert.equal(await page.getByText(/Above 10°/).count(), 0);
  await page.getByText(/Measurements kept/).waitFor();
  await page.reload();
  await click("Set up camera");
  await page.getByText(/Recovered measurements/).waitFor();
  await page.getByText(/Excluded attempts.*Thigh movement 1/).waitFor();
  await page.getByText("2 / 2 reps", {exact: true}).waitFor();
  await page.getByLabel("Session comment").fill("Portal replay");
  await page.context().clearCookies({name: "sessionid"});
  await click("Save results");
  await page.getByLabel("Password for " + username).fill(patientPassword);
  await click("Sign back in");
  await page.getByLabel("Session comment").waitFor();
  assert.equal(await page.getByLabel("Session comment").inputValue(), "Portal replay");
  await page.route("**/api/session", async route => {
    const response = await route.fetch();
    assert.equal(response.status(), 200);
    await route.abort();
  }, { times: 1 });
  await click("Save results");
  await page.getByText(/No confirmation received/).waitFor();
  await click("Save results");
  await page.getByRole("status").waitFor();
  await page
    .locator(".patientLog")
    .getByText(/2 \/ 2 reps/)
    .first()
    .waitFor();
  await click("Sign out");
  await form({ username: "synthetic", password }, "Sign in");
  await click("Session history");
  await page
    .getByText(/Patient portal/)
    .first()
    .waitFor();
  const portalEntry = page
    .locator("section")
    .filter({ hasText: "Portal replay" });
  await portalEntry.getByText("Tracking record").waitFor();
  const savedAlgorithm = await page.evaluate(async () => {
    const state = await (await fetch("/api/state")).json();
    return state.entries.find(e=>e.data.comment==="Portal replay")?.data.algorithm;
  });
  assert.equal(savedAlgorithm,"2D v7");
  await portalEntry.getByText(/Excluded attempts.*Thigh movement 1/).waitFor();
  await portalEntry.getByText("Form by repetition").click();
  await portalEntry.getByText(/Rep 1 · 0.0°.*Torso lean 0.0°/).waitFor();
  await portalEntry.getByText(/No measured rep exceeded 10°/).waitFor();
  await page.unroute("http://127.0.0.1:8127/assets/*.js");
  console.log("Synthetic landmark replay passed live controls and save");
  await page.reload();
  await page.getByText("Rep timeline").waitFor();
  await checkLayout("populated");
  await page.getByText("40° → 120°").waitFor();
  await page.getByRole("searchbox").fill("No match");
  assert.equal(
    await page.getByRole("button", { name: "Start session" }).count(),
    0,
  );
  await click("Clear search");
  await page.setViewportSize({ width: 390, height: 844 });
  const start = await page
    .getByRole("button", { name: "Start session" })
    .boundingBox();
  assert.ok(start.y + start.height < 844);
  await page.setViewportSize({ width: 1440, height: 900 });
  await click("Start session");
  await click("Cancel");
  await click("Motion Lab");
  await page
    .getByRole("button", { name: /Rep 2 / })
    .first()
    .click();
  await page.locator(".timing p").getByText("Rep 2", { exact: true }).waitFor();
  await click("Patient profile");
  await click("Plans");
  await click("Revise plan");
  await click("Add exercise");
  const second = page.getByRole("group", { name: "Exercise 2", exact: true });
  await second.getByLabel("Body area").selectOption("Elbow");
  await second.locator('[name$=".exercise"]').selectOption("elbow");
  await second.locator("select").last().selectOption("Right");
  for (const [field, value] of Object.entries({
    origin: "150",
    target: "60",
    reps: "5",
    sets: "2",
  }))
    await second.locator('[name$=".' + field + '"]').fill(value);
  await checkLayout("multi");
  await form({ target: "130" }, "Save plan");
  await page.getByText("Exercise 2 of 2").waitFor();
  await click("Revise plan");
  assert.equal(await second.locator('[name$=".target"]').inputValue(), "60");
  await click("Cancel");
  await page
    .getByText(/Active · v2/)
    .first()
    .waitFor();
  await click("Motion Lab");
  await page.getByText("No sessions saved for this selection.").waitFor();
  assert.equal(await page.locator(".elapsed").count(), 0);

  await click("Patients");
  await page.getByText("Test Example", { exact: true }).click();
  await click("Progress");
  await page
    .getByText(/mean excursion/)
    .first()
    .waitFor();
  await page.getByText(/Compared with 1 earlier approved session/).waitFor();
  await page.getByText("Time per repetition").first().waitFor();
  await page
    .getByRole("button", { name: /Rep 2 / })
    .first()
    .click();
  await page.locator(".timing p").getByText("Rep 2", { exact: true }).waitFor();
  assert.equal(await page.locator(".attendanceRow .due").count(), 2);
  await checkLayout("progress");
  const bars = page.locator(".trendRow");
  assert.equal(await bars.count(), 2);
  await page.getByLabel("Trend measure").selectOption("duration");
  assert.equal(await page.locator(".charted th").textContent(), "Time per rep");
  await bars.last().click();
  assert.equal(await bars.last().getAttribute("aria-pressed"), "true");
  await page.getByText(/A baseline needs/).waitFor();
  await bars.first().click();
  await page.getByText(/Compared with 1 earlier approved session/).waitFor();
  await checkLayout("trends");
  await click("Reports");
  const [pdf] = await Promise.all([
    page.waitForEvent("download"),
    page.getByText("Download PDF").click(),
  ]);
  assert.equal(await pdf.failure(), null);
  await click("Sign out");
  await form({ username, password: patientPassword }, "Sign in");
  await page.getByLabel("Assigned exercise").selectOption({ index: 1 });
  await page.getByText(/Exercise 2 of 2/).waitFor();
  await page.getByText("2 × 5").waitFor();
  await page.locator(".attendance").scrollIntoViewIfNeeded();
  await checkLayout("attendance");
  await page.evaluate(() => window.scrollTo(0, 0));
  await checkLayout("second");
  await page.locator(".viewDue").first().click();
  await page.locator("#selectedExercise:focus").waitFor();
  await page.getByText(/Exercise 1 of 2/).waitFor();
  await click("Sign out");
  await form({ username: "synthetic", password }, "Sign in");
  await click("Patient profile");
  await click("Overview");
  page.once("dialog", (dialog) => dialog.accept());
  await click("Revoke access");
  await page.getByText("Patient sign-in · Off").waitFor();
  console.log(
    "Patient invitation, activation, sign-in, session, therapist review and revocation passed",
  );
  await installReplay();
  await page.getByText("Clinic overview").waitFor();
  await click("Benchmark");
  await click("Webcam trial");
  await checkLayout("trial");
  await form({ origin: "40", target: "120" }, "Set up trial");
  await click("Allow camera");
  await page.getByRole("checkbox").check();
  await click("Start");
  await page.getByText("Trial running").waitFor();
  await page.waitForTimeout(500);
  await page.evaluate(() => (window.runTestFrames = true));
  await page.waitForFunction(() => window.atEnd);
  await page.waitForTimeout(400);
  assert.equal(await page.getByText(/2 \/ .*reps/).count(), 0);
  await click("Stop trial");
  await page.getByLabel("Observer count").fill("3");
  await page.getByLabel(/Independent start angle/).fill("32");
  await click("Reveal comparison");
  await page.getByText(/Absolute difference 2.0°/).waitFor();
  await page.getByText("0 of 1 counts match", { exact: false }).waitFor();
  // The first cycle rotates the thigh by atan(31.2/86.4) = 19.86 degrees.
  // This exceeds the 15 degree fallback. Only the steady second cycle counts.
  assert.equal(await page.locator(".trialNumbers b").nth(1).innerText(), "1");
  await page.getByText(/Excluded attempts.*Form 1/).waitFor();
  await checkLayout("trialResult");
  const [trialDownload] = await Promise.all([
    page.waitForEvent("download"),
    click("Download trial results"),
  ]);
  assert.equal(await trialDownload.failure(), null);
  console.log("Blind observer comparison passed with synthetic replay");
  await page.locator("select[name=movement]").selectOption("armLift");
  await form({origin:"20",target:"90"},"Set up trial");
  await page.evaluate(()=>{
    const lm=Array(33).fill(null);
    for (const [i,x,y] of [[11,.5,.2],[13,.5,.38],[15,.5,.56],[23,.5,.58],[25,.5,.82]]) {
      lm[i]={x,y,visibility:.98};
    }
    // Offset shoulder and elbow chain slightly to separate the arm from the hip.
    lm[13].x=.52;
    lm[15].x=.54;
    window.nextTestPose=()=>({landmarks:[lm]});
  });
  await click("Allow camera");
  await page.getByText("Choose which way you face in the preview.").waitFor();
  await page.getByRole("checkbox").check();
  assert.ok(await page.getByRole("button",{name:"Start",exact:true}).isDisabled());
  await page.getByLabel("Facing direction in preview").selectOption("1");
  await page.locator(".cameraSetup").getByText("Tracking stable").waitFor();
  assert.equal(await page.getByRole("checkbox").isChecked(),false);
  await page.getByRole("checkbox").check();
  await checkLayout("direction");
  await click("Start");
  await page.getByText("Trial running").waitFor();
  assert.equal(await page.locator(".coachControls").count(),0);
  console.log("Synthetic workflow passed");
} finally {
  await browser?.close();
  server.kill();
}

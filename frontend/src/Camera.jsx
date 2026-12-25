import { Feedback } from "./Recovery";
import { cameraMessage } from "./cameraAccess";
import { PhonePlacement } from "./GettingStarted";
import CameraSetup from "./CameraSetup.jsx";
import { setupView, margin } from "./setupCheck";
import { CameraGuide } from "./cameraGuide";
import { Calibration, viewHint } from "./calibration";
import { Coach, SetRest, voiceOutput } from "./coach";
import { canCompleteSession } from "./sessionCompletion";
import { liveCue } from "./liveCue";
import "./liveCue.css";
import { Study } from "./Movement";
import { useState, useEffect, useRef } from "react";
import { templates, points, Motion } from "./motion";
import { SkeletonFilter, TrackingGate, sampleTracked, trackingStats, recordFrame, reasons } from "./tracking";
import { StartProfile, direction, needsFacing, startIssue } from "./startProfile";
import { MovementMonitor, readChecks, dualStats, secondChecks, secondLimit, secondUnit, movementLabel } from "./movementMonitor";
import { checks, formAngle, formPoints, FormMonitor, reviewLimit } from "./formCheck";
import { Quality, FormReview, PostureSummary } from "./Quality";
import { FilesetResolver, PoseLandmarker } from "@mediapipe/tasks-vision";

export default function Camera({
  entry,
  close,
  save,
  patientMode = false,
  connected = false,
  nextExercise,
  trial = false,
  reconnect, account, request, patient,
}) {
  const [saving, busy] = useState(false);
  const [locked, lock] = useState(false);
  const [problem, report] = useState("");
  const pending = useRef(false);
  const [checking, check] = useState(!trial);
  const [checkpoint, mark] = useState("");
  function draft(op, payload = {}) {
    return request("draft", { ...payload, op, account, patient, parent: entry.id });
  }
  const writes = useRef(Promise.resolve());
  function checkpointProgress() {
    if (trial || !elapsed()) return;
    const snapshot = JSON.parse(JSON.stringify({
      ...measurement(), seconds: elapsed(), ended: new Date().toISOString(),
    }));
    writes.current = writes.current.then(() => draft("progress", snapshot))
      .then(() => {
        const count = snapshot.events.length;
        mark(count ? "Progress saved: " + count + " completed " + (count === 1 ? "rep." : "reps.") : "Pause saved.");
      })
      .catch(() => mark("Progress could not be saved. Keep this screen open."));
  }
  function measurement() {
    const m = engine.current;
    return {
      counterVersion: state.counterVersion,
      calibration: state.initialBaseline,
      token: state.token, started: state.started, ended: state.ended,
      parent: entry.id, events: m.events, seconds: state.elapsed,
      lost: m.lost, partial: m.partial, tracking: state.tracking,
    };
  }
  async function discard() {
    if (!engine.current) return close();
    if (!window.confirm("Discard this unsaved session?")) return;
    busy(true);
    try {
      await draft("discard", {token: state.token});
      close();
    } catch (err) {
      if (err.status === 401) lock(true);
      report("Could not confirm discard. Try again.");
    } finally {
      busy(false);
    }
  }
  async function submit(e) {
    e.preventDefault();
    if (pending.current) return;
    pending.current = true;
    busy(true);
    report("");
    try {
      if (locked) {
        await reconnect(e.currentTarget.elements.password.value);
        lock(false);
        return;
      }
      await save({ ...measurement(), ...ratings, comment }, voice === "on");
    } catch (err) {
      if (err.status === 401) lock(true);
      report(err instanceof TypeError || err.name === "TimeoutError"
        ? "No confirmation received. Keep this page open and retry."
        : err.message);
    } finally {
      pending.current = false;
      busy(false);
    }
  }
  const plan = entry.data,
    template = templates[plan.exercise];
  const video = useRef(),
    canvas = useRef(),
    engine = useRef(null),
    monitor = useRef(null),
    shutdown = useRef(() => {});
  monitor.current ??= new MovementMonitor(plan);
  const [device, select] = useState(null),
    [devices, list] = useState([]),
    [info, display] = useState({}),
    [error, warn] = useState(""),
    [confirmed, confirm] = useState(false);
  const [ratings, rate] = useState({});
  const [mode, set] = useState("Setup"),
    [comment, note] = useState("");
  const state = useRef({
    elapsed: 0,
    running: false,
    token: crypto.randomUUID(),
    counterVersion: 7,
    facing: 0,
    tracking: {...trackingStats(), posture:dualStats()},
    latencies: [],
    bad: false,
  }).current;
  const [voice, setVoice] = useState("off");
  const [seconds, chooseRest] = useState(0);
  state.rest ??= new SetRest();
  function mute(status = "off") {
    state.output?.stop();
    state.output = null;
    state.coach = null;
    setVoice(status);
  }
  function toggleVoice() {
    if (state.output) return mute();
    const output = voiceOutput(window, () => {
      if (state.output === output) mute("unavailable");
    });
    state.output = output;
    state.coach = new Coach(output.say);
    setVoice("on");
    if (state.running && state.rest.left) output.say(state.rest.left + " seconds left.");
    else if (state.running) state.coach.speak("Voice on.", performance.now(), 750);
    else output.say(template.name + ". " + plan.side + " side. " + template.cue);
  }
  useEffect(() => {
    if (trial) return;
    window.speechSynthesis?.getVoices();
    const stopVoice = () => state.output?.stop();
    const failed = () => { if (state.output) mute("unavailable"); };
    window.addEventListener("pm-voice-error", failed);
    document.addEventListener("visibilitychange", stopVoice);
    return () => {
      window.removeEventListener("pm-voice-error", failed);
      document.removeEventListener("visibilitychange", stopVoice);
      stopVoice();
    };
  }, []);
  const elapsed = () =>
    state.elapsed +
    (state.running && !state.rest.left ? (performance.now() - state.start) / 1000 : 0);
  function pause(stopping = false) {
    state.elapsed = elapsed();
    state.rest.pause(performance.now());
    state.output?.stop();
    state.coach?.reset();
    state.running = false;
    if (state.counterVersion===7 && needsFacing(plan.exercise)) { state.facing=0; confirm(false); }
    display({});
    engine.current?.reset();
    monitor.current.reset();
    if (!stopping) checkpointProgress();
    set("Paused");
  }
  function stop() {
    pause(true);
    state.finalized = true;
    mark("");
    state.ended = new Date().toISOString();
    shutdown.current();
    if (trial) {
      save({
        plan,
        calibration: state.initialBaseline,
        counterVersion: state.counterVersion,
        detected: engine.current.events.length,
        partial: engine.current.partial,
        seconds: state.elapsed,
        tracking: state.tracking,
        latencies: state.latencies,
      });
      return;
    }
    set("Summary");
    busy(true);
    writes.current.then(() => draft("keep", measurement()))
      .then(() => mark("Measurements kept for 24 hours. Save results to include your comment."))
      .catch(err => {
        if (err.status === 401) lock(true);
        report("Recovery copy unavailable. Keep this screen open until saved.");
      })
      .finally(() => busy(false));
  }
  function completeTarget() {
    if (state.completed || !canCompleteSession(engine.current, plan, trial, state.finalized)) return;
    state.completed = true;
    stop();
    mark("Assigned repetitions complete. Review how you felt, then save the results.");
    state.output?.say("Exercise complete. Review how you felt, then save the results.");
  }
  useEffect(() => {
    if (trial) return;
    let active = true;
    draft("read").then(({draft: d}) => {
      if (!active || !d) return;
      Object.assign(state, {counterVersion:d.counterVersion, initialBaseline:d.calibration, token: d.token, started: d.started, ended: d.ended,
        elapsed: d.seconds, tracking: d.tracking});
      if (!(d.counterVersion >= 6)) monitor.current = new FormMonitor(plan);
      engine.current = Object.assign(new Motion(plan, d.counterVersion ?? 2), {
        events: d.events, lost: d.lost, partial: d.partial,
      });
      if (d.paused) {
        mark("Recovered progress. Check the camera before resuming, or stop to review your results.");
        set("Paused");
        return;
      }
      mark("Recovered measurements from " + new Date(d.ended).toLocaleString() + ". Review before saving.");
      set("Summary");
    }).catch(() => {
      if (active) report("Could not check for unsaved results. Reopen this exercise to retry.");
    }).finally(() => { if (active) check(false); });
    return () => { active = false; };
  }, []);
  useEffect(() => {
    if (device === null) return;
    let gate = new TrackingGate(plan);
    let skeleton = new SkeletonFilter();
    const setup = new Calibration();
    const profile = new StartProfile();
    const guide = new CameraGuide();
    let lastPanel = -Infinity, panelKey;
    const preview = video.current;
    const overlay = canvas.current;
    let startup, muted, track, videoCallback;
    let disposed = false,
      stream,
      model,
      frame,
      last = -1;
    function end() {
      state.facing=0;
      disposed = true;
      cancelAnimationFrame(frame);
      if (videoCallback != null) preview?.cancelVideoFrameCallback?.(videoCallback);
      clearTimeout(startup);
      clearTimeout(muted);
      if (track) track.onended = track.onmute = track.onunmute = null;
      stream?.getTracks().forEach(t => t.stop());
      if (preview && preview.srcObject === stream) {
        preview.srcObject = null;
        overlay?.getContext("2d")?.clearRect(0,0,overlay.width,overlay.height);
      }
      model?.close();
      model = null;
    }
    shutdown.current = end;
    function fail(e) {
      if (disposed) return;
      if (canCompleteSession(engine.current, plan, trial, state.finalized)) {
        completeTarget();
        return;
      }
      if (state.running) pause();
      confirm(false);
      end();
      warn(cameraMessage(e, Boolean(window.PhoneReports)));
      display({});
      select(null);
    }
    async function open() {
      warn("");
      display({});
      if (document.hidden) return fail({name:"Background"});
      if (!navigator.mediaDevices?.getUserMedia) return fail({name:"Unsupported"});
      startup = setTimeout(() => fail({name:"Opening"}), 30000);
      stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 640 },
          height: { ideal: 480 },
          frameRate: { ideal: 30 },
          ...(device ? { deviceId: { exact: device } } : { facingMode: { ideal: "user" } }),
        },
        audio: false,
      });
      if (disposed) return end();
      clearTimeout(startup);
      startup = setTimeout(() => fail({name:"Loading"}), 30000);
      if (document.hidden) return fail({name:"Background"});
      track = stream.getVideoTracks()[0];
      if (!track || track.readyState === "ended") return fail({name:"Disconnected"});
      track.onended = () => fail({name:"Disconnected"});
      track.onmute = () => {
        if (disposed) return;
        if (state.running) pause();
        setup.reset();
        confirm(false);
        overlay?.getContext("2d")?.clearRect(0,0,overlay.width,overlay.height);
        display({quality:"Camera interrupted. Waiting for a fresh view."});
        clearTimeout(muted);
        muted = setTimeout(() => fail({name:"Stalled"}), 1500);
      };
      track.onunmute = () => clearTimeout(muted);
      if (track.muted) track.onmute();
      const v = video.current,
        c = canvas.current,
        ctx = c.getContext("2d");
      v.srcObject = stream;
      await v.play();
      if (disposed) return;
      // Optional device labels must never prevent opening a working stream.
      navigator.mediaDevices.enumerateDevices?.().then(devices => {
        if (!disposed) list(devices.filter(d => d.kind === "videoinput" && d.deviceId));
      }).catch(() => {});
      const files = await FilesetResolver.forVisionTasks("/wasm");
      if (disposed) return;
      model = await PoseLandmarker.createFromOptions(files, {
        baseOptions: { modelAssetPath: "/pose.task" },
        runningMode: "VIDEO",
        numPoses: 2,
      });
      if (disposed) return end();
      clearTimeout(startup);
      let decoded = 0, processed = 0;
      const onVideoFrame = () => {
        if (disposed) return;
        decoded++;
        videoCallback = v.requestVideoFrameCallback(onVideoFrame);
      };
      if (v.requestVideoFrameCallback) videoCallback = v.requestVideoFrameCallback(onVideoFrame);
      let lastFrame = performance.now(),
        stalled = false;
      function draw() {
        if (disposed) return;
        if (document.hidden) return fail({name:"Background"});
        if (track.muted) {
          lastFrame = performance.now();
          frame = requestAnimationFrame(draw);
          return;
        }
        try {
          const now = performance.now();
          if (now - lastFrame > 1800)
            return fail({name:"Stalled"});
          if (now - lastFrame > 350 && !stalled) {
            stalled = true;
            confirm(false);
            setup.reset();
            canvas.current
              ?.getContext("2d")
              ?.clearRect(0, 0, canvas.current.width, canvas.current.height);
            display({
              ready: false,
              angle: null,
              reason: "gap",
              setup: setupView(plan, null, "gap", 0),
              quality: reasons.gap,
            });
          }
          // A media clock may advance between decoded frames. Process each
          // picture once and keep the existing stall watchdog on the UI clock.
          const fresh = v.requestVideoFrameCallback ? decoded !== processed : v.currentTime !== last;
          if (v.readyState >= 2 && fresh) {
            processed = decoded;
            stalled = false;
            last = v.currentTime;
            if (state.running && state.rest.left) {
              const previous = state.rest.left;
              const left = state.rest.tick(now);
              if (left) {
                if (previous !== left) {
                  display({});
                  if ([10, 3, 2, 1].includes(left))
                    state.output?.say(left === 10 ? "Ten seconds left." : String(left));
                }
                lastFrame = now;
                frame = requestAnimationFrame(draw);
                return;
              }
              state.start = now;
              gate = new TrackingGate(plan);
              skeleton = new SkeletonFilter();
              guide.reset();
              state.coach?.reset();
              state.coach?.speak("Rest over. Set " + (1 + engine.current.events.length / plan.reps), now, 1500);
            }
            const result = model.detectForVideo(v, now);
            const latency = performance.now() - now;
            const lm =
              result.landmarks.length === 1 ? result.landmarks[0] : null;
            const w = v.videoWidth, h = v.videoHeight;
            if (c.width !== w) c.width = w;
            if (c.height !== h) c.height = h;
            ctx.clearRect(0, 0, w, h);
            const ps = points(lm, plan),
              frameData = gate.read(result.landmarks, w, h, now / 1000, state.running && state.counterVersion >= 3 ? engine.current : null),
              raw = frameData.value;
            const drawn = skeleton.read(lm, w, h, now / 1000, frameData.reason);
            if (drawn) {
              const joints = points(drawn, plan);
              function line(a, b, color, width) {
                if (![a,b].every(p => p?.visibility >= .65 && p.x>=0 && p.x<=1 && p.y>=0 && p.y<=1)) return;
                ctx.strokeStyle = color;
                ctx.lineWidth = width;
                ctx.beginPath();
                ctx.moveTo(a.x * w, a.y * h);
                ctx.lineTo(b.x * w, b.y * h);
                ctx.stroke();
              }
              PoseLandmarker.POSE_CONNECTIONS.forEach(({ start, end }) =>
                line(drawn[start], drawn[end], raw===null ? "#ffffff88" : "white", 2),
              );
              const color = raw===null ? "#ffc275" : "#40ffcf";
              line(joints[0], joints[1], color, 6);
              line(joints[1], joints[2], color, 6);
              for (const p of joints) {
                if (!(p?.visibility>=.65 && p.x>=0 && p.x<=1 && p.y>=0 && p.y<=1)) continue;
                ctx.fillStyle = color;
                ctx.beginPath();
                ctx.arc(p.x * w, p.y * h, 7, 0, 7);
                ctx.fill();
              }
            }
            let check, guidance;
            if (!state.running) {
              guide.reset();
              check = setup.read(plan, lm ? ps : null, frameData, w, h, now);
              if(check.baseline) check.viewAdvice=viewHint(plan,lm,w,h);
            }
            const m = engine.current;
            const before = m?.events.length;
            const time = elapsed();
            if (state.running) {
              sampleTracked(m, frameData, time);
              if (!trial) guidance = guide.read(m, frameData, lm ? ps : null, w, h, state.scale, now);
            }
            if (check || guidance?.border) {
              ctx.save();
              for (const [i, joint] of (check?.joints ?? []).entries()) {
                if (joint.state !== "Near edge") continue;
                ctx.strokeStyle = "#ffc275";
                ctx.lineWidth = 5;
                ctx.beginPath();
                ctx.arc(ps[i].x * w, ps[i].y * h, 13, 0, Math.PI * 2);
                ctx.stroke();
              }
              ctx.setLineDash([10, 8]);
              ctx.lineWidth = 3;
              ctx.shadowColor = "#102d37";
              ctx.shadowBlur = 3;
              ctx.strokeStyle = guidance?.border || check?.joints.some(
                (j) => j.state === "Near edge",
              )
                ? "#ffc275"
                : "#ffffff";
              ctx.strokeRect(
                w * margin,
                h * margin,
                w * (1 - 2 * margin),
                h * (1 - 2 * margin),
              );
              ctx.restore();
            }
            const observeForm = raw != null || (state.counterVersion >= 5 && frameData.deferred);
            const dual = state.counterVersion >= 6;
            const readings = dual && observeForm ? readChecks(plan,lm,w,h) : {};
            if (state.counterVersion===7) {
              readings.direction = raw==null ? null : direction(plan,lm,w,h,state.facing);
              readings.startIssue = raw==null ? null : startIssue(plan,lm,w,h);
              if (!state.running) {
                const issue=readings.startIssue ||
                  (needsFacing(plan.exercise) && !state.facing ? "Choose which way you face in the preview." : null);
                const result=profile.read(plan,readings,readings.direction,issue,now);
                check.profile=result.profile;
                check.startIssue=result.issue;
                if (check.outsideStart || (raw!=null && template.sign*(raw-plan.origin)>1e-9)) {
                  check.profile=null;
                  check.startIssue="Check the assigned start angle and camera view with your therapist.";
                }
              } else profile.reset();
            }
            const secondary = dual ? readings.first : observeForm ? formAngle(plan, lm, w, h) : null;
            const observable = secondary != null && (!dual || readings.extra != null) && (!plan.trunkLimit || frameData.tilt != null);
            let form = null;
            if (state.running) {
              setup.reset();
              state.bad = recordFrame(
                state.tracking,
                frameData.reason,
                state.bad,
              );
              if (trial) state.latencies.push(latency);
              form = dual ? monitor.current.sample(m,readings,time,state.tracking.posture)
                : monitor.current.sample(m, secondary, time, m.events.length > before, state.tracking.posture);
              const highlight = [];
              if (secondary != null && (form?.flagged || ["form","both"].includes(form?.rejected)))
                highlight.push(checks[plan.exercise]);
              if (readings.extra != null && ["extra","both"].includes(form?.rejected))
                highlight.push(secondChecks[plan.exercise]);
              if (!trial) for (const rule of highlight) {
                const segment = formPoints(plan, drawn, rule);
                ctx.save();
                ctx.strokeStyle = "#ffc275";
                ctx.lineWidth = 9;
                ctx.lineCap = "round";
                ctx.beginPath();
                if (segment.length === 1) ctx.arc(segment[0].x*w,segment[0].y*h,12,0,Math.PI*2);
                for (const [i,p] of segment.entries()) {
                  if (!i) ctx.moveTo(p.x*w, p.y*h);
                  else ctx.lineTo(p.x*w, p.y*h);
                }
                ctx.stroke();
                ctx.restore();
              }

              if (raw !== null && m.value != null) {
                state.min = Math.min(state.min ?? 180, m.value);
                state.max = Math.max(state.max ?? 0, m.value);
              }
              if (!trial) {
                if (m.events.length > before) {
                  if (state.rest.begin(plan, m.events.length, now)) {
                    state.elapsed = time;
                    m.reset();
                    monitor.current.reset();
                    ctx.clearRect(0, 0, w, h);
                  }
                  checkpointProgress();
                }
                state.coach?.update(m, before, frameData.reason, form, guidance, state.rest.left, now);
                if (m.events.length >= plan.reps * plan.sets && m.events.length > before)
                  requestAnimationFrame(completeTarget);
              }
            }
            // Keep inference and canvas at camera cadence. Limit only repeated
            // metric renders, publishing state changes on their first frame.
            const key = [state.running, m?.phase, m?.events.length, frameData.reason,
              form?.startIssue, form?.flagged, form?.unavailable, form?.rejected, form?.waiting, guidance?.advice, guidance?.detail].join("|");
            if (!state.running || key !== panelKey || now - lastPanel >= 100) {
              lastPanel = now;
              panelKey = key;
              display({
                stamp: now,
                form,
                secondaryVisible: observable,
                sensors: dual && !state.running && raw!=null ? [
                  [checks[plan.exercise].label,secondary!=null],
                  [secondChecks[plan.exercise].label,readings.extra!=null],
                ] : null,
                missingView: secondary == null ? checks[plan.exercise].view :
                  dual && readings.extra == null ? secondChecks[plan.exercise].view : "your torso",
                postureMissing: state.counterVersion >= 5 && !observable,
                setup: check,
                guidance,
                reason: frameData.reason,
                assigned: state.counterVersion===7 ? plan.origin : null,
                ready: check?.progress === 1 && (state.counterVersion!==7 || !!check.profile),
                angle: state.running && raw!==null ? m.value : raw,
                quality:
                  raw === null
                    ? reasons[frameData.reason]
                    : Math.round(Math.min(...ps.map((p) => p.visibility)) * 100) +
                      "% visibility",
                latency: Math.round(latency),
                fps: Math.round(1000 / (now - lastFrame)),
              });
            }
            lastFrame = now;
          }
          frame = requestAnimationFrame(draw);
        } catch (e) {
          fail(e);
        }
      }
      draw();
    }
    open().catch(e => fail(stream && !model ? {name:"Loading"} : e));
    const background = () => fail({name:"Background"});
    const hidden = () => { if (document.hidden) background(); };
    const rotate = () => {
      if (disposed) return;
      if (state.running) pause();
      confirm(false);
      overlay?.getContext("2d")?.clearRect(0,0,overlay.width,overlay.height);
      state.facing=0;
      setup.reset();
      display({});
    };
    document.addEventListener("visibilitychange", hidden);
    window.addEventListener("pagehide", background);
    window.addEventListener("physiomotion-background", background);
    window.screen.orientation?.addEventListener("change", rotate);
    return () => {
      end();
      document.removeEventListener("visibilitychange", hidden);
      window.removeEventListener("pagehide", background);
      window.removeEventListener("physiomotion-background", background);
      window.screen.orientation?.removeEventListener("change", rotate);
    };
  }, [device]);
  if (checking) return <p>Checking for unsaved results...</p>;
  if (problem && mode === "Setup") return (
    <section><p role="alert">{problem}</p><button onClick={close}>Back to plan</button></section>
  );
  const m = engine.current,
    n = m?.events.length || 0;
  const resting = state.running && state.rest.left > 0;
  const cue = resting ? {
    title: "Rest between sets",
    detail: "Wait for Ready before set " + (1 + n / plan.reps) + ".",
    kind: "rest",
  } : state.running && !trial ? liveCue(m, info.reason, info.form, info.guidance) : null;
  return (
    <section>
      <h2>
        {template.name} · {plan.side}
      </h2>
      <p>
        {template.view} view · Keep {template.labels.toLowerCase()} visible.
        Lighting, clothing, occlusion and rotation affect estimates.
      </p>
      {!state.running && mode !== "Summary" && (
        <p>
          {state.counterVersion >= 6 ? <>
            <strong>{checks[plan.exercise].label} · {reviewLimit(plan)}°</strong>{" / "}
            <strong>{secondChecks[plan.exercise].label} · {secondLimit(plan)}{secondUnit(plan)}</strong>
            <br />A change above either limit for 0.25 s excludes the rep.
            {secondChecks[plan.exercise].horizontal && " Drift is measured against the shorter edge of the picture."}
            {" "}The camera checks {movementLabel(plan).toLowerCase()} on the way out and back.
          </> : <><strong>{checks[plan.exercise].label}</strong> · Keep {checks[plan.exercise].view} in view.
          {" "}{state.counterVersion >= 5
            ? "A change over " + reviewLimit(plan) + "° lasting 0.25 s stops the rep from counting."
            : "Changes above " + reviewLimit(plan) + "° for at least 0.25 s are marked for review."}
          </>}
          {state.counterVersion >= 5 && plan.trunkLimit && " Torso limit " + plan.trunkLimit + "°."}
          {plan.formLimit == null && " This is a software setting, not a clinical limit."}
        </p>
      )}
      <p>
        {plan.instructions} {plan.restrictions}
      </p>
      <div className={m && mode !== "Summary" ? "live measuring" : "live"}>
        <div>
          {mode !== "Summary" && (
            <>
              {checkpoint && <p>{checkpoint}</p>}
              {error && device === null && <p role="alert">{error}</p>}
              {device === null && !error && (
                <div className="setupGuide">
                  <Study exercise={plan.exercise} />
                  <span>{template.view} camera view · {template.cue}</span>
                </div>
              )}
              {!trial && <PhonePlacement template={template} side={plan.side} exercise={plan.exercise} cameraOpen={device !== null} />}
              <div className="preview" hidden={device === null}>
                <video muted playsInline ref={video} />
                <canvas ref={canvas} />
              </div>
              {!state.running && device !== null && (
                <CameraSetup
                  info={info}
                  template={template}
                  side={plan.side}
                  trial={trial}
                  confirmed={confirmed}
                />
              )}
              {!state.running && !(state.counterVersion >= 6) && info.ready && !info.secondaryVisible &&
                <p role="status">Form check unavailable. Show {info.missingView} clearly. {state.counterVersion >= 5 ? "Wait for a clear view to start." : "Rep counting is still available."}</p>}
              {!state.running && device !== null && state.counterVersion===7 && needsFacing(plan.exercise) && (
                <label>Which way are you facing in the preview?
                  <select aria-label="Facing direction in preview" value={state.facing} onChange={e=>{
                    state.facing=Number(e.target.value);
                    confirm(false);
                    display({});
                  }}>
                    <option value={0}>Choose a direction</option>
                    <option value={-1}>Toward the left edge</option>
                    <option value={1}>Toward the right edge</option>
                  </select>
                </label>
              )}
              {!state.running && device !== null && (
                <div className="setupActions">
                  <label>
                    <input
                      type="checkbox"
                      checked={confirmed}
                      onChange={(e) => confirm(e.target.checked)}
                    />{" "}
                    {patientMode
                      ? "My therapist has checked my side and camera view"
                      : "Therapist confirms side and camera orientation"}
                  </label>
                  <button
                    disabled={!confirmed || !info.ready || (state.counterVersion >= 5 && !info.secondaryVisible)}
                    onClick={() => {
                      if (performance.now() - info.stamp > 350) {
                        display({});
                        return;
                      }
                      if (state.counterVersion===7) monitor.current.profile=info.setup.profile;
                      state.initialBaseline ??= info.setup.baseline;
                      state.baseline = info.setup.baseline;
                      state.scale = info.setup.scale;
                      engine.current ??= new Motion(plan, state.counterVersion);
                      state.started ??= new Date().toISOString();
                      mark("");
                      state.running = true;
                      display({});
                      state.start = performance.now();
                      state.rest.resume(state.start);
                      if (state.rest.left) state.output?.say(state.rest.left + " seconds of rest left.");
                      else state.output?.stop();
                      set("Live");
                      requestAnimationFrame(() =>
                        video.current?.parentElement?.scrollIntoView({
                          block: "start",
                        }),
                      );
                    }}
                  >
                    {m ? "Resume" : "Start"}
                  </button>
                </div>
              )}
              {trial && state.running && (
                <div className="liveCue">
                  <strong>Trial running</strong>
                  <b>{Math.floor(elapsed())} s</b>
                  <span>
                    {info.reason
                      ? reasons[info.reason]
                      : "Count hidden · Stop when the observer is ready."}
                  </span>
                </div>
              )}
              {cue && (
                <div className={"liveCue " + cue.kind}>
                  <strong aria-live="polite">{cue.title}</strong>
                  {resting ? <b role="timer">{state.rest.left} s</b> : <b
                    aria-label={
                      n + " of " + plan.reps * plan.sets + " repetitions"
                    }
                  >
                    {n}/{plan.reps * plan.sets} reps
                  </b>}
                  <span aria-live={cue.kind === "check" ? "polite" : "off"}>
                    {cue.detail}
                  </span>
                  {resting && <progress max={seconds} value={seconds - state.rest.left} aria-label="Rest elapsed" />}
                </div>
              )}
              {!trial && (
                <div className="coachControls">
                  <button type="button" className="light" data-enabled={voice === "on"}
                    onClick={toggleVoice}>
                    {voice === "on" ? "Mute coach" : "Turn on voice"}
                  </button>
                  {!state.running && plan.sets > 1 && !state.rest.left && (
                    <label>Rest between sets
                      <select value={seconds} onChange={e => {
                        state.rest.seconds = Number(e.target.value);
                        chooseRest(state.rest.seconds);
                      }}>
                        <option value="0">Off</option>
                        {[15,30,45,60,90,120,180].map(s =>
                          <option key={s} value={s}>{s} seconds</option>)}
                      </select>
                    </label>
                  )}
                  {state.rest.left > 0 && !state.running && <span>Rest paused · {state.rest.left} s left</span>}
                  {voice === "unavailable" ? <span role="status">Voice unavailable. Check for an offline English voice on this device and try again.</span>
                    : !state.running && <span>{voice === "on" ? "Listen for Ready, corrections and rep counts." : "Hear instructions, corrections and rep counts."}</span>}
                </div>
              )}
              {device === null ? (
                <button onClick={() => select("")}>{error ? "Reconnect camera" : "Allow camera"}</button>
              ) : (
                <select
                  aria-label="Camera"
                  hidden={state.running}
                  disabled={state.running}
                  value={device}
                  onChange={(e) => {
                    display({});
                    confirm(false);
                    select(e.target.value);
                  }}
                >
                  <option value="">Default camera</option>
                  {devices.map((d,index) => (
                    <option key={d.deviceId} value={d.deviceId}>
                      {d.label || "Camera " + (index+1)}
                    </option>
                  ))}
                </select>
              )}
              {device !== null && !resting && <p>
                {info.quality || "Waiting for camera"}{" "}
                {info.fps && (
                  <>
                    {" "}
                    · {info.fps} fps · {info.latency} ms inference
                  </>
                )}
              </p>}
            </>
          )}
          {mode === "Summary" && (
            <>
              <h3>Session summary</h3>
              {state.completed && <p role="status">Assigned repetitions complete.</p>}
              {nextExercise && <p>Next exercise after saving · {nextExercise}</p>}
              {state.initialBaseline && <p>Initial camera baseline · {state.initialBaseline.angle}° · {state.initialBaseline.frames} frames</p>}
              {checkpoint && <p>{checkpoint}</p>}
              {patientMode && <PostureSummary plan={plan} tracking={state.tracking} />}
              {patientMode && <FormReview events={m.events} plan={plan} />}
              {patientMode ? (
                <p>
                  {connected ? "Saving sends the report and your comment to your therapist’s inbox." :
                    "Save this session to share your results and comment with your therapist."}
                </p>
              ) : (
                <Quality
                  tracking={state.tracking}
                  events={m.events}
                  plan={plan}
                />
              )}
              <p>
                {m.partial} incomplete or excluded · {m.lost.toFixed(1)} s tracking lost
              </p>
              <form onSubmit={submit}>
                {problem && <p role="alert">{problem}</p>}
                {!locked && patientMode && <Feedback values={ratings} update={rate} disabled={saving} />}
                {locked ? (
                  <label>
                    Password for {account}
                    <input type="password" name="password" required autoComplete="current-password" />
                  </label>
                ) : (
                  <label>
                    Session comment
                    <textarea disabled={saving} maxLength={1000} value={comment}
                      onChange={(e) => note(e.target.value)} />
                  </label>
                )}
                {locked && <p>Your summary stays here while you sign in. Save it after signing in.</p>}
                <button disabled={saving}>
                  {locked ? (saving ? "Signing in..." : "Sign back in") :
                    (saving ? "Saving..." : connected ? "Save and send report" : "Save results")}
                </button>
              </form>
            </>
          )}
        </div>
        <div>
          {resting ? <small>Set {n / plan.reps} complete</small> : <>
          <small>{mode}</small>
          {!trial && state.min != null && (
            <p>
              Observed {state.min.toFixed(1)}° – {state.max.toFixed(1)}°
            </p>
          )}
          <h2>
            {mode === "Summary"
              ? "Ended"
              : trial ? "Observer trial" : info.angle == null
                ? "—"
                : Math.round(info.angle) + "° estimated"}
          </h2>
          <p>
            Start {plan.origin}° → target {plan.target}° · hold {plan.hold || 0}{" "}
            s
          </p>
          {!trial && state.baseline && state.running && info.angle!=null && (
            <p>From calibrated start · {Math.abs(info.angle-state.baseline.angle).toFixed(1)}°</p>
          )}
          </>}
          {trial ? (
            <p>Observer trial · Count hidden until submission</p>
          ) : (
            <>
              <h2>
                {n} / {plan.reps * plan.sets} reps
              </h2>
              <p>
                Set {Math.min(plan.sets, 1 + Math.floor(n / plan.reps))} of{" "}
                {plan.sets} · {elapsed().toFixed(1)} s
              </p>
            </>
          )}
          {state.running && !trial && !resting ? (
            <>
              {!info.reason && m.rep && (
                <p>
                  Torso change{" "}
                  {m.rep.trunk == null
                    ? "unavailable"
                    : m.rep.trunk.toFixed(1) + "°"}
                  {plan.trunkLimit && m.rep.trunk > plan.trunkLimit
                    ? " · Above torso limit"
                    : ""}
                </p>
              )}
              <p>
                {info.reason || m.speed == null ? "—" : Math.round(m.speed)} °/s{" "}
                {!info.reason && plan.speed && Math.abs(m.speed) > plan.speed
                  ? "· Above speed target"
                  : ""}
              </p>
            </>
          ) : null}
          {m && mode !== "Summary" && (
            <div className="transport">
              {state.running && <button onClick={() => pause()}>Pause</button>}
              <button className="danger" onClick={stop}>
                {trial ? "Stop trial" : "Stop session"}
              </button>
            </div>
          )}
          {(!m || mode === "Summary") && (
            <button
              className="light"
              disabled={saving}
              onClick={discard}
            >
              {m ? "Discard results" : "Cancel"}
            </button>
          )}
          <p>
            For pain or dizziness, stop and alert the supervising clinician.
          </p>
        </div>
      </div>
    </section>
  );
}

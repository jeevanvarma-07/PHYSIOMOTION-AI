import test from "node:test";
import assert from "node:assert/strict";
import { Coach, SetRest, voiceOutput } from "./src/coach.js";
import { templates } from "./src/motion.js";
import { correction } from "./src/formCheck.js";

for (const exercise of Object.keys(templates)) {
  test("Voice and set boundaries for " + exercise, () => {
    const heard = [], coach = new Coach(s => heard.push(s)), rest = new SetRest();
    const plan = { exercise, side:"Left", sets:2, reps:2, hold:2 };
    const m = { plan, events:[], phase:"Ready", value:30 };
    const frame = (now, before = m.events.length, form = null, reason = null) =>
      coach.update(m, before, reason, form, null, rest.left, now);
    frame(0);
    frame(50);
    frame(100, 0, null, "absent");
    frame(250);
    assert.deepEqual(heard, ["Ready"]);
    m.phase = "Holding";
    m.last = 2;
    m.since = 1;
    frame(1500);
    m.phase = "Target reached";
    frame(3000);
    assert.deepEqual(heard.slice(-2), ["Hold","Return"]);
    m.phase = "Ready";
    frame(3500,0,{rejected:"form"});
    assert.ok(heard.at(-1).includes(correction(plan)));
    assert.match(heard.at(-1), /Rep not counted/);
    frame(3600,0,{rejected:"form"});
    assert.equal(heard.length,4);
    frame(9000,0,null,"absent");
    frame(9500,0,null,"absent");
    assert.match(heard.at(-1), /Return to view/);
    rest.seconds = 15;
    m.events.push({});
    assert.equal(rest.begin(plan,1,9800),false);
    frame(9800,0);
    frame(9900);
    assert.equal(heard.at(-1),"1.");
    m.events.push({});
    assert.ok(rest.begin(plan,2,10000));
    frame(10000,1);
    assert.equal(heard.at(-1),"2. Rest for 15 seconds.");
    assert.equal(rest.tick(14500),11);
    rest.pause(14500);
    rest.resume(50000);
    assert.equal(rest.tick(60499),1);
    assert.equal(rest.tick(60500),0);
    m.events.push({});
    frame(62000,2);
    assert.equal(heard.at(-1),"1.");
    m.events.push({});
    assert.equal(rest.begin(plan,4,65000),false);
    frame(65000,3);
    frame(66500);
    assert.match(heard.at(-1),/^2[.] Target reached/);
    assert.equal(heard.filter(s=>/^[12][.]/.test(s)).length,4);
  });
}

test("Never use network-only speech or a different language", () => {
  let failures = 0;
  const voices = [{lang:"en", localService:false}, {lang:"de",localService:true}];
  const said = [];
  const host = { navigator:{userAgent:"browser"},
    SpeechSynthesisUtterance: class { constructor(text) {this.text=text;} },
    speechSynthesis:{getVoices:()=>voices, speak:u=>said.push(u), cancel:()=>said.push(null)} };
  const output = voiceOutput(host,()=>failures++);
  output.say("Ready");
  assert.equal(failures,1);
  assert.equal(said.length,0);
  voices.push({lang:"en-IN",localService:true});
  output.say("Ready");
  assert.equal(said[0].voice,voices[2]);
  output.stop();
  assert.equal(said[1],null);
});

test("Android protocol cancels playback and reports device failures", () => {
  const calls = [];
  let failures = 0;
  const output = voiceOutput({navigator:{userAgent:"PMCoach/1"},
    prompt:(id,text)=>{calls.push([id,text]); return text==="fail"?null:"ok";}},()=>failures++);
  output.say("Ready");
  output.stop();
  output.say("fail");
  assert.deepEqual(calls,[["PMCoach/1","Ready"],["PMCoach/1",""],["PMCoach/1","fail"]]);
  assert.equal(failures,1);
});

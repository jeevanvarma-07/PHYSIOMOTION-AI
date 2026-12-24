import { chromium } from "playwright";
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import assert from "node:assert/strict";
import {fixture,evaluate} from "./evaluate.mjs";
const origin="http://127.0.0.1:8139";
const env={...process.env, SECRET_KEY:randomUUID(),PM_DEMO:"0",DATABASE_URL:"sqlite:///"+randomUUID()+".sqlite3"};
const run=(...args)=>spawn("../.venv/Scripts/python.exe",["manage.py",...args],{env,cwd:"../backend",stdio:["ignore","ignore","inherit"]});
const password=randomUUID();
assert.equal((await once(run("migrate"),"exit"))[0],0);
assert.equal((await once(run("shell","-c",`from physioapp.models import *;u=User.objects.create_user("staff",is_staff=True,password="${password}");DoctorProfile.objects.create(user=u,hospital=Hospital.objects.create(admin=u,name="Sync clinic"))`),"exit"))[0],0);
const server=run("shell","-c","from django.conf import settings;settings.PM_CONNECTED=True;from django.core.management import call_command;call_command('runserver','127.0.0.1:8139','--noreload','--nostatic')");
let browser;
try {
  browser=await chromium.launch({channel:"msedge",headless:true});
  const clinic=await browser.newPage(), phone=await browser.newPage({viewport:{width:390,height:844}});
  for(const p of [clinic,phone]) {
    p.setDefaultTimeout(23000);
    p.on("pageerror",e=>console.log(e.message));
  }
  for(let i=0;i<50;i++) {
    try {await clinic.goto(origin);await clinic.waitForFunction(()=>document.cookie.includes("csrftoken"),null,{timeout:1500});break;}
    catch {await clinic.waitForTimeout(200);}
  }
  async function api(page,action,payload){
    return page.evaluate(async ([action,payload])=>{
      const r=await fetch("/api/"+action,payload?{method:"POST",headers:{"Content-Type":"application/json","X-CSRFToken":document.cookie.split("; ").find(c=>c.startsWith("csrftoken=")).split("=")[1]},body:JSON.stringify(payload)}:{});
      const obj=await r.json();
      if(!r.ok) throw new Error(action+" "+r.status+" "+obj.error);
      return obj;
    },[action,payload]);
  }
  await api(clinic,"login",{username:"staff",password});
  const {patient}=await api(clinic,"patient",{name:"Home Patient",dob:"1990-01-01",consent:"Granted",area:"Knee",notes:"private chart"});
  const plan={patient,weekdays:"1234567",name:"Home assignment",goals:"private goal",exercise:"knee",side:"Left",origin:40,target:120,sets:1,reps:2,start:"2020-01-01",review:"2030-01-01",status:"Active"};
  const {id}=await api(clinic,"plan",plan);
  assert.equal((await once(run("shell","-c",`from physioapp.models import Entry;from django.utils import timezone;from datetime import timedelta;Entry.objects.filter(pk=${id}).update(created=timezone.now()-timedelta(days=2))`),"exit"))[0],0);
  const {username,code}=await api(clinic,"invite",{patient});
  await clinic.reload();
  await clinic.getByText(/Home reports awaiting review · 0/).waitFor();
  await clinic.getByText(/Missed session alerts/).waitFor();
  await clinic.locator(".followUp button").click();
  await clinic.locator("main .pmWeek").waitFor();
  await clinic.setViewportSize({width:390,height:844});
  assert.equal(await clinic.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0);
  await clinic.emulateMedia({media:"print"});
  assert.equal(await clinic.locator("main").isVisible(),false);
  assert.ok(!(await clinic.locator("body").innerText()).includes("private chart"));
  assert.ok((await clinic.pdf({format:"A4"})).length>1000);
  await clinic.emulateMedia({media:"screen"});
  await clinic.setViewportSize({width:1440,height:900});
  await clinic.reload();
  await phone.goto(origin);
  await phone.getByText("Activate patient account").click();
  const secret=randomUUID();
  for(const [k,v] of Object.entries({username,code,password:secret,confirmation:secret}))await phone.locator('[name="'+k+'"]').fill(v);
  await phone.getByRole("button",{name:"Activate account"}).click();
  await phone.getByText("My exercises").waitFor();
  assert.ok(!JSON.stringify(await api(phone,"state")).includes("private"));
  await phone.getByText("1 due today",{exact:true}).waitFor();
  await phone.getByText("Set a calendar reminder").click();
  const link=phone.getByText(/Download calendar event/);
  const event=decodeURIComponent(await link.getAttribute("href"));
  assert.ok(event.includes("BEGIN:VALARM") && !event.includes("Home Patient"));
  await phone.screenshot({path:"preview-reminder390.png"});
  const replay=evaluate(fixture("normal"));
  const report={patient,counterVersion:6,pain:0,difficulty:4,parent:id,token:randomUUID(),started:"2026-01-01T12:00:00Z",ended:"2026-01-01T12:00:09Z",seconds:replay.seconds,events:replay.events.map(e=>({...e,formChange:0,extraChange:2})),tracking:{...replay.stats,posture:{form:1,torso:0,unseen:1,extra:1,both:0,movement:0}},lost:replay.lost,partial:3,comment:"Home report test"};
  await api(phone,"draft",{...report,op:"keep"});
  await phone.getByRole("button",{name:"Set up camera"}).click();
  await phone.getByText(/Recovered measurements/).waitFor();
  await phone.getByLabel("Pain after exercise").selectOption("0");
  await phone.getByLabel("Exercise difficulty").selectOption("4");
  assert.equal(await phone.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0);
  await phone.getByText("How did this session feel?").scrollIntoViewIfNeeded();
  await phone.screenshot({path:"preview-feedback390.png"});
  await phone.getByLabel("Session comment").fill(report.comment);
  const attempts=[];
  await phone.route("**/api/session", async route => {
    attempts.push(route.request().postData());
    if (attempts.length === 1) return route.abort("internetdisconnected");
    if (attempts.length === 2) {
      // Commit the report, then lose the response before the patient sees it.
      const response=await route.fetch();
      assert.equal(response.status(),200);
      return route.abort("connectionreset");
    }
    return route.continue();
  });
  await phone.getByRole("button",{name:"Save and send report"}).click();
  await phone.getByText("Report delivered to your therapist.").waitFor();
  assert.equal(attempts.length,3);
  assert.equal(new Set(attempts).size,1);
  await phone.unroute("**/api/session");
  const {history}=await api(phone,"state");
  assert.equal(history.length,1);
  const saved=history[0];
  assert.equal((await api(phone,"session",report)).id,saved.id);
  await clinic.getByText(/Home reports awaiting review · 1/).waitFor();
  await clinic.setViewportSize({width:390,height:844});
  assert.equal(await clinic.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0);
  await clinic.screenshot({path:"preview-inbox390.png"});
  await clinic.setViewportSize({width:1440,height:900});
  await clinic.locator(".inbox button").click();
  await clinic.getByText("Home report test").waitFor();
  await clinic.getByText(/Excluded attempts.*Thigh movement 1.*Torso lean 1.*Unverified posture 1/).waitFor();
  await clinic.getByText("Pain 0/10",{exact:true}).waitFor();
  await clinic.getByRole("button",{name:"Record review"}).click();
  await clinic.getByLabel("Private therapist notes").fill("private staff only");
  await clinic.getByLabel("Message to patient").fill("Please confirm the appointment.");
  await clinic.getByRole("button",{name:"Save review"}).click();
  await phone.getByText("Please confirm the appointment.").waitFor();
  assert.ok(!JSON.stringify(await api(phone,"state")).includes("private staff only"));
  await phone.getByLabel("Graph measure").selectOption("pain");
  await phone.locator(".lastRating strong").getByText("0/10",{exact:true}).waitFor();
  await clinic.getByRole("button",{name:"Progress",exact:true}).click();
  await clinic.getByLabel("Graph measure").selectOption("difficulty");
  await clinic.locator(".lastRating strong").getByText("4/5",{exact:true}).waitFor();
  for(const [day,pain] of [["02",2],["03",1]]) {
    await api(phone,"session",{...report,token:randomUUID(),pain,
      started:"2026-01-"+day+"T12:00:00Z",ended:"2026-01-"+day+"T12:00:09Z"});
  }
  await phone.getByRole("button",{name:"Refresh plans"}).click();
  await phone.locator(".lastRating strong").getByText("1/10",{exact:true}).waitFor();
  assert.equal(await phone.locator(".recovery svg circle").count(),3);
  await phone.locator(".recovery").evaluate(el=>el.scrollIntoView({block:"start",behavior:"instant"}));
  await phone.screenshot({path:"preview-recovery390.png"});
  assert.equal((await clinic.request.get(origin+"/api/report?patient="+patient)).status(),200);
  await phone.getByText("Nothing outstanding today").waitFor();
  await clinic.getByRole("button",{name:"Reports",exact:true}).click();
  await clinic.locator("main .weekLine .met").waitFor();
  await clinic.setViewportSize({width:390,height:844});
  await clinic.waitForTimeout(400);
  await clinic.screenshot({path:"preview-week390.png",fullPage:true});
  await clinic.setViewportSize({width:1440,height:900});
  await clinic.getByRole("button",{name:"Plans",exact:true}).click();
  await clinic.getByRole("button",{name:"Revise plan"}).click();
  await clinic.locator('[name="target"]').fill("130");
  await clinic.getByRole("button",{name:"Save plan"}).click();
  await phone.getByText(/40° → 130°/).waitFor();
  await phone.getByText(/therapist updated your exercises/).waitFor();
  await phone.screenshot({path:"preview-home390.png"});
  await phone.getByRole("button",{name:"Set up camera"}).click();
  await phone.getByText("Allow camera").waitFor();
  const latest=(await api(phone,"state")).assignments[0];
  await assert.rejects(api(phone,"session",{...report,token:randomUUID()}),/Plan changed/);
  await api(clinic,"plan",{...plan,parent:latest.id,status:"Paused"});
  await phone.getByText(/therapist changed the plan/).waitFor();
  await phone.getByText("No active exercises").waitFor();
  await api(clinic,"revoke",{patient});
  await phone.getByRole("heading",{name:"Sign in"}).waitFor();
  assert.equal((await api(phone,"state")).user,null);
  console.log("PASS two isolated clients: activation, automatic report, retry, PDF, revised target, paused plan and revocation");
} finally {await browser?.close();server.kill();}

// Technical stress test only. No webcam, patient data or network service.
import { chromium } from "playwright";
import { execFileSync } from "node:child_process";
import { readFileSync,writeFileSync } from "node:fs";
import {resolve} from "node:path";
import {templates} from "./src/motion.js";
import {exerciseChecks} from "./src/exerciseValidation.js";
const checks=exerciseChecks();
const keys=Object.keys(templates);
const refs=JSON.parse(execFileSync(process.env.GUIDE_PYTHON || "../.venv/Scripts/python.exe",
  ["../scripts/guide_reference.py",...keys],{encoding:"utf8"}));
const host="http://127.0.0.1:8171";
const browser=await chromium.launch({channel:"msedge",headless:true});
const rows=[];
try {
  const page=await browser.newPage();
  const files=new Map([["/vision.mjs","node_modules/@mediapipe/tasks-vision/vision_bundle.mjs"],
    ["/motion.js","src/motion.js"],["/tracking.js","src/tracking.js"],["/pose.task","dist/pose.task"]]);
  await page.route("**/*",r=>{
    const {origin,pathname}=new URL(r.request().url());
    if(origin!==host)return r.abort();
    if(pathname==="/")return r.fulfill({contentType:"text/html",body:"<!doctype html><title>Guide validation</title>"});
    const file=files.get(pathname) || (/^\/wasm\/vision_[a-z_]+\.(js|wasm)$/.test(pathname)?"dist"+pathname:null);
    if(!file)return r.abort();
    return r.fulfill({path:resolve(file),contentType:file.endsWith("js")?"application/javascript":
      file.endsWith("wasm")?"application/wasm":"application/octet-stream"});
  });
  await page.goto(host);
  for(const exercise of keys) {
    const side=templates[exercise].view==="Front"?"Left":"Right";
    const video=readFileSync("dist/movements/"+exercise+".mp4").toString("base64");
    const stats=await page.evaluate(async ({exercise,side,video,angles})=>{
      const {FilesetResolver,PoseLandmarker}=await import("/vision.mjs");
      const {TrackingGate}=await import("/tracking.js");
      const gate=new TrackingGate({exercise,side});
      const clip=document.createElement("video");
      clip.muted=true;
      clip.src="data:video/mp4;base64,"+video;
      await new Promise((ok,no)=>{clip.onloadeddata=ok;clip.onerror=()=>no(Error("Video decode failed"));});
      const model=await PoseLandmarker.createFromOptions(await FilesetResolver.forVisionTasks("/wasm"),{
        baseOptions:{modelAssetPath:"/pose.task"},runningMode:"VIDEO",numPoses:2});
      const errors=[],reasons={};
      let single=0;
      try {
        for(let i=0;i<angles.length;i++){
          const t=(i*5+.5)/24;
          await new Promise((ok,no)=>{clip.onseeked=ok;clip.onerror=no;clip.currentTime=t;});
          const poses=model.detectForVideo(clip,t*1000).landmarks;
          if(poses.length===1)single++;
          const reading=gate.read(poses,clip.videoWidth,clip.videoHeight,t);
          if(reading.value===null) reasons[reading.reason]=(reasons[reading.reason]||0)+1;
          else errors.push(Math.abs(reading.value-angles[i]));
        }
      } finally {model.close();}
      return {single,accepted:errors.length,mae:errors.length?errors.reduce((s,e)=>s+e,0)/errors.length:null,reasons};
    },{exercise,side,video,angles:refs[exercise]});
    rows.push([templates[exercise].name,side,checks.find(c=>c.exercise===exercise).passed,12,24,
      stats.single,stats.accepted,stats.mae?.toFixed(2)??"",Object.entries(stats.reasons).map(([k,v])=>k+"="+v).join(" "),"Untested"]);
    console.log(exercise,stats.accepted);
  }
} finally {await browser.close();}
const fields=["Exercise","Illustrated side assumption","Synthetic passes","Synthetic cases","Guide frames",
  "Single pose frames","Accepted frames","Illustration angle MAE degrees","Excluded frames by reason","Human accuracy"];
writeFileSync("../docs/guide-validation.csv",[fields,...rows].map(r=>r.join(",")).join("\n")+"\n");
console.log("Total guide frames accepted",rows.reduce((n,r)=>n+r[6],0));

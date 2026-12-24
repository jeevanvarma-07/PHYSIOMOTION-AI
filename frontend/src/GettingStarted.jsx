import { useState } from "react";
import { Camera, MoveHorizontal } from "lucide-react";
import "./gettingStarted.css";

export function GettingStarted({patient = false}) {
  const key = patient ? "pm-patient-guide" : "pm-sign-in-guide";
  const [initiallyOpen] = useState(() => {
    try { return localStorage.getItem(key) !== "seen"; }
    catch { return true; }
  });
  return <details className="gettingStarted" open={initiallyOpen} onToggle={e => {
    if (!e.currentTarget.open) {
      try { localStorage.setItem(key, "seen"); }
      catch { /* The guide is still available without storage. */ }
    }
  }}>
    <summary>{patient ? "Your first exercise session" : "New to PhysioMotion?"}</summary>
    <ol>
      {!patient && <li><strong>Open your clinic.</strong> In the Android app, use Connect to a clinic and enter the address your therapist gave you. On the clinic page, activate your patient account with your invitation.</li>}
      <li><strong>Open an assigned exercise.</strong> Watch the guide and check the assigned side and targets.</li>
      <li><strong>Set up your phone.</strong> Open Set up camera, follow the placement example and hold still for the camera check.</li>
      <li><strong>Save your session.</strong> Review your results and wait for confirmation after saving. In connected mode this sends the report to your therapist.</li>
    </ol>
    {!patient && <p>Therapists can sign in to Motion Lab to create a patient plan and issue an invitation.</p>}
  </details>;
}

export function PhonePlacement({template, side, exercise, cameraOpen}) {
  const front = template.view === "Front";
  return <details className="gettingStarted placement" open={!cameraOpen}>
    <summary>Where to put your phone</summary>
    <figure>
      <div className="placementExample">
        <div className="placementPhone"><Camera aria-hidden="true" size={24} />Phone</div>
        <MoveHorizontal aria-hidden="true" size={22} />
        <img src={"/movements/" + exercise + ".webp"} alt={template.name + " seen from the " + (front ? "front" : "side")} />
      </div>
      <figcaption>{front ? "Face the phone straight on." : "Put the phone beside your " + side.toLowerCase() + " side."}</figcaption>
    </figure>
    <p>Prop the phone on a steady surface. Aim at your {template.labels.toLowerCase().split(" · ")[1]} and step back until the three highlighted joints fit inside the dashed box through the full movement.</p>
    <p>Use light from the camera side. Make sure a chair, clothing or another person leaves the highlighted joints visible.</p>
  </details>;
}

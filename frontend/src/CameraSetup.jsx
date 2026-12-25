import "./cameraSetup.css";

export default function CameraSetup({ info, template, side, confirmed, trial }) {
  const check = info.setup;
  const blocked=check?.baseline && (info.postureMissing || check.startIssue);
  const guidance=blocked
    ? info.postureMissing ? "Show " + info.missingView + " clearly before starting." : check.startIssue
    : info.ready && trial ? "Calibration captured. Confirm side and view."
    : info.ready && !check?.outsideStart && confirmed && !check?.viewAdvice &&
        check?.joints.every(j=>j.state==="Visible")
      ? "Camera check complete. Your assigned angles stay unchanged."
      : check?.hint || "Opening the camera and loading the pose model.";
  return (
    <div className="cameraSetup">
      <div className="setupHeading">
        <strong>Camera check</strong>
        <span>
          {template.position} · {template.view} view · {side} side
        </span>
      </div>
      <div className="jointReadings">
        {check?.joints.map(({ label, state }) => (
          <div key={label}>
            <span>{label[0].toUpperCase() + label.slice(1)}</span>
            <b data-state={state}>{state}</b>
          </div>
        ))}
      </div>
      {info.sensors && <div className="postureReadings">
        {info.sensors.map(([label,visible])=><div key={label}>
          <span>{label}</span><strong>{visible ? "In view" : "Adjust view"}</strong>
        </div>)}
      </div>}
      <div className="setupMeter">
        <progress
          max={1}
          value={check?.progress || 0}
          aria-label="Tracking stability"
        />
        <strong>{blocked ? "Check the start" : info.ready ? "Tracking stable" : "Checking stability"}</strong>
      </div>
      {check?.baseline && !trial && <div className="baselineRead">
        <strong>{blocked ? "Observed" : "Personal start"} · {check.baseline.angle}°</strong>
        {info.assigned!=null && <span>Assigned start · {info.assigned}°</span>}
        <span>{check.baseline.frames} frames · {check.baseline.spread}° spread</span>
      </div>}
      {check?.viewAdvice && <p className="viewAdvice">{check.viewAdvice}</p>}
      <p aria-live="polite">{guidance}</p>
    </div>
  );
}

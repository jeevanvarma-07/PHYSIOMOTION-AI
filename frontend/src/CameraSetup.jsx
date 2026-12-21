import "./cameraSetup.css";

export default function CameraSetup({ info, template, side, confirmed }) {
  const check = info.setup;
  return (
    <div className="cameraSetup">
      <div className="setupHeading">
        <strong>Camera check</strong>
        <span>
          {template.view} view · {side} side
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
      <div className="setupMeter">
        <progress
          max={1}
          value={check?.progress || 0}
          aria-label="Tracking stability"
        />
        <strong>{info.ready ? "Tracking stable" : "Checking stability"}</strong>
      </div>
      <p aria-live="polite">
        {info.ready &&
        confirmed &&
        check?.joints.every((j) => j.state === "Visible")
          ? "Camera check complete."
          : check?.hint || "Opening the camera and loading the pose model."}
      </p>
    </div>
  );
}

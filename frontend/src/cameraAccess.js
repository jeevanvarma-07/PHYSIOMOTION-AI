// Keep browser driver messages and device IDs out of the patient interface.
export function cameraMessage(error, android = false) {
  switch (error?.name) {
    case "NotAllowedError":
    case "SecurityError":
      return android
        ? "Camera access is off. In Android Settings, open Apps → PhysioMotion → Permissions → Camera. Allow access while using the app, then retry."
        : "Camera access is off. Allow camera access in site permissions and check your device privacy settings, then retry.";
    case "NotFoundError":
    case "OverconstrainedError":
      return "Camera not found. Connect a camera or retry with the default camera.";
    case "NotReadableError":
    case "AbortError":
      return "Camera unavailable. Close other apps using it, then retry.";
    case "Unsupported":
      return "Camera access requires a supported browser on localhost or HTTPS.";
    case "Background":
      return "Camera closed when you left the app. Reconnect and check the view before continuing.";
    case "Disconnected":
      return "Camera disconnected. Check the connection and retry.";
    case "Stalled":
      return "Camera frames stopped. Check the camera and retry.";
    case "Loading":
      return "The movement tracker could not start. Retry or reopen the app.";
    case "Opening":
      return "Camera access timed out. Check the permission request and retry.";
    default:
      return "Tracking stopped. Reconnect the camera to continue.";
  }
}

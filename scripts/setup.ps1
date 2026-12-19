$ErrorActionPreference="Stop"
Set-Location "$PSScriptRoot/.."
uv venv --python 3.12
if ($LASTEXITCODE) {throw "Python setup failed"}
uv pip install -r backend/local.lock
if ($LASTEXITCODE) {throw "Install failed"}
Set-Location frontend
npm ci --ignore-scripts
if ($LASTEXITCODE) {throw "Node setup failed"}
Copy-Item node_modules/@mediapipe/tasks-vision/wasm public -Recurse -Force
Invoke-WebRequest https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task -OutFile public/pose.task
if ((Get-FileHash public/pose.task).Hash -ne '59929E1D1EE95287735DDD833B19CF4AC46D29BC7AFDDBBF6753C459690D574A') {throw "Unexpected model"}
npm run build
if ($LASTEXITCODE) {throw "Build failed"}

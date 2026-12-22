#Requires -Version 7
$ErrorActionPreference = "Stop"
$root = (Resolve-Path "$PSScriptRoot/..").Path
$env:JAVA_HOME = $env:JAVA_HOME ?? "C:/Program Files/Java/jdk-17"
$env:ANDROID_HOME = $env:ANDROID_HOME ?? "$HOME/AppData/Local/Android/Sdk"
$tools = "$env:ANDROID_HOME/build-tools/36.0.0"
$gradle = (Get-ChildItem "$HOME/.gradle/wrapper/dists/gradle-8.14.3-all" -Recurse -Filter gradle.bat -ErrorAction SilentlyContinue | Select-Object -First 1).FullName
if (!$gradle) { $gradle = (Get-Command gradle.bat -ErrorAction SilentlyContinue).Source }
if (!$gradle) { throw "Install Gradle 8.14.3 first." }
if ((Get-FileHash "$root/frontend/public/pose.task").Hash -ne "59929E1D1EE95287735DDD833B19CF4AC46D29BC7AFDDBBF6753C459690D574A") {throw "Unexpected pose model"}
Push-Location "$root/frontend"
try {
    npm run build -- --outDir ../android/app/build/mobile-web --emptyOutDir
    if ($LASTEXITCODE) { throw "Frontend build failed" }
    Set-Location "$root/android"
    & $gradle :app:assembleRelease --console=plain
    if ($LASTEXITCODE) { throw "Android build failed" }
    $keys = "$root/android/.signing"
    New-Item -ItemType Directory -Path $keys -Force | Out-Null
    if (!(Test-Path "$keys/demo.p12")) {
        $env:PM_APK_SECRET = [Convert]::ToBase64String([Security.Cryptography.RandomNumberGenerator]::GetBytes(32))
        ConvertTo-SecureString $env:PM_APK_SECRET -AsPlainText -Force | ConvertFrom-SecureString | Set-Content "$keys/password.dpapi"
        & "$env:JAVA_HOME/bin/keytool.exe" -genkeypair -alias physiomotion -keyalg RSA -keysize 3072 -validity 10000 -keystore "$keys/demo.p12" -storetype PKCS12 -storepass:env PM_APK_SECRET -dname "CN=PhysioMotion Local Demo"
        if ($LASTEXITCODE) { throw "Unable to generate demo key" }
    } else {
        $secret = Get-Content "$keys/password.dpapi" | ConvertTo-SecureString
        $env:PM_APK_SECRET = [System.Net.NetworkCredential]::new("",$secret).Password
    }
    $apk = "$root/android/PhysioMotion.apk"
    & "$tools/apksigner.bat" sign --ks "$keys/demo.p12" --ks-pass env:PM_APK_SECRET --out $apk "app/build/outputs/apk/release/app-release-unsigned.apk"
    if ($LASTEXITCODE) { throw "Signing failed" }
    & "$tools/apksigner.bat" verify --verbose $apk
    if ($LASTEXITCODE) { throw "Signature verification failed" }
    Get-FileHash $apk
} finally {
    $env:PM_APK_SECRET = $null
    Pop-Location
}

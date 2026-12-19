param([Parameter(Mandatory)][string]$File,[switch]$Restore,[switch]$Demo)
$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Security.Cryptography.ProtectedData
$path = $ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($File)
if ([IO.Path]::GetExtension($path) -ne ".pmbackup") {throw "Choose a .pmbackup file"}
$python = Join-Path $PSScriptRoot "../.venv/Scripts/python.exe"
$db = if ($Demo) {"demo.sqlite3"} else {"db.sqlite3"}
$db = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot "../backend/$db"))
$scope = [Security.Cryptography.DataProtectionScope]::CurrentUser
$entropy = [Text.Encoding]::UTF8.GetBytes("PhysioMotion-$([IO.Path]::GetFileName($db))")
if ($Restore) {
    foreach ($suffix in "", "-wal", "-shm", "-journal") {
        if (Test-Path -LiteralPath ($db+$suffix)) {throw "Restore requires an empty destination. Stop the server and preserve the old database first."}
    }
    $data = [Security.Cryptography.ProtectedData]::Unprotect([IO.File]::ReadAllBytes($path),$entropy,$scope)
    $target = $db
} else {
    if (!(Test-Path -LiteralPath $db)) {throw "Database missing"}
    $encoded = & $python "$PSScriptRoot/snapshot.py" $db
    if ($LASTEXITCODE) {throw "Snapshot failed"}
    $data = [Security.Cryptography.ProtectedData]::Protect([Convert]::FromBase64String($encoded),$entropy,$scope)
    $target = $path
}
$stream = [IO.File]::Open($target,[IO.FileMode]::CreateNew)
try { $stream.Write($data,0,$data.Length) } finally { $stream.Dispose() }
Write-Host "Created $target"

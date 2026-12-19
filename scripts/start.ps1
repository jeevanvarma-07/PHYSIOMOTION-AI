param([switch]$Demo, [switch]$CreateAdmin)
$ErrorActionPreference="Stop"
Set-Location "$PSScriptRoot/.."
$python=".venv/Scripts/python.exe"
if (!(Test-Path .local-key)) { & $python -c "import secrets;open('.local-key','x').write(secrets.token_urlsafe(56))" }
$env:SECRET_KEY=Get-Content .local-key
$env:PM_DEMO=if ($Demo) {"1"} else {"0"}
& $python backend/manage.py collectstatic --noinput
if ($LASTEXITCODE) {throw "Static collection failed"}
& $python backend/manage.py migrate
if ($LASTEXITCODE) {throw "Migration failed"}
if ($Demo) { & $python backend/manage.py shell -c "exec(open('backend/demo.py').read())" }
elseif ($CreateAdmin) { & $python backend/manage.py createsuperuser }
if ($LASTEXITCODE) {throw "Account setup failed"}
Write-Host 'Open http://127.0.0.1:8000'
& $python backend/manage.py runserver 127.0.0.1:8000 --noreload --nostatic

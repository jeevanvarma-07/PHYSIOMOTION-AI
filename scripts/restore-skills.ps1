# Project-local tools only. No global hooks or changes to the app environment.
$ErrorActionPreference = "Stop"
Push-Location "$PSScriptRoot/.."
try {
    $installer = Join-Path $HOME ".codex/skills/.system/skill-installer/scripts/install-skill-from-github.py"
    $entries = Get-Content .agents/skills.lock.json -Raw | ConvertFrom-Json
    foreach ($skill in $entries) {
        $target = ".agents/skills/$($skill.name)"
        if (Test-Path "$target/SKILL.md") { continue }
        & .venv/Scripts/python $installer --repo $skill.repo --ref $skill.ref --path $skill.path --name $skill.name --dest .agents/skills --method download
        if ($LASTEXITCODE) {throw "Failed to install $($skill.name)"}
    }
    $repo = ".agents/runtime/understand-anything"
    $plugin = "$repo/understand-anything-plugin"
    $mapping = $entries | Where-Object name -eq "understand"
    if (!(Test-Path $repo)) {
        git clone --filter=blob:none --no-checkout "https://github.com/$($mapping.repo)" $repo
        if ($LASTEXITCODE) {throw "Could not fetch mapping tools"}
        git -C $repo sparse-checkout set understand-anything-plugin
        if ($LASTEXITCODE) {throw "Sparse checkout failed"}
        git -C $repo checkout --detach $mapping.ref
        if ($LASTEXITCODE) {throw "Revision unavailable"}
    }
    if ((git -C $repo rev-parse HEAD) -ne $mapping.ref) {throw "Check installed mapping runtime revision"}
    if (!(Test-Path "$plugin/packages/core/dist/index.js")) {
        Push-Location $plugin
        try {
            npm exec --yes --package=pnpm@10.6.2 -- pnpm install --ignore-scripts --frozen-lockfile --filter '@understand-anything/skill...'
            if ($LASTEXITCODE) {throw "Mapping dependencies failed"}
            npm exec --yes --package=pnpm@10.6.2 -- pnpm --filter '@understand-anything/core' build
            if ($LASTEXITCODE) {throw "Mapping build failed"}
        } finally {Pop-Location}
    }
    Write-Host "Local skills and analysis runtime present."
} finally {Pop-Location}

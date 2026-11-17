$ErrorActionPreference = "Stop"
Set-Location "C:\Users\ANH SINH RAU\Downloads\Documents\Desktop\hnm-kitchenos"

$stamp = Get-Date -Format "yyyyMMdd-HHmmss"
$ev = Join-Path (Get-Location) "HNM_Evidence\M7\Production\Preflight2-$stamp"
New-Item -ItemType Directory -Force -Path $ev | Out-Null

git status --porcelain=v1 | Out-File "$ev\git-status.txt" -Encoding utf8
git rev-parse HEAD | Out-File "$ev\head.txt" -Encoding utf8
git log -1 --oneline | Out-File "$ev\head-log.txt" -Encoding utf8
git check-ignore -v .env.production | Out-File "$ev\env-ignore.txt" -Encoding utf8
git ls-files .env.production | Out-File "$ev\env-tracked.txt" -Encoding utf8
Get-Content .env.production | Where-Object { $_ -match '^\s*[A-Za-z0-9_]+\s*=' } | ForEach-Object { (($_ -split '=',2)[0]).Trim() } | Sort-Object | Out-File "$ev\env-names.txt" -Encoding utf8

git diff --stat -- supabase/migrations | Out-File "$ev\migrations-diff-stat.txt" -Encoding utf8
git diff --name-status -- supabase/migrations | Out-File "$ev\migrations-diff-name-status.txt" -Encoding utf8
git diff --ignore-space-at-eol --stat -- supabase/migrations | Out-File "$ev\migrations-diff-ignore-eol-stat.txt" -Encoding utf8
git diff --check | Out-File "$ev\git-diff-check.txt" -Encoding utf8
git diff --binary -- supabase/migrations > "$ev\migrations-dirty.patch"

git ls-files --others --exclude-standard -- supabase/migrations | Out-File "$ev\untracked-migrations.txt" -Encoding utf8
git diff --name-only -- supabase/migrations | Out-File "$ev\modified-tracked-migrations.txt" -Encoding utf8
git ls-tree -r --name-only HEAD -- supabase/migrations | Out-File "$ev\migrations-in-head.txt" -Encoding utf8
Get-ChildItem "supabase\migrations\*.sql" | Select-Object -ExpandProperty FullName | Out-File "$ev\migrations-worktree-fullpaths.txt" -Encoding utf8

$headCount = (git ls-tree -r --name-only HEAD -- supabase/migrations | Measure-Object -Line).Lines
$worktreeCount = (Get-ChildItem "supabase\migrations\*.sql").Count
$untracked = @(Get-Content "$ev\untracked-migrations.txt" | Where-Object { $_ -ne "" })
$modified = @(Get-Content "$ev\modified-tracked-migrations.txt" | Where-Object { $_ -ne "" })

Compress-Archive -Path "supabase\migrations" -DestinationPath "$ev\migrations-worktree.zip" -Force

$q = Join-Path $ev "quarantine-untracked"
New-Item -ItemType Directory -Force -Path $q | Out-Null
foreach ($f in $untracked) {
  $src = Join-Path (Get-Location) $f
  if (Test-Path -LiteralPath $src) {
    Copy-Item -LiteralPath $src -Destination (Join-Path $q (Split-Path -Leaf $f)) -Force
  }
}

$summary = @()
$summary += "EVIDENCE_DIR=$ev"
$summary += "HEAD=$((git rev-parse HEAD).Trim())"
$summary += "HEAD_SHORT=$((git rev-parse --short HEAD).Trim())"
$summary += "HEAD_COUNT=$headCount"
$summary += "WORKTREE_COUNT=$worktreeCount"
$summary += "UNTRACKED_COUNT=$($untracked.Count)"
$summary += "MODIFIED_TRACKED_COUNT=$($modified.Count)"
$summary += "--- MODIFIED TRACKED ---"
$summary += $modified
$summary += "--- UNTRACKED ---"
$summary += $untracked
$summary += "--- GIT STATUS ---"
$summary += (git status --porcelain=v1)
$summary += "--- IGNORE ENV ---"
$summary += (git check-ignore -v .env.production)
$summary += "--- ENV NAMES ---"
$summary += (Get-Content .env.production | Where-Object { $_ -match '^\s*[A-Za-z0-9_]+\s*=' } | ForEach-Object { (($_ -split '=',2)[0]).Trim() } | Sort-Object)
$summary | Out-File "$ev\summary.txt" -Encoding utf8

Write-Host "DONE. Evidence at: $ev"
Write-Host "Paste summary.txt below. Do NOT paste .env values."
Get-Content "$ev\summary.txt"
$ErrorActionPreference = "Stop"
Set-Location "C:\Users\ANH SINH RAU\Downloads\Documents\Desktop\hnm-kitchenos"
$stamp = Get-Date -Format "yyyyMMdd-HHmmss"
$ev = Join-Path (Get-Location) "HNM_Evidence\M7\Production\Inspect-$stamp"
New-Item -ItemType Directory -Force -Path $ev | Out-Null

git log -5 --oneline | Out-File "$ev\git-log-5.txt" -Encoding utf8
git log --oneline -- supabase/migrations | Select-Object -First 30 | Out-File "$ev\git-log-migrations-30.txt" -Encoding utf8
git status --porcelain=v1 | Out-File "$ev\git-status.txt" -Encoding utf8

$mod1 = "supabase/migrations/20261107120000_supplier_contract_po_payables.sql"
$mod2 = "supabase/migrations/20261107140000_therapeutic_order_batch_qa.sql"
git diff --unified=200 -- $mod1 | Out-File "$ev\diff-20261107120000.txt" -Encoding utf8
git diff --unified=200 -- $mod2 | Out-File "$ev\diff-20261107140000.txt" -Encoding utf8

$untracked = @(
  "supabase/migrations/20261107001900_create_hnm_therapeutic_orders.sql",
  "supabase/migrations/20261107002000_create_system_settings.sql",
  "supabase/migrations/20261109000050_add_staff_id_to_shifts.sql"
)
foreach ($f in $untracked) {
  if (Test-Path -LiteralPath $f) {
    $name = Split-Path -Leaf $f
    Get-Content -LiteralPath $f | Out-File (Join-Path $ev $name) -Encoding utf8
  }
}

function Save-MigrationSearch {
  param([string]$Pattern, [string]$OutFile)
  Get-ChildItem "supabase\migrations\*.sql" -File |
    Select-String -Pattern $Pattern -SimpleMatch |
    ForEach-Object { "{0}:{1}:{2}" -f ($_.Path -replace [regex]::Escape((Get-Location).Path + "\"), ""), $_.LineNumber, $_.Line.Trim() } |
    Out-File (Join-Path $ev $OutFile) -Encoding utf8
}

Save-MigrationSearch -Pattern "create table if not exists public.purchase_orders" -OutFile "search-create-purchase_orders-if-not-exists.txt"
Save-MigrationSearch -Pattern "create table public.purchase_orders" -OutFile "search-create-purchase_orders.txt"
Save-MigrationSearch -Pattern "purchase_orders" -OutFile "search-purchase_orders-all.txt"
Save-MigrationSearch -Pattern "hnm_therapeutic_orders" -OutFile "search-hnm_therapeutic_orders.txt"
Save-MigrationSearch -Pattern "system_settings" -OutFile "search-system_settings.txt"
Save-MigrationSearch -Pattern "staff_id" -OutFile "search-staff_id.txt"
Save-MigrationSearch -Pattern "references public.purchase_orders" -OutFile "search-ref-purchase_orders.txt"

Write-Host "DONE: $ev"
Write-Host ""
Write-Host "Paste these files (no secrets):"
Write-Host "1) diff-20261107120000.txt"
Write-Host "2) diff-20261107140000.txt"
Write-Host "3) 20261107001900_create_hnm_therapeutic_orders.sql"
Write-Host "4) 20261107002000_create_system_settings.sql"
Write-Host "5) 20261109000050_add_staff_id_to_shifts.sql"
Write-Host "6) search-create-purchase_orders-if-not-exists.txt"
Write-Host "7) search-purchase_orders-all.txt"
Write-Host "8) search-hnm_therapeutic_orders.txt"
Write-Host "9) search-system_settings.txt"
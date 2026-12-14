<#
.SYNOPSIS
  Sao lưu Supabase production (chỉ đọc): roles.sql, schema.sql, data.sql + file Storage, rồi nén zip có mật khẩu.

.DESCRIPTION
  Chạy:  powershell -ExecutionPolicy Bypass -File scripts\backup-prod.ps1
  Yêu cầu: Supabase CLI đã đăng nhập (supabase login) và dự án đã link, Docker Desktop (CLI dùng pg_dump trong container),
           7-Zip (để zip có mật khẩu AES-256).
  Script KHÔNG chứa và KHÔNG ghi mật khẩu/khóa nào:
    - CLI tự tạo tài khoản đăng nhập tạm cho pg_dump từ phiên `supabase login` (không cần mật khẩu database).
    - Mật khẩu zip do 7-Zip hỏi trực tiếp trong terminal, không đi qua tham số dòng lệnh hay file.
  Bản sao chứa lương, CCCD, tài khoản ngân hàng: thư mục đích phải nằm NGOÀI mọi kho git (script tự kiểm tra), không gửi đi đâu.

.PARAMETER Root     Thư mục gốc chứa các bản sao lưu (mặc định C:\HNM_Backups).
.PARAMETER Date     Tên thư mục con theo ngày (mặc định hôm nay, yyyy-MM-dd).
.PARAMETER SkipZip  Chỉ dump + tải storage, không nén (dùng khi kiểm thử script).
.PARAMETER ZipOnly  Chỉ nén thư mục đã có sẵn (bỏ qua dump và storage).
.PARAMETER RemovePlain  Xóa thư mục chưa mã hóa sau khi zip đã kiểm tra thành công.
#>
[CmdletBinding()]
param(
  [string]$Root = 'C:\HNM_Backups',
  [string]$Date = (Get-Date -Format 'yyyy-MM-dd'),
  [switch]$SkipZip,
  [switch]$ZipOnly,
  [switch]$RemovePlain
)

$ErrorActionPreference = 'Stop'
$ProjectRef = 'kbdiptqwriexfdmepofr'            # ref dự án production (không phải bí mật)
$RepoRoot   = Split-Path -Parent $PSScriptRoot
$OutDir     = Join-Path $Root $Date
$ZipPath    = Join-Path $Root ("hnm-backup-$Date.zip")

function Write-Step([string]$msg) { Write-Host ""; Write-Host "== $msg" -ForegroundColor Cyan }

# Chạy lệnh ngoài; stderr của CLI không làm script dừng, chỉ kiểm mã thoát.
function Invoke-Native([string]$exe, [string[]]$cmdArgs) {
  $prev = $ErrorActionPreference
  $ErrorActionPreference = 'Continue'
  try {
    & $exe @cmdArgs 2>&1 | ForEach-Object { "$_" } | Where-Object { $_ -notmatch 'new version of Supabase CLI|recommend updating' } | Write-Host
    return $LASTEXITCODE
  } finally { $ErrorActionPreference = $prev }
}

# --- Supabase CLI ---
$sb = Join-Path $RepoRoot 'node_modules\.bin\supabase.cmd'
if (-not (Test-Path $sb)) {
  $cmd = Get-Command supabase -ErrorAction SilentlyContinue
  if (-not $cmd) { throw 'Không tìm thấy Supabase CLI (node_modules\.bin\supabase.cmd hoặc supabase trên PATH).' }
  $sb = $cmd.Source
}

# --- 7-Zip ---
function Find-7z {
  foreach ($p in @("$env:ProgramFiles\7-Zip\7z.exe", "${env:ProgramFiles(x86)}\7-Zip\7z.exe")) { if (Test-Path $p) { return $p } }
  $c = Get-Command 7z -ErrorAction SilentlyContinue
  if ($c) { return $c.Source }
  return $null
}

# --- Kiểm tra thư mục đích nằm ngoài git ---
New-Item -ItemType Directory -Force -Path $OutDir | Out-Null
$prevEap = $ErrorActionPreference; $ErrorActionPreference = 'Continue'
$inGit = (& git -C $OutDir rev-parse --is-inside-work-tree 2>$null) -eq 'true'
$ErrorActionPreference = $prevEap
if ($inGit) { throw "Thư mục đích $OutDir nằm trong một kho git. Dừng để tránh commit nhầm dữ liệu nhạy cảm." }
Write-Host "Thư mục đích: $OutDir (không nằm trong git)"

if (-not $ZipOnly) {
  # --- Docker (CLI dùng pg_dump trong container) ---
  Write-Step 'Kiểm tra Docker'
  $prevEap = $ErrorActionPreference; $ErrorActionPreference = 'Continue'
  & docker info *> $null; $dockerOk = ($LASTEXITCODE -eq 0)
  $ErrorActionPreference = $prevEap
  if (-not $dockerOk) {
    $dd = Join-Path $env:LOCALAPPDATA 'Programs\DockerDesktop\Docker Desktop.exe'
    if (-not (Test-Path $dd)) { $dd = Join-Path $env:ProgramFiles 'Docker\Docker\Docker Desktop.exe' }
    if (-not (Test-Path $dd)) { throw 'Docker chưa chạy và không tìm thấy Docker Desktop để khởi động.' }
    Write-Host 'Docker chưa chạy, đang khởi động Docker Desktop (chờ tối đa 3 phút)...'
    Start-Process $dd
    for ($i = 0; $i -lt 36 -and -not $dockerOk; $i++) {
      Start-Sleep -Seconds 5
      $ErrorActionPreference = 'Continue'; & docker info *> $null; $dockerOk = ($LASTEXITCODE -eq 0); $ErrorActionPreference = $prevEap
    }
    if (-not $dockerOk) { throw 'Docker không sẵn sàng sau 3 phút.' }
  }

  # --- 3 file dump (chỉ đọc) ---
  Write-Step 'Dump database (roles / schema / data)'
  Push-Location $RepoRoot
  try {
    $dumps = @(
      @{ File = 'roles.sql';  Args = @('--role-only') },
      @{ File = 'schema.sql'; Args = @() },
      @{ File = 'data.sql';   Args = @('--data-only', '--use-copy') }
    )
    foreach ($d in $dumps) {
      $target = Join-Path $OutDir $d.File
      Write-Host "-> $($d.File)"
      $a = @('db', 'dump', "--remote=$ProjectRef") + $d.Args + @('-f', $target)
      $code = Invoke-Native $sb $a
      if ($code -ne 0 -or -not (Test-Path $target) -or (Get-Item $target).Length -eq 0) {
        throw "Dump $($d.File) thất bại (mã thoát $code)."
      }
    }
  } finally { Pop-Location }

  # --- Storage: tất cả bucket ---
  Write-Step 'Tải file Storage'
  $storageDir = Join-Path $OutDir 'storage'
  New-Item -ItemType Directory -Force -Path $storageDir | Out-Null
  Push-Location $RepoRoot
  try {
    $prevEap = $ErrorActionPreference; $ErrorActionPreference = 'Continue'
    $json = (& $sb storage ls 'ss:///' --experimental "--remote=$ProjectRef" --output-format json 2>$null) -join "`n"
    $ErrorActionPreference = $prevEap
    $start = $json.IndexOf('{')
    if ($start -lt 0) { throw 'Không liệt kê được bucket Storage.' }
    $buckets = @((($json.Substring($start) | ConvertFrom-Json).paths) | ForEach-Object { $_.TrimEnd('/') })
  } finally { Pop-Location }
  Write-Host ("Bucket: " + ($buckets -join ', '))
  Push-Location $OutDir   # đích tương đối ./storage để CLI tạo storage\<bucket>\...
  try {
    foreach ($b in $buckets) {
      $code = Invoke-Native $sb @('storage', 'cp', '-r', '--experimental', "--remote=$ProjectRef", '--workdir', $RepoRoot, '-j', '4', "ss:///$b", './storage')
      if ($code -ne 0) { Write-Warning "Bucket '$b': lệnh tải trả mã $code (bucket rỗng cũng có thể gây lỗi này). Kiểm số file ở cuối." }
    }
  } finally { Pop-Location }

  # CLI khớp bucket theo tiền tố: tải bucket "documents" kéo theo cả "documents_repository"
  # vào storage\documents\_repository\. Xóa các bản trùng đó (chỉ khi phần ghép tên thành một bucket khác có thật).
  foreach ($b in $buckets) {
    $bDir = Join-Path $storageDir $b
    if (-not (Test-Path $bDir)) { continue }
    foreach ($child in Get-ChildItem $bDir -Directory) {
      if ($buckets -contains ($b + $child.Name)) {
        Write-Host "Bỏ bản trùng: storage\$b\$($child.Name) (thuộc bucket '$($b + $child.Name)')"
        Remove-Item -Recurse -Force $child.FullName
      }
    }
  }

  # --- Bảng kê (kích thước + SHA256), không chứa bí mật ---
  Write-Step 'Tạo MANIFEST'
  $manifest = Join-Path $OutDir 'MANIFEST.txt'
  $lines = Get-ChildItem $OutDir -Recurse -File | Where-Object { $_.Name -ne 'MANIFEST.txt' } | Sort-Object FullName | ForEach-Object {
    '{0}  {1,12}  {2}' -f (Get-FileHash $_.FullName -Algorithm SHA256).Hash, $_.Length, $_.FullName.Substring($OutDir.Length + 1)
  }
  Set-Content -Path $manifest -Value $lines -Encoding UTF8

  # --- Báo cáo ---
  Write-Step 'Tóm tắt'
  foreach ($f in 'roles.sql', 'schema.sql', 'data.sql') {
    $p = Join-Path $OutDir $f
    '{0,-11} {1,14:N0} bytes  {2,9:N0} dòng' -f $f, (Get-Item $p).Length, (Get-Content $p -ReadCount 5000 | ForEach-Object { $_.Count } | Measure-Object -Sum).Sum
  }
  $sf = @(Get-ChildItem $storageDir -Recurse -File)
  '{0,-11} {1,14:N0} bytes  {2,9:N0} file' -f 'storage', ($sf | Measure-Object Length -Sum).Sum, $sf.Count
  foreach ($b in $buckets) {
    $bf = @(Get-ChildItem (Join-Path $storageDir $b) -Recurse -File -ErrorAction SilentlyContinue)
    '  {0,-22} {1,6} file' -f $b, $bf.Count
  }
}

# --- Nén zip có mật khẩu (7-Zip tự hỏi mật khẩu trong terminal) ---
if (-not $SkipZip) {
  Write-Step 'Nén zip có mật khẩu (AES-256)'
  $7z = Find-7z
  if (-not $7z) { throw 'Không tìm thấy 7-Zip. Cài 7-Zip rồi chạy lại với -ZipOnly.' }
  if (Test-Path $ZipPath) { throw "Đã có $ZipPath. Đổi tên hoặc xóa file này rồi chạy lại." }
  Write-Host 'Nhập mật khẩu khi 7-Zip hỏi (gõ 2 lần). Mật khẩu không được lưu ở đâu cả.'
  $c = Invoke-Native $7z @('a', '-tzip', '-mem=AES256', '-p', $ZipPath, (Join-Path $OutDir '*'))
  if ($c -ne 0 -or -not (Test-Path $ZipPath)) { throw "Nén zip thất bại (mã thoát $c)." }
  Write-Host 'Kiểm tra zip (nhập lại mật khẩu):'
  $c = Invoke-Native $7z @('t', '-p', $ZipPath)
  if ($c -ne 0) { throw "Kiểm tra zip thất bại (mã thoát $c)." }
  '{0}  {1:N0} bytes' -f $ZipPath, (Get-Item $ZipPath).Length
  if ($RemovePlain) {
    Remove-Item -Recurse -Force $OutDir
    Write-Host "Đã xóa thư mục chưa mã hóa $OutDir"
  } else {
    Write-Warning "Thư mục chưa mã hóa $OutDir vẫn còn trên đĩa. Xóa nó khi không cần nữa (hoặc chạy lại với -RemovePlain)."
  }
}
Write-Host ''
Write-Host 'Xong. Không đưa bản sao lưu vào git và không gửi đi đâu.' -ForegroundColor Green

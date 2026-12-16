<#
.SYNOPSIS
  Lên lịch backup production tự động mỗi ngày bằng Windows Task Scheduler (gọi scripts\backup-prod.ps1 -SkipZip).

.DESCRIPTION
  Mặc định CHỈ IN kế hoạch, không cài gì. Muốn cài thật: thêm -Install. Gỡ: -Remove.
  Chạy:  powershell -ExecutionPolicy Bypass -File scripts\install-backup-schedule.ps1 -Install

  Điều cần biết (đã cân nhắc, anh Sinh quyết nếu muốn khác):
  - Task chạy bằng tài khoản Windows của anh, chỉ khi anh đã đăng nhập Windows (cần phiên `supabase login` và Docker Desktop
    của chính tài khoản đó). Máy tắt/ngủ lúc 02:00 thì chạy bù ngay khi máy bật lại (StartWhenAvailable).
  - Task dùng -SkipZip vì zip có mật khẩu cần người gõ. Bản backup hằng ngày vì thế KHÔNG mã hoá: script khoá quyền thư mục
    chỉ còn tài khoản anh + SYSTEM + Administrators. Chưa kiểm ổ đĩa có BitLocker không (CHƯA XÁC MINH).
  - Không tự xoá bản cũ (tránh mất bản duy nhất). Mỗi bản hơn 10 MB (2026-12-15); theo dõi dung lượng ổ C:.
  - Nhật ký chạy: <Root>\backup-task.log. Mỗi bản có MANIFEST.txt (SHA256) để kiểm.
  - Sau khi cài, nên tự bấm "Run" trong Task Scheduler một lần và xem có bản mới trong <Root>.
#>
[CmdletBinding()]
param(
  [switch]$Install,
  [switch]$Remove,
  [string]$Root = 'C:\HNM_Backups',
  [string]$At = '02:00',
  [string]$TaskName = 'HNM-Backup-Prod'
)
$ErrorActionPreference = 'Stop'
$script = Join-Path $PSScriptRoot 'backup-prod.ps1'
if (-not (Test-Path $script)) { throw "Không thấy $script" }
$log = Join-Path $Root 'backup-task.log'
$me = "$env:USERDOMAIN\$env:USERNAME"
$cmd = "& '$script' -Root '$Root' -SkipZip *>> '$log'"

if ($Remove) {
  Unregister-ScheduledTask -TaskName $TaskName -Confirm:$false
  Write-Host "Đã gỡ lịch $TaskName."
  return
}

Write-Host "Kế hoạch (chưa cài nếu không có -Install):"
Write-Host "  Tên lịch : $TaskName"
Write-Host "  Giờ chạy : mỗi ngày $At (chạy bù nếu máy tắt)"
Write-Host "  Tài khoản: $me (chỉ khi đã đăng nhập Windows)"
Write-Host "  Lệnh     : powershell -NoProfile -ExecutionPolicy Bypass -Command `"$cmd`""
Write-Host "  Thư mục  : $Root (khoá quyền chỉ $me + SYSTEM + Administrators)"
if (-not $Install) { Write-Host "Thêm -Install để cài thật."; return }

New-Item -ItemType Directory -Force -Path $Root | Out-Null
& icacls $Root /inheritance:r /grant:r "${me}:(OI)(CI)F" 'SYSTEM:(OI)(CI)F' 'Administrators:(OI)(CI)F' | Out-Null

$action = New-ScheduledTaskAction -Execute 'powershell.exe' -Argument "-NoProfile -ExecutionPolicy Bypass -Command `"$cmd`""
$trigger = New-ScheduledTaskTrigger -Daily -At $At
$settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -ExecutionTimeLimit (New-TimeSpan -Hours 2) -MultipleInstances IgnoreNew
$principal = New-ScheduledTaskPrincipal -UserId $me -LogonType Interactive -RunLevel Limited
Register-ScheduledTask -TaskName $TaskName -Action $action -Trigger $trigger -Settings $settings -Principal $principal -Force | Out-Null
Get-ScheduledTask -TaskName $TaskName | Select-Object TaskName, State | Format-Table | Out-String | Write-Host
Write-Host "Đã cài. Thử ngay: Start-ScheduledTask -TaskName $TaskName ; rồi xem $log"

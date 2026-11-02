@echo off
chcp 65001 >nul
echo ===================================================
echo   DANG KEO CODE MOI NHAT TU GITHUB VE...
echo ===================================================
git pull origin main
echo ===================================================
echo   DANG KIEM TRA VA CAI DAT THU VIEN MOI (NEU CO)...
echo ===================================================
call npm install
echo ===================================================
echo   HOAN TAT! DANG KHOI DONG DU AN...
echo ===================================================
call npm run dev
pause
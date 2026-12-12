@echo off
setlocal
chcp 65001 >nul
title AL-AZIZ IELTS Mock - Local launcher
cd /d "%~dp0"

echo.
echo ==============================================
echo   AL-AZIZ IELTS MOCK - LOCAL ISHGA TUSHIRISH
echo ==============================================
echo.

where node >nul 2>&1
if errorlevel 1 (
  echo [XATO] Node.js topilmadi.
  echo Node.js 20 LTS yoki undan yangi versiyani ornating:
  echo https://nodejs.org/
  pause
  exit /b 1
)

where npm >nul 2>&1
if errorlevel 1 (
  echo [XATO] npm topilmadi. Node.js ni qayta ornating.
  pause
  exit /b 1
)

if not exist "backend\.env" copy /y "backend\.env.example" "backend\.env" >nul

if not exist "node_modules\concurrently\package.json" goto install_packages
if not exist "backend\node_modules\express\package.json" goto install_packages
if not exist "frontend\node_modules\vite\package.json" goto install_packages
goto start_project

:install_packages
echo [1/2] Kerakli kutubxonalar ornatilmoqda...
call npm install
if errorlevel 1 (
  echo.
  echo [XATO] Kutubxonalarni ornatib bolmadi.
  echo Internetni tekshiring va START_LOCAL.bat ni qayta bosing.
  pause
  exit /b 1
)

:start_project
echo [2/2] Backend va frontend ishga tushirilmoqda...
echo Local database avtomatik yaratiladi.
echo.

start "AL-AZIZ IELTS Server" powershell.exe -NoExit -ExecutionPolicy Bypass -Command "Set-Location -LiteralPath '%CD%'; npm run dev"

echo Sayt tayyor bolishi kutilmoqda...
powershell.exe -NoProfile -ExecutionPolicy Bypass -Command "$limit=(Get-Date).AddSeconds(90); while((Get-Date)-lt $limit){ try { $r=Invoke-WebRequest -UseBasicParsing 'http://localhost:5173' -TimeoutSec 2; if($r.StatusCode -eq 200){ Start-Process 'http://localhost:5173'; exit 0 } } catch {}; Start-Sleep -Seconds 2 }; exit 1"

if errorlevel 1 (
  echo.
  echo [OGOHLANTIRISH] Brauzer avtomatik ochilmadi.
  echo Server oynasidagi xatoni tekshiring yoki oching: http://localhost:5173
) else (
  echo Sayt brauzerda ochildi: http://localhost:5173
)

echo.
echo Serverni toxtatish uchun ochilgan PowerShell oynasida Ctrl+C bosing.
pause
endlocal

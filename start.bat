
@echo off
title CareConnect Launcher
cd /d "%~dp0"

echo Starting CareConnect...

start "CareConnect Backend" cmd /k "cd /d "%~dp0backend" && gradlew.bat bootRun"

timeout /t 10 /nobreak >nul

start "CareConnect Frontend" cmd /k "cd /d "%~dp0frontend" && npm run dev"

timeout /t 5 /nobreak >nul

start http://localhost:5173

echo CareConnect launch commands started.

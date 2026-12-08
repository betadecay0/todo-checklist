@echo off
rem ============================================================
rem  Todo checklist launcher
rem  - Python found : start local server (saves to data.json),
rem                   open http://127.0.0.1:8765 as an app window
rem  - No Python    : open index.html directly (saves in browser)
rem  Keep this file with index.html, style.css, app.js, server.py
rem ============================================================
setlocal
cd /d "%~dp0"
set "PORT=8765"
set "TARGET=%~dp0index.html"

rem ---- find Python (pythonw runs without a console window) ----
set "PY="
where pythonw >nul 2>nul && set "PY=pythonw"
if not defined PY where python >nul 2>nul && set "PY=python"
if not defined PY where py >nul 2>nul && set "PY=py"

if defined PY (
  start "" /min %PY% "%~dp0server.py"
  rem wait a moment for the server to start
  ping -n 2 127.0.0.1 >nul
  set "TARGET=http://127.0.0.1:%PORT%/"
)

rem ---- find Edge or Chrome ----
set "BROWSER="
for %%P in (
  "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
  "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe"
  "%LocalAppData%\Microsoft\Edge\Application\msedge.exe"
  "%ProgramFiles%\Google\Chrome\Application\chrome.exe"
  "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"
  "%LocalAppData%\Google\Chrome\Application\chrome.exe"
) do (
  if not defined BROWSER if exist %%P set "BROWSER=%%~P"
)

if defined BROWSER (
  start "" "%BROWSER%" --app="%TARGET%" --window-size=1000,900
) else (
  start "" "%TARGET%"
)
endlocal

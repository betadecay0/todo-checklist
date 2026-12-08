@echo off
rem ============================================================
rem  Todo checklist launcher
rem  - Python found : start local server (saves to data.json)
rem                   and open http://127.0.0.1:8765 as an app window
rem  - No Python    : open index.html directly (saves in browser)
rem  Keep this file with index.html, style.css, app.js, server.py
rem ============================================================
setlocal
cd /d "%~dp0"
set "PORT=8765"
set "TARGET=%~dp0index.html"

rem ---- already running? then just open the window ----
call :ping
if not errorlevel 1 goto server_ready

rem ---- find Python (pythonw / pyw run without a console window) ----
set "PY="
where pythonw >nul 2>nul && set "PY=pythonw"
if not defined PY where pyw >nul 2>nul && set "PY=pyw"
if not defined PY where python >nul 2>nul && set "PY=python"
if not defined PY where py >nul 2>nul && set "PY=py"
if not defined PY goto open_window

start "" %PY% "%~dp0server.py"

rem ---- wait until the server answers (max about 10 seconds) ----
for /l %%i in (1,1,10) do (
  call :ping && goto server_ready
  ping -n 2 127.0.0.1 >nul
)
echo Server did not start. Run this to see the error:
echo   %PY% "%~dp0server.py"
pause
goto :eof

:server_ready
set "TARGET=http://127.0.0.1:%PORT%/"

:open_window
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
goto :eof

rem ---- returns errorlevel 0 when the server is up ----
:ping
powershell -NoProfile -Command "try { $r = Invoke-WebRequest -UseBasicParsing -TimeoutSec 1 http://127.0.0.1:%PORT%/api/ping; if ($r.StatusCode -eq 200) { exit 0 } } catch {}; exit 1" >nul 2>nul
exit /b %errorlevel%

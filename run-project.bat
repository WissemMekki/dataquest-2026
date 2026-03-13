@echo off
setlocal
powershell -ExecutionPolicy Bypass -File "%~dp0run-project.ps1" %*
if errorlevel 1 (
  echo.
  echo Startup failed. See the error above.
  pause
)

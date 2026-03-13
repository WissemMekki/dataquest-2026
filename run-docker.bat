@echo off
setlocal
powershell -ExecutionPolicy Bypass -File "%~dp0run-docker.ps1"
if errorlevel 1 (
  echo.
  echo Docker startup failed. See the error above.
  pause
  
)

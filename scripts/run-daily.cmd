@echo off
rem AXIS // 3D - recolha diaria (Task Scheduler / execucao manual)
setlocal
cd /d "%~dp0.."
if not exist ".cache\logs" mkdir ".cache\logs"
set "NO_COLOR=1"
call npm.cmd run recolher -- %* >> ".cache\logs\task.log" 2>&1
set "CODE=%ERRORLEVEL%"
exit /b %CODE%

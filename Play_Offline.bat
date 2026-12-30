@echo off
cd /d "%~dp0"
where py >nul 2>nul
if errorlevel 1 (
    python Play_Offline.py
) else (
    py -3 Play_Offline.py
)
if errorlevel 1 pause

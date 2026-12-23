@echo off
cd /d "%~dp0"
py -3 -c "import sqlite3, sys; assert sys.version_info >= (3,10)" >nul 2>&1
if not errorlevel 1 (
 py -3 server.py
 pause
 exit /b
)
python -c "import sqlite3, sys; assert sys.version_info >= (3,10)" >nul 2>&1
if not errorlevel 1 (
 python server.py
 pause
 exit /b
)
echo Please install Python 3.10 or newer with SQLite support.
pause

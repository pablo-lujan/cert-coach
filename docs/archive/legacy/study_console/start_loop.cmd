@echo off
REM Start the detached browser console loop for DP600 (no chat turns).
REM Prereq: study_console/console.mjs serve is already running on 7787.
REM Launch via: cmd /c start "" /min study_console\start_loop.cmd
cd /d "%~dp0.."
set "NODE=C:\palujan\software\node-v24.16.0-win-x64\node.exe"
set "CLI=C:\palujan\software\node-v24.16.0-win-x64\node_modules\@earendil-works\pi-coding-agent\dist\bundle\cli.js"
set "LOG=study_console\loop.log"

echo loop starting at %date% %time% > "%LOG%"
(
  type "study_console\loop.prompt.jsonl"
  ping -n 999999 127.0.0.1 > nul
) | "%NODE%" "%CLI%" --mode rpc --no-session --extension ./cert-coach.ts >> "%LOG%" 2>&1

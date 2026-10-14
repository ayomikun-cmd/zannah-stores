@echo off
cd /d "%~dp0"
echo Starting Zannah Stores at http://localhost:3000
echo Keep this window open while using the website.
node --env-file-if-exists=.env server.mjs
pause

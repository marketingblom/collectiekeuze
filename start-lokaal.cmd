@echo off
rem Start de lokale testkopie van de Collectiekeuze en opent de browser.
rem Sluit dit venster om de app te stoppen.
cd /d "%~dp0"
start "" http://localhost:8770
node lokaal\server.js
pause

@echo off
title EL CLAN DE LOS GARROCHOS - SERVIDOR WEB
cd /d "%~dp0"
echo Iniciando El Clan de los Garrochos en http://localhost:3000 ...
start "" "http://localhost:3000"
node web\server.js
pause

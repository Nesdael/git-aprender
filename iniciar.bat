@echo off
rem Abre el juego con su servidor. Necesita Node: https://nodejs.org
cd /d "%~dp0"
where node >nul 2>nul || (echo No encuentro Node. Abre index.html con doble clic, que tambien funciona. & pause & exit /b)
node backend\servidor.js --abrir
pause

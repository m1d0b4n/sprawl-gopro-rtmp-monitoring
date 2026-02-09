@echo off
echo ==========================================
echo   SPRAWL - Serveur de Surveillance
echo ==========================================
echo.
if not exist node_modules (
    echo Installation des dependances...
    npm install
    echo.
)
echo Demarrage du serveur...
node server.js
pause

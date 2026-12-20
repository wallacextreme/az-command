@echo off
chcp 65001 >nul
title AZ-COMMAND — Servidor PWA Local
cd /d "%~dp0"

echo ========================================================
echo   AZ-COMMAND — Gestao Comercial B2B (PWA Offline-First)
echo ========================================================
echo.
echo Iniciando servidor PWA de producao em http://localhost:4173 ...
echo Feche esta janela quando quiser encerrar o servidor.
echo.

start "" "http://localhost:4173"
call npx vite preview --host 0.0.0.0 --port 4173 --strictPort

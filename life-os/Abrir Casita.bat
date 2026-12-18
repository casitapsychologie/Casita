@echo off
rem Abre Casita Life OS en este computador (Windows). Doble clic para usarlo.
rem Tus datos se guardan solo en este computador, en el navegador, en la direccion http://localhost:4173
cd /d "%~dp0"
set URL=http://localhost:4173

where npm >nul 2>nul
if errorlevel 1 (
  echo Falta instalar Node.js ^(descargalo de https://nodejs.org, version LTS^) y vuelve a intentarlo.
  pause
  exit /b 1
)

if not exist node_modules (
  echo Primera vez: preparando Casita ^(tarda uno o dos minutos^)...
  call npm ci --ignore-scripts --no-audit --no-fund
  if errorlevel 1 ( echo No se pudo preparar. & pause & exit /b 1 )
)

echo Preparando la ultima version...
call npm run build >nul
if errorlevel 1 ( echo No se pudo preparar. & pause & exit /b 1 )

start "" cmd /c "timeout /t 3 >nul & start %URL%"
echo.
echo Casita esta abierta en %URL%
echo Deja esta ventana abierta mientras la usas. Para cerrarla: cierra esta ventana.
call npx vite preview --port 4173 --strictPort
pause

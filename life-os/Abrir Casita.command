#!/bin/bash
# Abre Casita Life OS en este computador (Mac). Doble clic para usarlo.
# Tus datos se guardan solo en este computador, en el navegador, en la dirección http://localhost:4173
cd "$(dirname "$0")" || exit 1
URL="http://localhost:4173"

if curl -s -o /dev/null "$URL"; then
  echo "Casita ya está abierta. Abriendo el navegador…"
  open "$URL"
  exit 0
fi

if ! command -v npm >/dev/null 2>&1; then
  echo "Falta instalar Node.js (descárgalo de https://nodejs.org, versión LTS) y vuelve a intentarlo."
  read -r -p "Presiona Enter para cerrar."
  exit 1
fi

if [ ! -d node_modules ]; then
  echo "Primera vez: preparando Casita (tarda uno o dos minutos)…"
  npm ci --ignore-scripts --no-audit --no-fund || { read -r -p "No se pudo preparar. Presiona Enter para cerrar."; exit 1; }
fi

echo "Preparando la última versión…"
npm run build >/dev/null || { read -r -p "No se pudo preparar. Presiona Enter para cerrar."; exit 1; }

(sleep 2; open "$URL") &
echo ""
echo "Casita está abierta en $URL"
echo "Deja esta ventana abierta mientras la usas. Para cerrarla: cierra esta ventana."
npx vite preview --port 4173 --strictPort

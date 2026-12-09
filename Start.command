#!/bin/zsh
set -e
cd "$(dirname "$0")"
runtime="$(command -v node || true)"
if [[ ! -x "$runtime" ]]; then
  echo "Node.js табылмады. Алдымен Node.js орнатыңыз."
  read -k 1
  exit 1
fi
if [[ ! -d node_modules/express || ! -f client/dist/index.html ]]; then
  echo "Дайындық: пакеттерді орнату және жинау..."
  npm install && npm run build
fi
echo "Сілтеме: http://127.0.0.1:3000"
if curl -fsS http://127.0.0.1:3000/api 2>/dev/null | grep -q '"user"'; then
  open http://127.0.0.1:3000
  exit 0
fi
(sleep 2; open http://127.0.0.1:3000) &
exec "$runtime" server/index.js

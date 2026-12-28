#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BUILT_DIR="$PROJECT_DIR/dist"
PORT="${PORT:-3000}"
METADATA_DIR="${OPENCODE_WEB_DIR:-/home/runner/work/_temp/omgithub-web}"

cd "$PROJECT_DIR"

if [[ -f "$PROJECT_DIR/package.json" ]]; then
  if [[ -f "$PROJECT_DIR/package-lock.json" ]]; then
    /usr/bin/time -p npm ci --no-audit --no-fund
  else
    /usr/bin/time -p npm install --no-audit --no-fund
  fi
  if node -e "process.exit(require('./package.json').scripts?.build ? 0 : 1)"; then
    /usr/bin/time -p npm run build
  fi
fi

if [[ ! -f "$BUILT_DIR/index.html" ]]; then
  echo "Built static app is missing $BUILT_DIR/index.html" >&2
  exit 1
fi

/usr/bin/time -p mkdir -p "$METADATA_DIR"
/usr/bin/time -p node -e 'const fs=require("node:fs"); const p=process.argv[1]; const value={project:process.argv[2],directory:process.argv[3]}; fs.writeFileSync(p,JSON.stringify(value)+"\n")' \
  "$METADATA_DIR/deployment-output.json" "$PROJECT_DIR" "$BUILT_DIR"

printf 'Serving %s on port %s\n' "$BUILT_DIR" "$PORT"
exec /usr/bin/time -p python3 -m http.server "$PORT" --bind 0.0.0.0 --directory "$BUILT_DIR"

#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
command -v node >/dev/null || { echo "Install Node.js 22+ from https://nodejs.org first."; exit 1; }
node -e 'if(+process.versions.node.split(".")[0]<22){console.error("Node.js 22+ is required.");process.exit(1)}'
npm install --no-audit --no-fund
npm run check
npm run build
echo "Open http://localhost:8080 in Chrome or Edge. Keep this terminal open."
npm start

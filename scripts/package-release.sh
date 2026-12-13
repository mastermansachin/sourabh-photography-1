#!/usr/bin/env bash
# Builds release/saurabh-app: production Composer dependencies, compiled assets and only the files the server needs.
# Needs Docker. Normally called by deploy/update.sh.
set -euo pipefail
cd "$(dirname "$0")/.."

APP=release/saurabh-app
docker image inspect saurabh-dev >/dev/null 2>&1 || ./dk build

rm -rf "$APP"
mkdir -p "$APP"

./dk npm ci --no-audit --no-fund
./dk npm run build

# An allowlist: local-only files (.env, public/sample, design, tests) cannot slip into a release.
rsync -aR \
  --exclude '.DS_Store' --exclude '/public/sample' --exclude '/public/hot' --exclude '/public/storage' \
  --exclude '/bootstrap/cache/*.php' --exclude '/database/*.sqlite*' \
  app artisan bootstrap config database public resources/views routes composer.json composer.lock "$APP/"
cp deploy/env.production.example "$APP/.env.example"

# Storage ships as an empty folder skeleton.
git ls-files storage | rsync -a --files-from=- ./ "$APP/"

./dk composer install --working-dir="$APP" --no-dev --optimize-autoloader --classmap-authoritative --no-interaction
echo "Built $APP"

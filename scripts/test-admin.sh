#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
export ADMIN_BROWSER_TOKEN="$(openssl rand -hex 32)"
# Keep both the first account and all uploaded files inside this disposable container.
container=$(docker run -d --rm -p 127.0.0.1:8104:8000 -v "$PWD:/app" -w /app \
    --tmpfs /app/storage/app/private --tmpfs /app/public/sample \
    -e DB_CONNECTION=sqlite -e DB_DATABASE=/tmp/admin.sqlite -e DB_URL= \
    -e ADMIN_SETUP_TOKEN="$ADMIN_BROWSER_TOKEN" -e APP_URL=http://127.0.0.1:8104 \
    -e MAIL_MAILER=array saurabh-dev sh -c 'touch /tmp/admin.sqlite && php artisan migrate --force && exec php artisan serve --no-reload --host=0.0.0.0 --port=8000')
trap 'docker stop -t 1 "$container" >/dev/null' EXIT
curl --retry 12 --retry-delay 1 --retry-all-errors -fs http://127.0.0.1:8104/fffzzz/administration >/dev/null
npm run e2e -- admin.spec.js --grep "first login" --output=test-results/admin

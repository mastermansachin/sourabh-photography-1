#!/usr/bin/env bash
# Builds the zip to upload to Hostinger. Only files changed since the last marked deployment are included.
#
#   deploy/update.sh                build release/update.zip
#   deploy/update.sh mark           AFTER the zip is live and /ops/deploy has run: record this build as deployed
#   FULL=1 deploy/update.sh         include every file (use this if you lost track of what is live)
#   SKIP_BUILD=1 deploy/update.sh   reuse release/saurabh-app from the previous run
#
# Zip layout, extracted inside public_html:
#   index.php, .htaccess, build/**, images/** ...   the contents of public/ with deploy/public_html/index.php
#   saurabh-app/**   the Laravel application, blocked from the web by both .htaccess files
#
# The zip never contains .env, stored data or cached config/routes. Migrations ship as files and run from /ops/deploy.
# deploy/deployed-manifest.txt (sha256 per file) records what the server has. Commit it after marking.
set -euo pipefail
cd "$(dirname "$0")/.."

MARK=deploy/deployed-manifest.txt
MANIFEST=release/manifest.txt # written only after a successful build, so a rejected one cannot be marked
BUILT=release/manifest.tmp
STAGE=release/stage
OUT=release/update
ZIP=release/update.zip

manifest_of() { # $1 = directory -> "sha256  ./path" lines
  ( cd "$1" && find . -type f -print0 | xargs -0 shasum -a 256 ) | LC_ALL=C sort
}
paths_of() { cut -c67- | LC_ALL=C sort; }
count() { grep -c . || true; }

case "${1:-}" in
  mark)
    [ -f "$MANIFEST" ] || { echo "No build to mark: run deploy/update.sh first."; exit 1; }
    cp "$MANIFEST" "$MARK"
    echo "Marked the build from $(date -r "$MANIFEST" '+%Y-%m-%d %H:%M') as deployed. Commit $MARK."
    exit 0
    ;;
  '') ;;
  *) echo "usage: deploy/update.sh [mark]"; exit 1 ;;
esac

if [ "${SKIP_BUILD:-0}" = 1 ]; then
  [ -f release/saurabh-app/vendor/autoload.php ] || { echo "Nothing to reuse: run without SKIP_BUILD."; exit 1; }
else
  scripts/package-release.sh
fi

echo "==> Staging"
rm -rf "$STAGE" "$OUT" "$ZIP" "$MANIFEST"
mkdir -p "$STAGE/saurabh-app" "$OUT/saurabh-app"
# From storage/ only the .gitignore placeholders ship: they create the folders on a first install.
rsync -a --exclude '/.env' --exclude '/public/' \
  --include '/storage/' --include '/storage/**/' --include '/storage/**.gitignore' --exclude '/storage/**' \
  release/saurabh-app/ "$STAGE/saurabh-app/"
rsync -a release/saurabh-app/public/ "$STAGE/"
cp deploy/public_html/index.php "$STAGE/index.php"
cp deploy/saurabh-app/.htaccess "$STAGE/saurabh-app/.htaccess"
grep -q '^    RewriteRule ^saurabh-app' "$STAGE/.htaccess" || { echo "ERROR: public/.htaccess no longer blocks saurabh-app/."; exit 1; }
manifest_of "$STAGE" > "$BUILT"

echo "==> Comparing with the last marked deployment"
DELETED=
if [ ! -s "$MARK" ]; then
  echo "    nothing marked yet: including every file"
  CHANGED=$(paths_of < "$BUILT")
else
  DELETED=$(LC_ALL=C comm -23 <(paths_of < "$MARK") <(paths_of < "$BUILT"))
  if [ "${FULL:-0}" = 1 ]; then
    CHANGED=$(paths_of < "$BUILT")
  else
    CHANGED=$(LC_ALL=C comm -13 "$MARK" "$BUILT" | paths_of)
  fi
fi

if [ -z "$CHANGED$DELETED" ]; then
  mv "$BUILT" "$MANIFEST"
  echo "Nothing changed since the last marked deployment."
  exit 0
fi

[ -z "$CHANGED" ] || printf '%s\n' "$CHANGED" | rsync -a --files-from=- "$STAGE/" "$OUT/"
# Always written, so extracting replaces the list left on the server by an earlier update.
printf '%s\n' "${DELETED:-(nothing to delete)}" | sed 's#^\./##' > "$OUT/saurabh-app/DELETED-FILES.txt"
CHANGED_COUNT=$(printf '%s' "$CHANGED" | count)
MIGRATIONS=$(printf '%s\n' "$CHANGED" | sed -n 's#^\./saurabh-app/\(database/migrations/.*\.php\)$#     \1#p')

cat > "$OUT/saurabh-app/UPDATE.txt" <<TXT
SAURABH PHOTOGRAPHY UPDATE, built $(date '+%Y-%m-%d %H:%M'), $CHANGED_COUNT file(s)

1. Back up: export the database in phpMyAdmin and download saurabh-app/.env.
2. hPanel > File Manager > open public_html.
   Upload update.zip there, extract it there with overwrite on, then delete the zip.
   First install only: delete default.php, then copy saurabh-app/.env.example to saurabh-app/.env and fill it in.
3. In saurabh-app/bootstrap/cache delete config.php, events.php and routes-v7.php if they exist.
4. Open https://YOUR-DOMAIN/ops/deploy and choose "Run migrations + refresh caches".
   Migrations in this zip (ones already run are skipped):
${MIGRATIONS:-     none, but still run it to refresh the caches}
5. $([ -n "$DELETED" ] && echo "Delete the files listed in saurabh-app/DELETED-FILES.txt from public_html." || echo "No files to delete.")
6. Check /up, the homepage and the contact form. https://YOUR-DOMAIN/saurabh-app/.env must answer 403.
7. On your machine: deploy/update.sh mark, then commit deploy/deployed-manifest.txt.
TXT

( cd "$OUT" && zip -qr ../update.zip . )
if unzip -Z1 "$ZIP" | grep -E '(^|/)\.env$|^saurabh-app/storage/.*[^/]$|bootstrap/cache/(config|events|routes-.*)\.php$|/sample/' | grep -v '/\.gitignore$'; then
  rm -f "$ZIP"
  echo "ERROR: the files above must never be deployed."
  exit 1
fi

mv "$BUILT" "$MANIFEST"
echo "Done: $ZIP ($(du -h "$ZIP" | cut -f1 | tr -d ' '), $CHANGED_COUNT files). Steps are in $OUT/saurabh-app/UPDATE.txt"
[ -z "$MIGRATIONS" ] || printf 'Migrations to run at /ops/deploy:\n%s\n' "$MIGRATIONS"
[ -z "$DELETED" ] || echo "Removed since the last deployment: $(printf '%s\n' "$DELETED" | count) file(s), see saurabh-app/DELETED-FILES.txt"
echo "Once it is live: deploy/update.sh mark"

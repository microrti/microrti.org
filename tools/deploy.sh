#!/bin/bash
# Publish microrti.org: copy the static site to the web server, then check the live site.
#   tools/deploy.sh            publish + check
#   tools/deploy.sh --dry-run  list what would be published
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"
# Where to publish is local knowledge, kept out of the repository: tools/deploy.env (ignored by git)
# sets HOST (ssh destination), DEST (directory served) and ORIGIN_IP (address of the web server, to
# compare what it serves with what the public address serves). See tools/deploy.env.example.
[ -f tools/deploy.env ] || { echo "error: tools/deploy.env is missing (copy tools/deploy.env.example)" >&2; exit 2; }
# shellcheck disable=SC1091
. tools/deploy.env
: "${HOST:?HOST is not set in tools/deploy.env}" "${DEST:?DEST is not set}" "${ORIGIN_IP:?ORIGIN_IP is not set}"

for path in index.html 404.html microrti.svg favicon.svg robots.txt; do test -s "site/$path"; done
if [ "${1:-}" = "--dry-run" ]; then (cd site && find . -type f | sort); echo "dry run: not published"; exit 0; fi

echo "== publish to $HOST:$DEST"
COPYFILE_DISABLE=1 tar --no-mac-metadata --no-xattrs -C site -czf - . \
  | ssh -o BatchMode=yes "$HOST" "set -eu
      exec 9>'$DEST.deploy.lock'
      flock -x 9
      staging=\$(mktemp -d '$DEST.staging.XXXXXX')
      trap 'rm -rf -- \"\$staging\"' EXIT
      tar --no-same-owner -C \"\$staging\" -xzf -
      for path in index.html 404.html; do test -s \"\$staging/\$path\"; done
      chmod -R a+rX \"\$staging\"
      if [ -d '$DEST' ]; then
          rm -rf -- '$DEST.prev'
          mv -T --exchange --no-copy -- \"\$staging\" '$DEST'
          trap - EXIT
          mv -T -- \"\$staging\" '$DEST.prev'
      else
          mv -T -- \"\$staging\" '$DEST'
          trap - EXIT
      fi"

echo "== check live site"
want=$(shasum -a 256 site/index.html | cut -c1-16)
fail=0
for path in / /microrti.svg /robots.txt /no-such-page/; do
  code=$(curl -sS -m 20 -o /dev/null -w '%{http_code}' "https://microrti.org$path" || true)
  expect=200; [ "$path" = /no-such-page/ ] && expect=404
  printf '%-20s %s\n' "$path" "$code"
  [ "$code" = "$expect" ] || fail=1
done
origin=$(curl -sS -m 20 --resolve microrti.org:443:$ORIGIN_IP https://microrti.org/ | shasum -a 256 | cut -c1-16 || true)
public=$(curl -sS -m 20 https://microrti.org/ | shasum -a 256 | cut -c1-16 || true)
echo "index.html sha256: local $want, origin $origin, via Cloudflare $public"
[ "$want" = "$origin" ] && [ "$want" = "$public" ] || fail=1
[ $fail = 0 ] && echo "deploy OK" || { echo "deploy check FAILED"; exit 1; }

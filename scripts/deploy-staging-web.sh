#!/usr/bin/env bash
# Manual web-only staging deploy. Run `aws login` first. CI normally does this on merge to main.
set -euo pipefail
export PATH="/opt/homebrew/opt/node@24/bin:$PATH"
cd "$(dirname "$0")/.."
BUCKET=soberwayoflife-staging-site-569366760310
DIST=EGKECDZ2FU7YK
FN=swoli-staging-web
pnpm build
pnpm bundle
aws lambda update-function-code --function-name "$FN" --zip-file fileb://apps/web/dist/web.zip >/dev/null
aws lambda wait function-updated --function-name "$FN"
aws s3 sync apps/web/dist/client/_astro "s3://$BUCKET/_astro" --cache-control "public,max-age=31536000,immutable" --delete
aws s3 sync apps/web/dist/client "s3://$BUCKET" --exclude "_astro/*" --cache-control "no-cache" --delete
aws cloudfront create-invalidation --distribution-id "$DIST" --paths "/*" >/dev/null
echo deployed

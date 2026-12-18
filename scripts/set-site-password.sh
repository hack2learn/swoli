#!/usr/bin/env bash
# Sets the HTTP Basic Auth credential for staging.soberwayoflife.org or (until launch) soberwayoflife.org.
# The credential is stored only in the CloudFront KeyValueStore; it is never in git or OpenTofu state.
#
# Usage:
#   scripts/set-site-password.sh <staging|prod> [username] [--generate]
# Without --generate the password is read from a hidden prompt.
set -euo pipefail

usage="Usage: scripts/set-site-password.sh <staging|prod> [username] [--generate]"
env="${1:-}"
case "$env" in
  staging | prod) shift ;;
  *)
    echo "$usage" >&2
    exit 1
    ;;
esac

user="swoli"
generate=false
for arg in "$@"; do
  case "$arg" in
    --generate) generate=true ;;
    *) user="$arg" ;;
  esac
done

root="$(cd "$(dirname "$0")/.." && pwd)"
kvs_arn="$(cd "$root/infra/envs/$env" && tofu output -raw key_value_store_arn)"

if $generate; then
  password="$(openssl rand -hex 16)"
else
  read -r -s -p "New $env password: " password
  echo
fi

value="Basic $(printf '%s:%s' "$user" "$password" | base64)"
etag="$(aws cloudfront-keyvaluestore describe-key-value-store --kvs-arn "$kvs_arn" --query ETag --output text)"
aws cloudfront-keyvaluestore put-key --kvs-arn "$kvs_arn" --key auth --value "$value" --if-match "$etag" >/dev/null

echo "Site credential updated for $env."
if $generate; then
  echo "Username: $user"
  echo "Password: $password"
  echo "Save it in your password manager; it is not stored anywhere else."
fi

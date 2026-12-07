#!/usr/bin/env bash
# Sets the HTTP Basic Auth credential for staging.soberwayoflife.org.
# The credential is stored only in the CloudFront KeyValueStore; it is never in git or OpenTofu state.
#
# Usage:
#   scripts/set-staging-password.sh [username] [--generate]
# Without --generate the password is read from a hidden prompt.
set -euo pipefail

user="swoli"
generate=false
for arg in "$@"; do
  case "$arg" in
    --generate) generate=true ;;
    *) user="$arg" ;;
  esac
done

root="$(cd "$(dirname "$0")/.." && pwd)"
kvs_arn="$(cd "$root/infra/envs/staging" && tofu output -raw key_value_store_arn)"

if $generate; then
  password="$(openssl rand -hex 16)"
else
  read -r -s -p "New staging password: " password
  echo
fi

value="Basic $(printf '%s:%s' "$user" "$password" | base64)"
etag="$(aws cloudfront-keyvaluestore describe-key-value-store --kvs-arn "$kvs_arn" --query ETag --output text)"
aws cloudfront-keyvaluestore put-key --kvs-arn "$kvs_arn" --key auth --value "$value" --if-match "$etag" >/dev/null

echo "Staging credential updated."
if $generate; then
  echo "Username: $user"
  echo "Password: $password"
  echo "Save it in your password manager; it is not stored anywhere else."
fi

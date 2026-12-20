#!/bin/sh
# Arm's Length release gate for Bitbucket Pipelines.
# Asks the paired Jira site for the independence verdict of the commit being deployed and
# stops the step unless every work item it ships is PASS. The commit's history goes with the
# request, so a change merged since the last allowed release cannot ride along unapproved.
#
# Repository variables: ARMS_LENGTH_URL (the endpoint shown in the Arm's Length settings in Jira)
# and ARMS_LENGTH_SECRET (secured; the pairing secret). Needs sh, curl, openssl and git.
set -eu

: "${ARMS_LENGTH_URL:?Set ARMS_LENGTH_URL to the endpoint shown in the Arms Length settings in Jira}"
: "${ARMS_LENGTH_SECRET:?Set ARMS_LENGTH_SECRET as a secured repository variable}"

environment="${1:-${BITBUCKET_DEPLOYMENT_ENVIRONMENT:-production}}"
repository="${BITBUCKET_REPO_FULL_NAME:-${BITBUCKET_WORKSPACE:-}/${BITBUCKET_REPO_SLUG:-}}"
case "$repository" in
  */*) [ "${repository%%/*}" ] && [ "${repository#*/}" ] || { echo "Set BITBUCKET_REPO_FULL_NAME to workspace/repository."; exit 1; } ;;
  *) echo "Set BITBUCKET_REPO_FULL_NAME to workspace/repository."; exit 1 ;;
esac
# Pipeline variables are data. Refuse characters that could change the JSON body.
case "$repository$environment${BITBUCKET_COMMIT:-}${BITBUCKET_BUILD_NUMBER:-}${BITBUCKET_STEP_TRIGGERER_UUID:-}" in
  *[!a-zA-Z0-9_./:{}-]*) echo "Invalid release gate input; release stopped."; exit 1 ;;
esac
commit="${BITBUCKET_COMMIT:?BITBUCKET_COMMIT is not set}"
# What this release carries: up to 500 commits with their parents, and the commits that revert another.
history="" reverts=""
if git rev-parse --git-dir >/dev/null 2>&1; then
  if [ "$(git rev-parse --is-shallow-repository 2>/dev/null)" = true ]; then git fetch --quiet --deepen=500 >/dev/null 2>&1 || true; fi
  history=$(git rev-list --parents -n 500 "$commit" 2>/dev/null | sed 's/.*/"&"/' | paste -sd, -) || history=""
  for c in $(git log -n 500 --grep='This reverts commit' --format=%H "$commit" 2>/dev/null); do
    for r in $(git show -s --format=%b "$c" | sed -n 's/.*This reverts commit \([0-9a-f]*\).*/\1/p'); do
      reverts="$reverts${reverts:+,}\"$c $r\""
    done
  done
fi
case "$history$reverts" in
  *[!0-9a-f\",\ ]*) echo "Invalid release history; release stopped."; exit 1 ;;
esac
body=$(printf '{"op":"deploy-gate","repo":"%s","commit":"%s","environment":"%s","build":"%s","triggeredBy":"%s","history":[%s],"reverts":[%s]}' \
  "$repository" "$commit" "$environment" \
  "${BITBUCKET_BUILD_NUMBER:-}" "${BITBUCKET_STEP_TRIGGERER_UUID:-}" "$history" "$reverts")
t=$(date +%s)
mac=$(printf '%s.%s' "$t" "$body" | openssl dgst -sha256 -hmac "$ARMS_LENGTH_SECRET" | sed 's/^.*= //')

response=$(curl -sS --max-time 60 -X POST "$ARMS_LENGTH_URL" \
  -H 'Content-Type: application/json' \
  -H "x-arms-length-signature: t=$t,v1=$mac" \
  --data "$body") || { echo "Arm's Length could not be reached; release stopped."; exit 1; }

# The verdict's own message is the first field after allow and verdict; work item messages follow it.
message=$(printf '%s' "$response" | sed -n 's/^{"allow":[a-z]*,"verdict":"[A-Z_]*","message":"\([^"]*\)".*/\1/p')
echo "${message:-$response}"
case "$response" in
  *'"allow":true'*) exit 0 ;;
  *) exit 1 ;;
esac

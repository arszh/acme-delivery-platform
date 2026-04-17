#!/usr/bin/env bash
set -euo pipefail

ENVIRONMENT="${1:-}"
TAG="${2:-}"
REPOSITORY="${3:-ghcr.io/acme-tickets/acme-tickets}"

if [[ -z "${ENVIRONMENT}" || -z "${TAG}" ]]; then
  echo "Usage: ./scripts/promote.sh <dev|stage|prod> <image-tag> [repository]" >&2
  exit 1
fi

node scripts/set-image-tag.mjs "${ENVIRONMENT}" "${REPOSITORY}" "${TAG}"

echo "Review and commit helm/app/values-${ENVIRONMENT}.yaml to let ArgoCD promote the release."

#!/usr/bin/env bash
set -euo pipefail

ENVIRONMENT="${1:-dev}"

case "${ENVIRONMENT}" in
  dev|stage|prod) ;;
  *)
    echo "ENV must be one of: dev, stage, prod" >&2
    exit 1
    ;;
esac

helm template "acme-tickets-${ENVIRONMENT}" ./helm/app \
  --namespace "acme-tickets-${ENVIRONMENT}" \
  --values ./helm/app/values.yaml \
  --values "./helm/app/values-${ENVIRONMENT}.yaml"

# acme-delivery-platform

## Overview

This repository owns the application delivery path for Acme Tickets. It contains a small HTTP service, Docker packaging, a GitHub Actions pipeline, the Helm chart used by Kubernetes, and the ArgoCD manifests that reconcile the service into EKS.

The delivery flow is:

```text
push -> GitHub Actions -> npm test -> docker build -> registry push -> GitOps values update -> ArgoCD sync
```

## Problem

A Kubernetes cluster is not a delivery platform by itself. The team needs a repeatable path from code to a running workload, with tests, image immutability, environment-specific configuration, and an auditable deployment record.

## Architecture

```mermaid
flowchart LR
  code[Application code] --> gha[GitHub Actions]
  gha --> test[npm test]
  test --> image[Docker image]
  image --> ghcr[GitHub Container Registry]
  gha --> values[Helm values-dev.yaml]
  values --> argo[ArgoCD]
  argo --> eks[EKS namespace]
```

The service is named `acme-tickets`. Environments deploy as:

- `acme-tickets-dev`
- `acme-tickets-stage`
- `acme-tickets-prod`

## Tech Stack

- Node.js 20 HTTP service
- Docker
- GitHub Actions
- GitHub Container Registry
- Helm
- ArgoCD
- EKS as the deployment target

## Repository Structure

```text
.github/workflows/
app/
docker/
helm/app/
argocd/
scripts/
```

## Local Development

Run the service tests:

```bash
make test
```

Build the container:

```bash
make docker-build IMAGE=acme-tickets:local
```

Run it locally:

```bash
make docker-run IMAGE=acme-tickets:local
```

Then check:

```bash
curl http://localhost:8080/healthz
curl http://localhost:8080/tickets
curl http://localhost:8080/metrics
```

Render the Helm chart:

```bash
make helm-template ENV=dev
```

## CI/CD Explanation

Pull requests run the Node.js tests. A push to `main` does three things:

1. Runs the same tests.
2. Builds and pushes `ghcr.io/{owner}/acme-tickets:sha-{commit}` and `:main`.
3. Updates `helm/app/values-dev.yaml` with the new immutable image tag and commits the change back to the repository.

ArgoCD watches the Helm chart path and applies the new desired state into the cluster.

Stage and prod promotion are explicit Git changes:

```bash
IMAGE_TAG="sha-$(git rev-parse HEAD)"
make promote ENV=stage TAG="$IMAGE_TAG"
make promote ENV=prod TAG="$IMAGE_TAG"
```

Commit the changed values file after review. ArgoCD will reconcile the target environment from Git.

## ArgoCD Setup

Apply the project and one or more application manifests after ArgoCD is installed:

```bash
kubectl apply -f argocd/projects/acme-platform.yaml
kubectl apply -f argocd/applications/acme-tickets-dev.yaml
kubectl apply -f argocd/applications/acme-tickets-stage.yaml
kubectl apply -f argocd/applications/acme-tickets-prod.yaml
```

Each application points at the Helm chart in this repository and uses the environment-specific values file.

## Versioning Strategy

The pipeline uses immutable commit SHA tags for deploys. The `main` tag exists for quick inspection, but ArgoCD should run SHA tags so the cluster state can be tied back to a Git commit.

This keeps rollback simple: revert the values change or promote a previous SHA tag.

## Trade-offs

The sample service is intentionally small, but it is a real runnable service with tests, health checks, readiness checks, and Prometheus metrics. The pipeline uses GitHub Container Registry to avoid requiring AWS credentials in the delivery repo. In a company setup, the same pattern could push to ECR using GitHub OIDC and an AWS IAM role.

Ingress is disabled by default because the AWS Load Balancer Controller and DNS are platform choices. The chart includes ALB-compatible annotations so it can be enabled when those pieces exist.

## Future Improvements

- Add GitHub OIDC and publish images to Amazon ECR.
- Add signed images with cosign.
- Add SBOM generation and vulnerability scanning.
- Add Argo Rollouts for canary releases.
- Add release notes generated from merged pull requests.

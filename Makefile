ENV ?= dev
IMAGE ?= acme-tickets:local

.PHONY: test docker-build docker-run helm-template promote

test:
	cd app && npm test

docker-build:
	docker build -f docker/Dockerfile -t $(IMAGE) .

docker-run:
	docker run --rm -p 8080:8080 -e ACME_ENV=local $(IMAGE)

helm-template:
	./scripts/render-helm.sh $(ENV)

promote:
	@test -n "$(TAG)"
	./scripts/promote.sh $(ENV) $(TAG)

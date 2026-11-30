# SnipScale - Cloud-Native URL Shortener (DevOps & DevSecOps Showcase)

A production-grade URL shortener engineered to demonstrate end-to-end Cloud Architecture, DevOps automation, DevSecOps pipelines, and Kubernetes orchestration on AWS.

**Status:** Phase 1 complete. Tagged as `v0.1-local`.

**Repo:** `snipscale`

# This is a test.

## Current Status

**Phase 1 is done.**

What is working in `v0.1-local`:
- Next.js frontend and REST API communicate with CORS enabled
- Full CRD operations complete: Create, Read / List, Delete, plus HTTP 302 redirect
- Works two ways: `docker compose up --build`, or `cd` into each service and run `npm run dev`
- Frontend: `http://localhost:3000`
- API Health Check: `http://localhost:8000/health`

## Architecture Evolution

This repository evolves incrementally across infrastructure phases and AWS / CNCF certification milestones (tracked via Git tags):

- [x] **Phase 1 (`v0.1-local`):** Next.js frontend, REST API, and MongoDB orchestrated via Docker Compose. **Done.**
- [ ] **Phase 2 (`v0.2-ci-ecr`):** Multi-stage Docker builds pushed to AWS ECR via GitHub Actions.
- [ ] **Phase 3 (`v0.3-tf-fargate`):** Infrastructure provisioned with Terraform on AWS ECS Fargate behind an ALB.
- [ ] **Phase 4 (`v0.4-microservices`):** Decoupled Analytics Service using AWS SQS and ElastiCache Redis.
- [ ] **Phase 5 (`v0.5-devsecops`):** Shift-left security with Trivy scanning, AWS Secrets Manager, and GitHub OIDC.
- [ ] **Phase 6 (`v0.6-eks-obs`):** Migration to Amazon EKS with Prometheus and Grafana observability.

## Repository Structure

| Directory | Purpose | Status |
| :--- | :--- | :--- |
| `apps/frontend` | Next.js web interface for generating short links and viewing stats | Implemented in Phase 1 |
| `apps/redirect-service` | High-throughput API handling URL creation and HTTP 302 redirects | Implemented in Phase 1 |
| `apps/analytics-service` | Asynchronous worker processing click events from SQS | Planned for Phase 4 |
| `infra/terraform` | Modular Infrastructure as Code (VPC, ECS, Database, SQS, EKS) | Planned for Phase 3 |
| `infra/k8s` | Kubernetes manifests, NetworkPolicies, and Ingress configs | Planned for Phase 6 |
| `.github/workflows` | Automated CI/CD pipelines, Trivy security gates, and OIDC auth | Planned for Phase 2 |

## Local Quickstart (Phase 1)

### Option A: Docker Compose (recommended)

1. **Clone the repository:**

   ```bash
   git clone https://github.com/DeepakPun/snipscale.git
   cd snipscale
   ```

2. **Set up environment variables:**

   ```bash
   cp apps/redirect-service/.env.example apps/redirect-service/.env
   ```

   If the frontend has its own `.env.example`, copy that too.

3. **Start the local stack:**

   ```bash
   docker compose up --build
   ```

4. **Access the application:**
   - Frontend: `http://localhost:3000`
   - API Health Check: `http://localhost:8000/health`

### Option B: Run each service with npm

Use this if you want faster iteration without rebuilding containers:

```bash
# Terminal 1: API
cd apps/redirect-service
npm install
npm run dev

# Terminal 2: Frontend
cd apps/frontend
npm install
npm run dev
```

MongoDB should be running via Compose (`docker compose up mongo` or `docker compose up -d mongo`) or your local MongoDB instance, depending on your `.env` config.

## API Reference (Phase 1)

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/health` | API health check |
| `POST` | `/api/v1/urls` | Create a short link |
| `GET` | `/api/v1/urls` | List short links |
| `GET` | `/:code` | Redirect to original URL with HTTP 302 |
| `DELETE` | `/api/v1/urls/:id` | Delete a short link |

Exact route shapes may vary by implementation. Keep this table in sync with `apps/redirect-service` routes.

## Architecture Diagrams

(Add your Excalidraw / Eraser.io diagram exports here after completing each phase)

- Phase 1: Compose diagram - Frontend, API, MongoDB

## Architectural Decision Records (ADRs)

- **Why Compose first?** Started with Docker Compose to prove FE to BE communication, CORS, and CRD flows locally before adding any AWS cost or complexity.
- **Why MongoDB for Phase 1?** Used MongoDB for flexible URL documents and fast iteration in Phase 1. Database choice for Phase 3 on AWS will be revisited in a dedicated ADR (DocumentDB vs. self-managed MongoDB vs. managed alternative).
- **Why ECS Fargate before EKS?** Started with Fargate to establish fast, serverless container orchestration and master Terraform networking before introducing Kubernetes control-plane complexity and costs.
- **Why SQS for Analytics?** Decoupling click-tracking from the redirect path ensures database writes for analytics never add latency to user redirects.

## Tags and Checkpoints

- `v0.1-local` - Phase 1 complete: local Compose stack with working FE, API, MongoDB, CORS, and CRD.

Create the tag after Phase 1 is verified:

```bash
git tag -a v0.1-local -m "Phase 1: Next.js frontend, redirect-service API, MongoDB, Docker Compose"
git push origin main
git push origin v0.1-local
```

## Next Up: Phase 2 (`v0.2-ci-ecr`)

- Multi-stage Dockerfiles for frontend and redirect-service
- `.dockerignore` to keep images small
- GitHub Actions workflow that builds and pushes to ECR on push to main
- No Terraform yet, just CI + ECR

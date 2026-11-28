# Cloud-Native URL Shortener (DevOps & DevSecOps Showcase)

A production-grade URL shortener engineered to demonstrate end-to-end Cloud Architecture, DevOps automation, DevSecOps pipelines, and Kubernetes orchestration on AWS.

## Architecture Evolution
This repository evolves incrementally across infrastructure phases and AWS/CNCF certification milestones (tracked via Git tags):

- **Phase 1 (`v0.1-local`):** Next.js frontend, REST API, and PostgreSQL orchestrated via Docker Compose.
- **Phase 2 (`v0.2-ci-ecr`):** Multi-stage Docker builds pushed to AWS ECR via GitHub Actions.
- **Phase 3 (`v0.3-tf-fargate`):** Infrastructure provisioned with Terraform on AWS ECS Fargate behind an ALB.
- **Phase 4 (`v0.4-microservices`):** Decoupled Analytics Service using AWS SQS and ElastiCache Redis.
- **Phase 5 (`v0.5-devsecops`):** Shift-left security with Trivy scanning, AWS Secrets Manager, and GitHub OIDC.
- **Phase 6 (`v0.6-eks-obs`):** Migration to Amazon EKS with Prometheus & Grafana observability.

---

## Repository Structure

| Directory | Purpose |
| :--- | :--- |
| `apps/frontend` | Next.js web interface for generating short links and viewing stats |
| `apps/redirect-service` | High-throughput API handling URL creation and HTTP 302 redirects |
| `apps/analytics-service` | Asynchronous worker processing click events from SQS |
| `infra/terraform` | Modular Infrastructure as Code (VPC, ECS, RDS, SQS, EKS) |
| `infra/k8s` | Kubernetes manifests, NetworkPolicies, and Ingress configs |
| `.github/workflows` | Automated CI/CD pipelines, Trivy security gates, and OIDC auth |

---

## Local Quickstart (Phase 1)

1. **Clone the repository:**
   ```bash
   git clone https://github.com<your-username>/cloud-url-shortener.git
   cd cloud-url-shortener
   ```

2. **Set up environment variables:**
   ```bash
   cp apps/redirect-service/.env.example apps/redirect-service/.env
   ```

3. **Start the local stack:**
   ```bash
   docker compose up --build
   ```

4. **Access the application:**
   - Frontend: `http://localhost:3000`
   - API Health Check: `http://localhost:8000/health`

---

## Architecture Diagrams
*(Add your Excalidraw / Eraser.io diagram exports here after completing each phase)*

## Architectural Decision Records (ADRs)
- **Why ECS Fargate before EKS?** Started with Fargate to establish fast, serverless container orchestration and master Terraform networking before introducing Kubernetes control-plane complexity and costs.
- **Why SQS for Analytics?** Decoupling click-tracking from the redirect path ensures database writes for analytics never add latency to user redirects.

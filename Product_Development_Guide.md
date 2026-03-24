# Product Development Guide — Idea to Production

> Reference document for AI-assisted product development. Follow each phase sequentially.

---

## Table of Contents

1. [Phase 0: Idea Validation](#phase-0-idea-validation)
2. [Phase 1: Requirements & PRD](#phase-1-requirements--prd)
3. [Phase 2: Research & Competitor Analysis](#phase-2-research--competitor-analysis)
4. [Phase 3: System Design & Architecture](#phase-3-system-design--architecture)
5. [Phase 4: UI/UX Design](#phase-4-uiux-design)
6. [Phase 5: Development](#phase-5-development)
7. [Phase 6: Testing & Debugging](#phase-6-testing--debugging)
8. [Phase 7: Deployment](#phase-7-deployment)
9. [Phase 8: Monitoring & Observability](#phase-8-monitoring--observability)
10. [Phase 9: Iteration & Growth](#phase-9-iteration--growth)
11. [MVP vs Production](#mvp-vs-production)
12. [Tools & Technologies](#tools--technologies)
13. [AI Usage Cheat Sheet](#ai-usage-cheat-sheet)

---

## Phase 0: Idea Validation

**Timeline:** Week 1

### What to Do

- Talk to 10-20 potential users (interviews, surveys)
- Define the core problem in one sentence
- Check if existing solutions exist and why yours is better
- Estimate market size roughly

### Deliverables

- [ ] Problem statement (1-2 sentences)
- [ ] Target user persona (who exactly is this for)
- [ ] Value proposition (why would someone switch to your product)

### Roles

- Founder / Product Manager

### Common Mistakes

- Building before talking to users
- Falling in love with the solution instead of the problem
- Assuming you are the user

### AI Prompts to Use

```
"I want to build [X]. Act as a product strategist. Help me identify:
(1) who the target user is,
(2) what problem this solves,
(3) existing competitors and their weaknesses,
(4) why someone would switch to my product."
```

```
"Generate 15 user interview questions to validate whether [problem]
is real and worth solving."
```

---

## Phase 1: Requirements & PRD

**Timeline:** Week 1-2

### What to Do

- Write a Product Requirements Document (PRD)
- Define user stories: "As a [user], I want to [action] so that [benefit]"
- Prioritize features into MVP vs Later
- Define success metrics (KPIs)

### Deliverables

- [ ] PRD document
- [ ] User stories (prioritized backlog)
- [ ] Feature priority matrix (MoSCoW: Must / Should / Could / Won't)

### Roles

- Product Manager, Stakeholders

### Common Mistakes

- Writing vague requirements ("the app should be fast")
- Including too many features in MVP
- Skipping edge cases

### AI Prompts to Use

```
"I'm building [product]. Write a detailed PRD including: overview, goals,
target users, user stories, feature list with priority (MVP vs later),
success metrics, and constraints."
```

```
"Convert these features into user stories in the format:
As a [role], I want [feature] so that [benefit].
Features: [list them]"
```

---

## Phase 2: Research & Competitor Analysis

**Timeline:** Week 2

### What to Do

- Analyze 5-10 competitors (features, pricing, reviews, weaknesses)
- Research tech stack options
- Identify regulatory/compliance needs (GDPR, etc.)
- Study monetization models

### Deliverables

- [ ] Competitor analysis matrix (spreadsheet)
- [ ] Tech stack recommendation
- [ ] Risk register

### Roles

- Product Manager, Tech Lead

### AI Prompts to Use

```
"Analyze these competitors for [product category]: [list names].
Compare them on: features, pricing, target audience, strengths,
weaknesses, and gaps I can exploit."
```

```
"I'm choosing between [Tech A] vs [Tech B] for [use case].
Compare them on: scalability, learning curve, ecosystem, cost,
and hiring availability. Recommend one with justification."
```

---

## Phase 3: System Design & Architecture

**Timeline:** Week 2-3

### What to Do

- Choose architecture pattern (monolith for MVP, microservices later)
- Design database schema
- Define API contracts
- Plan authentication/authorization
- Draw system architecture diagram
- Choose cloud provider and services

### Deliverables

- [ ] Architecture diagram (high-level)
- [ ] Database schema (ER diagram)
- [ ] API specification (OpenAPI/Swagger)
- [ ] Tech stack decision document

### Roles

- Tech Lead, Backend Engineer, DevOps

### Common Mistakes

- Over-engineering for MVP (don't build for 1M users on day 1)
- Choosing trendy tech over proven tech
- No API versioning strategy
- Ignoring security from the start

### Reference Architecture for MVP

```
           ┌─────────────┐
           │   Frontend   │  (React / Next.js)
           └──────┬───────┘
                  │ HTTPS
           ┌──────┴───────┐
           │   Backend API │  (Node.js/Express or FastAPI)
           └──────┬───────┘
                  │
        ┌─────────┼─────────┐
        │         │         │
   ┌────┴───┐ ┌──┴───┐ ┌───┴────┐
   │Postgres│ │Redis │ │S3/Blob │
   │  (DB)  │ │(Cache)│ │(Files) │
   └────────┘ └──────┘ └────────┘
```

### AI Prompts to Use

```
"I'm building [product] with these features: [list].
Design the system architecture. Include: frontend, backend, database,
caching, file storage, authentication, and third-party integrations.
Draw an ASCII diagram. Recommend specific technologies with justification."
```

```
"Design a PostgreSQL database schema for [product]. Include tables,
columns, data types, relationships, indexes, and constraints.
Output as SQL CREATE statements."
```

```
"Write an OpenAPI 3.0 spec for these endpoints: [list features].
Include request/response schemas, authentication, error responses,
and pagination."
```

---

## Phase 4: UI/UX Design

**Timeline:** Week 3-4

### What to Do

1. User flow diagrams — map every screen and transition
2. Wireframes (lo-fi) — rough layout, no colors
3. Design system — colors, fonts, spacing, components
4. High-fidelity mockups — pixel-perfect screens
5. Clickable prototype — interactive demo for user testing

### Deliverables

- [ ] User flow diagram
- [ ] Wireframes (Figma / Excalidraw)
- [ ] Design system / style guide
- [ ] Hi-fi mockups
- [ ] Prototype link

### Roles

- UI/UX Designer, Product Manager

### Common Mistakes

- Designing without user flows first
- Inconsistent spacing/typography
- Ignoring mobile responsiveness
- Not testing with real users before coding

### Design Tools

| Purpose             | Tool                          |
|---------------------|-------------------------------|
| Wireframes/Mockups  | **Figma** (free tier)         |
| Quick diagrams      | Excalidraw, draw.io           |
| Design system       | Figma components / Storybook  |
| User testing        | Maze, UserTesting             |
| Icons               | Lucide, Heroicons, Phosphor   |

### AI Prompts to Use

```
"Generate a detailed user flow for [feature]. Show each screen,
user actions, decision points, error states, and success states."
```

```
"I'm designing [screen]. Suggest the layout, key components,
and UX best practices. What information hierarchy should I follow?"
```

---

## Phase 5: Development

**Timeline:** Week 4-10

### 5A. Project Setup (Day 1-2)

```
your-product/
├── frontend/
│   ├── src/
│   │   ├── components/    # Reusable UI components
│   │   ├── pages/         # Route-based pages
│   │   ├── hooks/         # Custom React hooks
│   │   ├── services/      # API call functions
│   │   ├── store/         # State management
│   │   └── utils/         # Helper functions
│   ├── public/
│   ├── package.json
│   └── .env.local
├── backend/
│   ├── src/
│   │   ├── routes/        # API route handlers
│   │   ├── controllers/   # Business logic
│   │   ├── models/        # Database models
│   │   ├── middleware/     # Auth, validation, error handling
│   │   ├── services/      # External service integrations
│   │   └── utils/
│   ├── tests/
│   ├── package.json
│   └── .env
├── database/
│   └── migrations/        # Schema version control
├── docker-compose.yml
├── .github/
│   └── workflows/         # CI/CD pipelines
└── README.md
```

#### Setup Checklist

- [ ] Git repo initialized with `.gitignore`
- [ ] Linter + formatter configured (ESLint + Prettier / Ruff)
- [ ] Environment variables structured (`.env.example`)
- [ ] Docker Compose for local dev (app + DB + Redis)
- [ ] CI pipeline stub (GitHub Actions)

### 5B. Backend Development (Week 4-6)

**Order of implementation:**

1. Database setup + migrations
2. Authentication (JWT + refresh tokens or OAuth)
3. Core CRUD APIs for main entities
4. Business logic layer
5. Input validation + error handling
6. File upload handling
7. Email/notification service
8. Rate limiting + security headers

#### AI Prompts for Backend

```
"Write a [Node.js Express / FastAPI] REST API for [resource].
Include: model definition, CRUD routes, input validation, error handling,
authentication middleware, and pagination. Use [PostgreSQL/MongoDB].
Follow production best practices."
```

```
"Write a database migration to create these tables: [describe schema].
Include indexes for common queries, foreign keys, and constraints."
```

```
"Review this API code for security vulnerabilities, performance issues,
and best practice violations: [paste code]"
```

### 5C. Frontend Development (Week 5-8)

**Order of implementation:**

1. Design system / component library setup
2. Routing + layout structure
3. Authentication flow (login, register, password reset)
4. Core feature pages (connected to real APIs)
5. Form handling + validation
6. Error states, loading states, empty states
7. Responsive design pass
8. Accessibility pass

#### AI Prompts for Frontend

```
"Build a React component for [describe UI]. Use TypeScript, Tailwind CSS.
Include: props interface, loading state, error state, empty state,
and responsive design. Make it accessible."
```

```
"Write a custom React hook `useAuth` that handles: login, logout,
token refresh, and protected route logic."
```

### 5D. Development Best Practices

| Practice            | What to Do                                             |
|---------------------|--------------------------------------------------------|
| **Git workflow**    | Feature branches → PR → Code review → Merge to `main` |
| **Commits**         | Conventional: `feat:`, `fix:`, `refactor:`, `docs:`   |
| **Branch naming**   | `feat/user-auth`, `fix/login-redirect`                 |
| **Code review**     | Every PR reviewed before merge                         |
| **Environments**    | `dev` → `staging` → `production`                       |

#### AI Prompt for Code Review

```
"Review this pull request for: bugs, security issues, performance
problems, code style, and suggest improvements. Here's the diff: [paste]"
```

---

## Phase 6: Testing & Debugging

**Timeline:** Ongoing + Week 8-9

### Types of Testing (Priority Order for MVP)

| Type                  | What It Tests               | Tool                     |
|-----------------------|-----------------------------|--------------------------|
| **Unit tests**        | Individual functions        | Jest, Pytest, Vitest     |
| **Integration tests** | API endpoints end-to-end    | Supertest, httpx         |
| **E2E tests**         | Full user flows in browser  | Playwright, Cypress      |
| **Manual QA**         | Edge cases, UX issues       | Human testing            |

### Minimum Testing for MVP

- Unit tests for business logic (calculations, data transformations)
- Integration tests for every API endpoint
- E2E tests for critical flows (signup, core feature, payment)

### Common Mistakes

- Zero tests
- Testing trivial getters/setters instead of business logic
- Not testing error paths
- Flaky tests

### AI Prompts to Use

```
"Write unit tests for this function using [Jest/Pytest].
Cover: happy path, edge cases, error cases, and boundary conditions.
[paste function]"
```

```
"I'm getting this error: [paste error + stack trace + relevant code].
Explain: (1) what's causing it, (2) how to fix it,
(3) how to prevent it in the future."
```

```
"Write a Playwright E2E test for this user flow:
user signs up → verifies email → creates first [resource] →
sees it in dashboard."
```

---

## Phase 7: Deployment

**Timeline:** Week 9-10

### Infrastructure Options

#### Option A: PaaS (Recommended for MVP)

| Component     | Service                                  | Cost         |
|---------------|------------------------------------------|--------------|
| Frontend      | Vercel or Netlify                        | Free tier    |
| Backend       | Railway, Render, or Fly.io              | $5-20/mo     |
| Database      | Supabase or Neon (managed Postgres)     | Free tier    |
| File Storage  | Cloudflare R2 or AWS S3                 | Pay per use  |
| Domain        | Namecheap or Cloudflare                 | $10-15/yr    |
| DNS + CDN     | Cloudflare                              | Free         |

#### Option B: Cloud Provider (More Control)

| Component     | Service                                  |
|---------------|------------------------------------------|
| Frontend      | AWS S3 + CloudFront / Azure Static Apps  |
| Backend       | AWS ECS or Azure App Service             |
| Database      | AWS RDS / Azure Postgres                 |
| Containers    | Docker                                   |
| IaC           | Terraform or Pulumi                      |

### CI/CD Pipeline Structure

```yaml
# .github/workflows/deploy.yml
on:
  push:
    branches: [main]

jobs:
  test:
    - Run linter
    - Run unit tests
    - Run integration tests

  build:
    - Build Docker image
    - Push to container registry

  deploy-staging:
    - Deploy to staging
    - Run E2E tests against staging

  deploy-production:
    - Manual approval gate
    - Deploy to production
    - Run smoke tests
    - Notify team
```

### Deployment Checklist

- [ ] HTTPS everywhere (SSL certificate)
- [ ] Environment variables secured (not in code)
- [ ] Database backups automated (daily)
- [ ] Error tracking setup (Sentry)
- [ ] Logging configured (structured JSON logs)
- [ ] Health check endpoint (`/api/health`)
- [ ] Rate limiting on APIs
- [ ] CORS configured correctly
- [ ] Security headers (Helmet.js / middleware)
- [ ] Domain + DNS configured

### AI Prompts to Use

```
"Write a GitHub Actions CI/CD pipeline for my [Node.js/Python] app.
Steps: lint, test, build Docker image, deploy to [Railway/AWS].
Include staging and production environments."
```

```
"Write a Dockerfile for my [framework] app. Optimize for small image
size and fast builds. Include health check."
```

```
"Write a docker-compose.yml for local development with:
[app], PostgreSQL, Redis, and [any other services]."
```

---

## Phase 8: Monitoring & Observability

**Timeline:** Post-Launch

### What to Monitor

| Category        | What                    | Tool                        |
|-----------------|-------------------------|-----------------------------|
| **Errors**      | Exceptions, crashes     | **Sentry** (free tier)      |
| **Uptime**      | Is the site up?         | **BetterUptime**, UptimeRobot |
| **Performance** | Response times          | Sentry Performance          |
| **Analytics**   | User behavior           | **PostHog** (open source)   |
| **Logs**        | Application logs        | Grafana + Loki              |
| **Alerts**      | Incident notification   | Slack webhooks              |

### Minimum for MVP

- Sentry (errors)
- UptimeRobot (uptime)
- PostHog (analytics)

### AI Prompts to Use

```
"I'm seeing this error pattern in production logs: [paste].
Analyze the root cause and suggest a fix."
```

```
"My API endpoint [X] has p95 latency of 2s.
Here's the code and query. Identify bottlenecks and optimize."
```

---

## Phase 9: Iteration & Growth

**Timeline:** Ongoing

### Build-Measure-Learn Loop

```
  ┌──────────┐
  │  BUILD   │ ← Ship smallest possible feature
  └────┬─────┘
       │
  ┌────▼─────┐
  │ MEASURE  │ ← Track metrics (usage, retention, feedback)
  └────┬─────┘
       │
  ┌────▼─────┐
  │  LEARN   │ ← Decide: double down, pivot, or kill
  └────┬─────┘
       │
       └──→ Back to BUILD
```

### Post-Launch Priorities (In Order)

1. Fix critical bugs (first 48 hours)
2. Collect user feedback (surveys, interviews, support tickets)
3. Analyze usage data (what features are actually used?)
4. Prioritize next sprint based on data, not gut feeling
5. Improve performance and reliability
6. Add features users actually request

---

## MVP vs Production

### What to Build in MVP

| Category     | MVP                             | Skip for Now                     |
|--------------|---------------------------------|----------------------------------|
| **Auth**     | Email + password login          | OAuth, SSO, 2FA                  |
| **UI**       | Functional, clean, mobile-ok    | Animations, dark mode, themes    |
| **Features** | Core 2-3 features               | Nice-to-haves, admin dashboards  |
| **Payments** | Stripe Checkout (hosted page)   | Custom billing portal            |
| **Email**    | Transactional only              | Marketing emails, newsletters    |
| **Search**   | Simple SQL LIKE queries         | Elasticsearch, faceted search    |
| **Files**    | Basic upload to S3              | Image optimization, video proc   |
| **Infra**    | Single server, managed DB       | K8s, multi-region, auto-scaling  |
| **Testing**  | Integration tests, critical E2E | 100% coverage, perf tests        |
| **Docs**     | README + API basics             | Full dev docs, user guides       |

### Scaling Roadmap

```
Phase 1: MVP Launch (0-1K users)
  → Monolith, single server, managed DB

Phase 2: Growth (1K-10K users)
  → Add caching (Redis)
  → Add CDN for static assets
  → Database read replicas
  → Background job queue (BullMQ / Celery)

Phase 3: Scale (10K-100K users)
  → Horizontal scaling (multiple servers + load balancer)
  → Database optimization (indexes, query tuning)
  → Message queues for async processing
  → Consider splitting into services

Phase 4: Large Scale (100K+ users)
  → Microservices where needed
  → Multi-region deployment
  → Advanced caching strategies
  → Dedicated teams per service
```

---

## Tools & Technologies

| Category             | Recommended                   | Alternative                    |
|----------------------|-------------------------------|--------------------------------|
| **Design**           | Figma                         | Penpot (open source)           |
| **Frontend**         | Next.js (React)               | Nuxt (Vue), SvelteKit          |
| **Backend**          | Node.js + Express / FastAPI   | Django, Go + Gin               |
| **Database**         | PostgreSQL                    | MongoDB (document-oriented)    |
| **ORM**              | Prisma (JS) / SQLAlchemy (Py) | Drizzle, TypeORM               |
| **Auth**             | NextAuth / Lucia / Firebase   | Auth0, Clerk                   |
| **Cache**            | Redis                         | Memcached                      |
| **File Storage**     | AWS S3 / Cloudflare R2        | Azure Blob, GCS                |
| **Hosting (FE)**     | Vercel                        | Netlify, Cloudflare Pages      |
| **Hosting (BE)**     | Railway / Render              | Fly.io, AWS ECS                |
| **DB Hosting**       | Supabase / Neon               | PlanetScale, AWS RDS           |
| **CI/CD**            | GitHub Actions                | GitLab CI, CircleCI            |
| **Error Tracking**   | Sentry                        | Bugsnag                        |
| **Analytics**        | PostHog                       | Mixpanel, Amplitude            |
| **Monitoring**       | UptimeRobot + Grafana         | Datadog, New Relic             |
| **Payments**         | Stripe                        | Razorpay (India), Paddle       |
| **Email**            | Resend / Postmark             | SendGrid, AWS SES              |
| **Version Control**  | GitHub                        | GitLab                         |
| **Project Mgmt**     | Linear                        | Jira, Notion                   |
| **Communication**    | Slack / Discord               | Teams                          |

---

## AI Usage Cheat Sheet

| Stage           | What to Ask AI                                         |
|-----------------|--------------------------------------------------------|
| Idea            | Validate problem, persona, market analysis             |
| Requirements    | Draft PRD, user stories, feature prioritization        |
| Architecture    | Design system, DB schema, API specs                    |
| UI/UX           | User flows, layout suggestions, accessibility audit    |
| Development     | Write code, implement features, write boilerplate      |
| Code Review     | Review PRs for bugs, security, performance             |
| Testing         | Generate test cases, write test code                   |
| Debugging       | Analyze errors, explain stack traces, suggest fixes    |
| Deployment      | Write CI/CD configs, Dockerfiles, infra-as-code        |
| Documentation   | API docs, README, user guides, architecture docs       |
| Optimization    | Profile slow code, optimize queries, caching strategy  |

### Key Principle

> Use AI for **drafting and acceleration**, but always **review and understand** what it produces. AI is your 10x-speed junior developer — fast but needs supervision.

---

## Realistic Workflow Timeline

```
Week 1:      Validate idea (talk to users, NOT code)
                ↓
Week 1-2:    Write PRD + user stories (use AI to draft)
                ↓
Week 2:      Research competitors + choose tech stack
                ↓
Week 2-3:    Design system architecture + DB schema
                ↓
Week 3-4:    Design UI in Figma (wireframes → mockups)
                ↓
Week 4:      Set up project (repo, CI, Docker, linter)
                ↓
Week 4-6:    Build backend (auth → core APIs → business logic)
                ↓
Week 5-8:    Build frontend (auth → core pages → polish)
                ↓
Week 8-9:    Testing + bug fixing
                ↓
Week 9-10:   Deploy to staging → test → deploy to production
                ↓
Week 10+:    Monitor, collect feedback, iterate
```

## Critical Things to Avoid

- ❌ Don't build a custom auth system — use proven libraries
- ❌ Don't optimize before you have users
- ❌ Don't use microservices for MVP — monolith first
- ❌ Don't skip version control
- ❌ Don't ignore security basics (SQL injection, XSS, auth bugs)
- ❌ Don't build in isolation — get feedback every 1-2 weeks
- ❌ Don't build features nobody asked for
- ❌ Don't chase perfection — ship, learn, improve

---

*This document is the reference guide for our product development process. Start at Phase 0 and work through each phase sequentially.*

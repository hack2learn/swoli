# Sober Way of Life: platform plan

Status: agreed. Phases 0 and 1 done, Phase 2 in progress (NA meetings, search and map done; AA and other fellowships next). Last updated 2026-12-07.

## Goals

A global, privacy-first recovery site at `soberwayoflife.org`:

- **Meeting Finder** (global, scraped and refreshed automatically)
- **Resources** (scraped and refreshed automatically)
- **Sober Activities** (global; created and edited by logged-in users, only by their creator)
- **Events** (created and edited by logged-in users)
- **Stories** (created and edited by logged-in users)
- **Coaching** (sponsor/sponsee tasks and chat; later phase; locked down)
- A **site-wide addiction filter**. Users set their addiction at sign-up and every page then loads content for it.
- Most content is public. Only editing and Coaching require login.
- **Anonymity must be guaranteed and secure.**
- Hand-written pages (About, guides, etc.) are edited through GitHub by the owner and collaborators.

## Decisions

| Topic            | Decision                                                                                                                                             |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Front end        | Astro + React (React only for interactive parts), TypeScript strict, pnpm workspace                                                                  |
| Hosting          | AWS-native, managed with OpenTofu                                                                                                                    |
| Database         | Small RDS PostgreSQL (`db.t4g.micro`) with PostGIS, in a private VPC, one instance per environment                                                   |
| Auth             | Amazon Cognito. Username plus passkey or password. No real name or email required                                                                    |
| Account recovery | 10 one-time recovery codes (stored hashed with argon2id) plus an optional, verified recovery email                                                   |
| Moderation       | A user's first 2 posts need moderator approval; after that they publish immediately. 3 reports from different users auto-hide content pending review |
| Staging          | `staging.soberwayoflife.org`, **password only**, `noindex`, its own AWS resources and data                                                           |
| Maps             | MapLibre with self-hosted PMTiles on S3, no third-party map provider                                                                                 |
| Geocoding        | Amazon Location Service                                                                                                                              |
| Scrapers         | Lambdas triggered by EventBridge Scheduler                                                                                                           |
| Email            | Amazon SES from `no-reply@soberwayoflife.org`                                                                                                        |

## Architecture

```
Browser -> CloudFront (+ WAF on prod) --+-- static assets, images -> S3
                                        +-- pages and /api/*     -> Lambda (Astro SSR + API)
                                                                      |-> Cognito
                                                                      |-> RDS PostgreSQL + PostGIS (private VPC)
                                                                      +-> S3 (user uploads, EXIF stripped)

EventBridge Scheduler -> scraper Lambdas -> RDS
```

- Lambdas that need the database run inside the VPC.
- Outbound internet from the VPC goes through a small **fck-nat** instance (about $3/month) rather than a NAT gateway (about $32/month). S3 traffic uses a free gateway endpoint.
- The database password is managed by RDS in Secrets Manager and is never in code.
- RDS Proxy is not needed at launch traffic; add it if connection counts become a problem.

## Anonymity and security rules

- Sign-up needs only a username and a passkey or password. No real name, no required email.
- Users are told up front that without recovery codes or an email, a lost account cannot be recovered.
- The addiction preference is health data. For visitors who are not signed in it lives only in their browser. For signed-in users it is stored server-side, encrypted, never shown publicly and never logged.
- Profiles show a handle only. There is no user directory. Authors can post as "Anonymous".
- "Near me" sends only a coarse location (about 1 km). It is never stored or logged.
- Uploaded photos have EXIF/GPS data stripped server-side.
- No third-party trackers. If analytics are added later they will be privacy-friendly and aggregate.
- Application logs do not store IP addresses. WAF rate limiting uses them only transiently.
- Sessions use httpOnly, Secure, SameSite cookies, with CSRF protection on every state-changing request.
- The API checks `creator_id` on every edit or delete. Moderators can hide content. Everything user-created has a Report button.
- Account deletion removes the account and the addiction preference. The user chooses whether their content is deleted or kept as "Anonymous". Users can export their data.
- Staging and prod never share user data.

## Data model (simplified)

- `addictions`: small list (alcohol, narcotics, gambling, food, sex/love, nicotine, codependency, general, ...). Every content type is tagged many-to-many.
- `meetings`: name, fellowship, PostGIS location, online URL, schedule plus timezone, source, source_id, last_seen
- `resources`: title, url, summary, source, type, last_seen
- `activities`: title, description, location, start/recurrence, creator_id, status
- `events`: title, description, location or online, start/end plus timezone, creator_id, status
- `stories`: title, Markdown body, creator_id, show-as-anonymous, status
- `users`: cognito_sub, handle, encrypted addiction preference, approved_post_count
- `reports` and a moderation audit log
- Later: `coaching_pairs`, `tasks`, `messages`

Times are stored with their timezone and displayed in the visitor's local time. Distances follow the visitor's locale. The site is built so other languages can be added later.

Scraped content records its source and last-seen date, so items that disappear from the source are removed.

Scraper sources, each to be checked for terms of use before use: Meeting Guide JSON feeds (many AA intergroups), BMLT servers (NA worldwide), SMART Recovery, Recovery Dharma, GA, and curated RSS/public sources for resources. Prefer official feeds over HTML scraping.

## Repo layout (target)

```
swoli/
  infra/
    bootstrap/        state bucket
    global/           domain registration
    github-oidc/      IAM roles for GitHub Actions
    modules/site/     bucket, CDN, cert, DNS, edge function (reused by prod and staging)
    envs/prod/        soberwayoflife.org (placeholder until launch)
    envs/staging/     staging.soberwayoflife.org
  apps/web/           Astro + React
  packages/db/        schema and migrations
  packages/scrapers/  one module per source
  placeholder/        the "Stay Tuned" page that prod serves today
  docs/plan.md        this file
  .github/workflows/
```

Hand-edited pages stay as Markdown/MDX in the repo. User-created and scraped content lives in the database.

## CI/CD

| Trigger          | Action                                                                     |
| ---------------- | -------------------------------------------------------------------------- |
| Pull request     | Install, lint, type-check, build; post `tofu plan` as a comment. No deploy |
| Merge to `main`  | Build and deploy to staging                                                |
| Manual "promote" | Deploy the same build to prod                                              |
| Infra changes    | `apply` stays manual for now                                               |

GitHub authenticates to AWS with OIDC. No AWS keys are stored in GitHub. The repo is public, so the deploy role trusts only `refs/heads/main` of this repo.

## Phases

**Phase 0: Foundation** (done)

1. Local tools: Node 22 LTS and pnpm.
2. Restructure infra into `infra/`. Prod and the domain keep their state through `tofu state mv`. Before applying, the plan must show no resources created or destroyed.
3. Staging environment: certificate, bucket, CloudFront, DNS, password (kept in a CloudFront KeyValueStore, set by script and never in git or state), `noindex`.
4. GitHub OIDC roles and workflows.
5. pnpm workspace and an Astro skeleton, deployed to staging by CI.

**Phase 1: App skeleton** (done): layout and brand design (colors from the banner), header with addiction selector, Home/About/404, VPC and RDS, migrations, addiction list, SSR Lambda.

**Phase 2: Meeting Finder and Resources** (meeting finder for NA is built; more fellowships and Resources next): first scrapers, PostGIS "near me" and place search, map plus list, filters (day, time, online/in-person, fellowship, addiction), resources list.

**Phase 3: Accounts and user content**: Cognito anonymous sign-up, recovery codes and optional email, profile and addiction preference, create/edit/delete for Activities, Events and Stories, image uploads, reporting and moderation tools, WAF on prod.

**Phase 4: Launch**: privacy policy, terms, accessibility and performance passes, prod deployment replacing "Stay Tuned".

**Phase 5: Coaching**: sponsor/sponsee pairing, tasks, real-time chat (end-to-end encryption to be decided).

## Rough monthly cost

- Staging: about $18 (RDS cannot scale to zero; it can be stopped when idle).
- Prod at launch: about $30-40 including WAF; grows with traffic.
- Before Phase 1 resources exist, staging is close to $0.

## Open items

- Verify the terms of use for every scraper source.
- Move SES out of sandbox for prod (one-time AWS request).
- Decide on end-to-end encryption for Coaching chat.
- Optional: a portrait version of the banner for upright phones.

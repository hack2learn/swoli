# Sober Way of Life: platform plan

Status: agreed. Phases 0, 1 and 2 done: the Meeting Finder (NA, AA, 20 more fellowships, friends and family), Help now and a curated Resources library are built. Phase 2.5 (a curated, public Sober Activities guide) is done for New York City. Phase 3 (accounts and user content) is next. Last updated 2026-12-10.

## Goals

A global, privacy-first recovery site at `soberwayoflife.org`:

- **Meeting Finder** (global, scraped and refreshed automatically)
- **Help now** (an always-visible header button: emergency numbers and helplines for the visitor's country, overdose guidance, quick exit)
- **Resources** (a curated, reviewed library of helplines, recovery reading, daily readings, tools and guides)
- **Sober Activities** (a curated, public guide by city, seeded by the site from official sources and reviewed through pull requests; from Phase 3, logged-in users can also add their own and edit only what they created)
- **Events** (created and edited by logged-in users)
- **Stories** (created and edited by logged-in users)
- **Coaching** (sponsor/sponsee tasks and chat; later phase; locked down)
- A **site-wide addiction filter**. Users set their addiction at sign-up and every page then loads content for it.
- Most content is public. Only editing and Coaching require login.
- **Anonymity must be guaranteed and secure.**
- Hand-written pages (About, guides, etc.) are edited through GitHub by the owner and collaborators.

## Decisions

| Topic            | Decision                                                                                                                                                 |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Front end        | Astro + React (React only for interactive parts), TypeScript strict, pnpm workspace                                                                      |
| Hosting          | AWS-native, managed with OpenTofu                                                                                                                        |
| Database         | Small RDS PostgreSQL (`db.t4g.micro`) with PostGIS, in a private VPC, one instance per environment                                                       |
| Auth             | Amazon Cognito. Username plus passkey or password. No real name or email required                                                                        |
| Account recovery | 10 one-time recovery codes (stored hashed with argon2id) plus an optional, verified recovery email                                                       |
| Moderation       | A user's first 2 posts need moderator approval; after that they publish immediately. 3 reports from different users auto-hide content pending review     |
| Staging          | `staging.soberwayoflife.org`, **password only**, `noindex`, its own AWS resources and data                                                               |
| Maps             | MapLibre with tiles, styles and fonts from Amazon Location Service (Standard style, sparse points of interest); no other map provider                    |
| Geocoding        | Amazon Location Service                                                                                                                                  |
| Scrapers         | Lambdas triggered by EventBridge Scheduler                                                                                                               |
| Email            | Amazon SES from `no-reply@soberwayoflife.org`                                                                                                            |
| Resources        | Curated data files in `packages/resources`, reviewed through pull requests, each with a "last verified" date. Not scraped, because wrong help is harmful |
| Help now         | Header button and page. Country from `?country=`, then a cookie the visitor sets, then the region in the browser language. Never location or IP          |
| Linking          | We link to publishers' own free or store pages and never copy copyrighted text. No affiliate links, no paid-referral call centres, no commercial apps    |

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
- `resources`: kept as typed data files in `packages/resources` (not the database): name, organisation, origin (fellowship, government, non-profit, university or independent), url, summary and note in each language, countries, languages, topics, audience, access (free, paid, audio, sign language, app), contact buttons, `verified` date
- `activities`: seeded, site-owned entries stay as typed data files in `packages/resources` (not the database): city, name, organisation and type (non-profit, government, community or commercial), category (active, social, culture, outdoors, volunteering), summary and optional note in each language, address or "where" line, neighbourhood, borough, optional coordinates for the map pin, price (free, a rough amount or "varies"), audience, organiser URL, source and `verified` date. From Phase 3, user-added activities add title, description, location, start/recurrence, creator_id and status, with the same categories
- `events`: title, description, location or online, start/end plus timezone, creator_id, status
- `stories`: title, Markdown body, creator_id, show-as-anonymous, status
- `users`: cognito_sub, handle, encrypted addiction preference, approved_post_count
- `reports` and a moderation audit log
- Later: `coaching_pairs`, `tasks`, `messages`

Times are stored with their timezone and displayed in the visitor's local time. Distances follow the visitor's locale. The site is built so other languages can be added later.

Scraped content records its source and last-seen date, so items that disappear from the source are removed.

Scraper sources, each to be checked for terms of use before use: Meeting Guide JSON feeds (many AA intergroups), BMLT servers (NA worldwide), SMART Recovery, Recovery Dharma, GA, and public-domain sources for resources (MedlinePlus, SAMHSA, NIDA, NIAAA, CDC). The big helpline directories (Find A Helpline, 211) do not allow reuse, so we link to them. Prefer official feeds over HTML scraping.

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

1. Local tools: Node 24 LTS and pnpm (the Lambdas run `nodejs24.x`).
2. Restructure infra into `infra/`. Prod and the domain keep their state through `tofu state mv`. Before applying, the plan must show no resources created or destroyed.
3. Staging environment: certificate, bucket, CloudFront, DNS, password (kept in a CloudFront KeyValueStore, set by script and never in git or state), `noindex`.
4. GitHub OIDC roles and workflows.
5. pnpm workspace and an Astro skeleton, deployed to staging by CI.

**Phase 1: App skeleton** (done): layout and brand design (colors from the banner), header with addiction selector, Home/About/404, VPC and RDS, migrations, addiction list, SSR Lambda.

**Phase 2: Meeting Finder and Resources** (done)

- Meeting Finder: PostGIS "near me" and place search, map plus list, filters (day, time, online or in person, topic, language, who it is for, welcoming labels), paging, AA and 20 more fellowships through Reachout, NA through BMLT, friends and family fellowships. Staging keeps a small test sample (50 per alcohol or narcotics fellowship, 25 per other).
- Help now: header button on every page (also on phones) and a page with the emergency number for the visitor's country, crisis and addiction helplines, CDC-based overdose guidance, a worldwide directory fallback and a quick exit button.
- Resources: about 100 entries in English and Spanish across helplines, treatment finders, support programmes, the recovery reading library (Big Book, Twelve and Twelve, NA, Al-Anon and other fellowship literature, Hazelden as "Independent"), daily readings, tools, guides and harm reduction. The Resources page is a set of category cards (like the home page) with one page per category (`/resources/helplines`, `/resources/daily` and so on), filters for country, language and who it is for, and the site-wide topic filter.
- Today's reading: one short passage a day from the book Recovery Dharma (CC BY-NC-SA 4.0, 40 passages in English and Spanish, quoted word for word) is shown in full on the home page and the Resources pages. AA's Daily Reflections, NA's Just for Today and Spiritual Principle a Day, and Hazelden's Thought for the Day stay as links: AA World Services and NA World Services do not allow their daily readings to be reprinted on other websites, and Hazelden declined our request for permission, so its reading stays a link and is not to be reprinted or requested again.
- Weekly link check (GitHub Actions) that opens an issue for broken links and entries not re-verified in 180 days.
- Display: header menu for light, dark or match-the-device theme and a red-green color-blind palette (blue and orange), saved in a cookie; every color is a variable in one file (`themes.ts`) with automatic WCAG AA contrast tests in all four combinations; also honors increase-contrast, reduce-motion and forced-colors; the map uses its dark style.
- Health information: 31 MedlinePlus topics (US National Library of Medicine, public domain) in English and Spanish, imported by the importer Lambda into the `health_topics` table (daily in production, weekly on staging), cleaned against an allowlist of tags, and shown at `/resources/health` and `/resources/health/<slug>` with "Courtesy of MedlinePlus from the National Library of Medicine", a link to the original and the refresh date. Topics are matched to site topics by a reviewed list (`packages/resources/src/health-topics.ts`); nine wellbeing topics (mental health, stress, sleep, depression and others) appear under every topic. Nothing is ever deleted, so a failed download keeps the last copy. Visitors' browsers never contact MedlinePlus.
- Coping skills and therapy (`bb103fb`): reviewed guides to coping skills and types of therapy, in English and Spanish, at `/resources/coping`, linked from the Resources pages.
- Text size (`fea21a9`): a Display menu choice for default, large or larger text, saved in a cookie and applied to the root font size so everything scales; phones also follow the system text size on touch devices. No text is smaller than 14px on phones and nothing overflows at 200%.

**Phase 2.5: Sober Activities guide, starting with New York City** (done)

- A public, curated guide at `/activities`, open to everyone without an account. It starts with a world view (a map of covered cities, each with its activity count) and a city view (map plus cards) at `/activities/new-york`.
- New York City is seeded with 31 entries across five categories: Active (The Phoenix NYC, Sober Active NYC, NYC Parks free fitness, Bryant Park yoga), Social (Bigvision Community, Sober & Curious NY, The Maze, Daybreaker, Reprieve, Next Step/CHASI, Brooklyn Community Recovery Center), Culture (eleven individual museums in all five boroughs: the Met, AMNH, MoMA, the Whitney, the Guggenheim, MCNY, Brooklyn Museum, Queens Museum, MoMA PS1, the Bronx Museum and the Staten Island Museum; plus the city free-museum list, NYPL, Brooklyn and Queens libraries and SummerStage), Outdoors (Central Park and Prospect Park) and Volunteering (New York Cares, NYC Service).
- Filters for category, cost, borough and neighbourhood, plus search. Museums that ask for a suggested contribution show "Pay what you wish" and stay out of the Free filter, because they are not always free. Every filter lives in the address, so a filtered view can be shared and the back button works.
- Cards show the organiser and its type, a plain-language summary, where it is, the price (Free, Pay what you wish, an approximate amount such as `≈ $49/month`, From $25, or Price varies), audience labels, an optional note and the date the entry was last checked. Every card links to the organiser's own page with `rel="noopener noreferrer"`; we never copy their text or take bookings.
- Commercial venues are allowed, because they are often the only alcohol-free social spaces in a city. They are always labelled **Commercial**, never given paid placement, and carry no affiliate links. Prices are approximate and shown with that caveat.
- No live event ingestion in this phase: entries point at organisers and their official calendars. Activity URLs are included in the weekly link check.
- The map uses Amazon Location Service (Standard style, `poi-density=VerySparse`, dark style in dark mode). City pins show the number of activities; city pins open pop-ups with links to the cards.
- "Use my location" runs entirely in the browser, sends nothing to the server, and only suggests the nearest covered city. Searches, coordinates and country are never logged.
- The site's own entries are reviewed through pull requests, like Resources. In Phase 3, logged-in people can add activities and edit only their own; the public list stays open to everyone.
- Conditions for a growing guide: re-check venue, price and link at least every six months (the weekly link check reminds us); only add an entry when the organiser's own page confirms it; do not add an activity that centres on drinking or serves alcohol as its main purpose.

**Phase 3: Accounts and user content**: our own sign-in pages on Cognito Essentials (passkeys plus passwords, username only, no email), recovery codes (10, stored as argon2id hashes) plus an optional verified email, a session cookie backed by a database table with CSRF protection, a profile with the addiction preference stored encrypted, then Stories, Events and Activities (Events and Activities reuse the place search and map), photo uploads with EXIF/GPS removed, reports and moderation (first 2 posts approved, 3 reports hide), an invisible proof-of-work puzzle plus rate limits against sign-up bots, WAF on prod, data export and account deletion. Ask AWS to raise the Lambda concurrency limit (10) first.

**Phase 4: Launch**: privacy policy, terms, accessibility and performance passes, prod deployment replacing "Stay Tuned".

**Phase 5: Coaching**: sponsor/sponsee pairing, tasks, real-time chat (end-to-end encryption to be decided).

**Later: treatment finder** using the FindTreatment.gov API (US). It needs an access request with our server addresses, so it is its own phase. Until then Resources link to FindTreatment.gov.

## Rough monthly cost

- Staging: about $18 (RDS cannot scale to zero; it can be stopped when idle).
- Prod at launch: about $30-40 including WAF; grows with traffic.
- Before Phase 1 resources exist, staging is close to $0.

## Open items

- Verify the terms of use for every scraper source.
- Resources: re-verify every entry against its official page at least twice a year; the weekly link check reminds us. Add more countries' helplines (France, Italy, Portugal, Argentina, Colombia, Chile and others) and more languages.
- Hazelden declined permission to reprint _Twenty-Four Hours a Day_, so its reading stays a link; do not reprint it or request permission again. The Recovery Dharma passages are licensed non-commercially (CC BY-NC-SA 4.0): if the site ever carries ads or charges for anything, replace or relicense them first.
- Activities: re-check venue, price and link every six months, and add more cities as they are checked. Decide the rule for user-added activities that promote a commercial venue (label it **Commercial**, no paid placement, no affiliate links) before Phase 3 opens them up. Have the Spanish entries reviewed by a native speaker.
- Activities: consider live calendars only if an organiser offers a feed whose terms allow reuse; until then, link to their page.
- Help now: send the visitor's country from CloudFront (`CloudFront-Viewer-Country`) instead of guessing from the browser language. It needs a custom origin request policy that still leaves out the Host header, so it is an infrastructure change to test first.
- Move SES out of sandbox for prod (one-time AWS request).
- Decide on end-to-end encryption for Coaching chat.
- Optional: a portrait version of the banner for upright phones.

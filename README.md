# swoli

Sober Way of Life (`soberwayoflife.org`). See [docs/plan.md](docs/plan.md) for the full plan.

## Layout

| Path                 | Purpose                                                                                  |
| -------------------- | ---------------------------------------------------------------------------------------- |
| `infra/bootstrap`    | S3 bucket that stores all OpenTofu state (applied once)                                  |
| `infra/global`       | Domain registration in Route 53                                                          |
| `infra/modules/site` | Reusable static site: private S3 bucket, CloudFront, ACM certificate, DNS, edge function |
| `infra/envs/prod`    | `soberwayoflife.org` (password protected, `noindex` until launch)                        |
| `infra/envs/staging` | `staging.soberwayoflife.org` (password protected, `noindex`)                             |

State lives in `s3://swoli-tofu-state-569366760310`, one key per root.

## Working with infrastructure

Each directory under `infra/` (except `modules/`) is its own OpenTofu root:

```sh
cd infra/envs/prod      # or staging, global
tofu init
tofu plan
tofu apply
```

`infra/global` needs your contact details: copy `terraform.tfvars.example` to `terraform.tfvars` (gitignored) and fill it in. Registration contact details are never committed.

After registering the domain, confirm the ICANN verification email within 15 days or the domain may be suspended.

## Working on the website

Requires Node 24 and pnpm (`brew install node@24 && corepack enable`). Node 24 is also what the Lambda functions run (`nodejs24.x`).

```sh
pnpm install
pnpm dev        # local dev server (no database needed; uses the built-in addiction list)
pnpm check      # type check
pnpm test
pnpm lint
pnpm build
```

## Staging and production

`https://staging.soberwayoflife.org` is password protected and not indexed by search engines. Merging to `main` deploys it automatically (`.github/workflows/deploy-staging.yml`).

`https://soberwayoflife.org` is deployed by hand: run the "Deploy production" workflow (`gh workflow run deploy-prod.yml`, optionally `-f ref=<commit on main>`) and approve it in the Actions tab. Both use `.github/workflows/deploy.yml`, with the variables of the GitHub environment (`staging` or `production`). Until launch, production is password protected and `noindex` too; launching is setting `public = true` in `infra/envs/prod/main.tf` and applying it.

To set or rotate a password: `scripts/set-site-password.sh <staging|prod> swoli --generate`. The password lives only in a CloudFront KeyValueStore, never in git or OpenTofu state.

A deploy runs database migrations (a Lambda inside the VPC), the meeting importer's code, the web Lambda, static files to S3, and a CDN cache clear. Infrastructure changes (anything under `infra/`: settings, schedules, permissions) are not part of it; apply them by hand with `tofu apply` in `infra/envs/staging` or `infra/envs/prod`. Production's alarm address goes in `infra/envs/prod/terraform.tfvars` (see `terraform.tfvars.example`).

## Help now and Resources

`packages/resources` holds the data for the **Help now** page and the **Resources** library as typed files (`src/data/*.ts`), not in the database, so every change is reviewed in a pull request and nothing unchecked goes live. Emergency numbers are in `src/emergency.ts`; the overdose guidance (based on the CDC and SAMHSA, public domain) is in `src/overdose.ts`.

- **Adding or changing an entry:** edit the file for its kind (`helplines.ts`, `programs.ts`, `library.ts`, `tools.ts`). Write the summary and note in English and Spanish (a test requires every language the site offers), give contact buttons as `tel:`/`sms:`/`https:` links, and set `verified` to the day you checked the official page. `pnpm --filter @swoli/resources test` checks the data.
- **What goes in:** services run by governments, non-profits, universities or the fellowships themselves. Never paid referral lines, commercial apps or affiliate links. We link to a publisher's own free or store page and never copy its text, because almost all recovery literature is copyrighted. Fellowship literature is labelled "Fellowship"; anything else, like Hazelden's meditation books, is "Independent".
- **Links:** `pnpm --filter @swoli/resources check-links` checks every link. A weekly GitHub Action (`check-links.yml`) does the same and opens an issue for broken links or entries not re-verified in 180 days. Sites that refuse scripts show as "blocked": open them in a browser.
- **Country on Help now:** from `?country=XX`, then a cookie the visitor sets with the menu, then the region in the browser's language (`es-MX` gives Mexico). We never use IP address or location. A visitor can pick "Another country" to see worldwide directories. The **Resources** page does not guess: it starts on the United States (`DEFAULT_RESOURCE_COUNTRY` in `apps/web/src/lib/resource-view.ts`) until the visitor picks a country with its menu (or on Help now), and then remembers that choice. "Another country" there lists only the worldwide entries and "Everywhere" lists all of them.
- **Today's reading:** `src/data/passages.ts` holds 40 short passages from the book _Recovery Dharma_ (English second edition and the Spanish translation), shown in full one a day (by UTC date). The book is under CC BY-NC-SA 4.0, so every passage must be copied word for word, credited, and linked to the licence, the collection stays under the same licence, and the site must stay non-commercial. Add a passage only by copying it exactly from the book and checking that the English and Spanish say the same thing; the two editions are different drafts, so wording can differ a little. AA, NA and Hazelden readings are links only, because they do not allow reprinting; Hazelden declined permission, so do not reprint its reading or ask again.
- **Pages:** `/resources` shows the categories as cards; `/resources/<slug>` lists one category. The categories are in `apps/web/src/lib/resource-categories.ts`, and a test checks that every kind of entry belongs to exactly one.
- **Adding a country:** add its emergency number to `src/emergency.ts` and its helplines to `src/data/helplines.ts`. A test fails if a country has helplines but no emergency number.

## Display: dark mode and color-blind palette

The header has a **Display** menu: theme (match my device, light or dark) and a color-blind friendly palette (for red-green color blindness, green and red become blue and orange). "Match my device" follows the system setting; the site also follows "increase contrast" and "reduce motion", and leaves the colors to Windows in forced-colors (high contrast) mode. The choice is saved in a `swoli_display` cookie (`dark`, `light`, `cb`, or `dark,cb`), written into the page by the server so there is no flash of the wrong theme and it works without scripts.

**Text size.** The Display menu also has Text size (Default, Large about 115%, Larger about 130%; saved as `large` or `larger` in the same cookie and written as `data-text` on `<html>`). Phone defaults are unchanged (16px base); `--min-text` is 0 but can raise the smallest sizes, which go through `max(Xrem, var(--min-text))`. On touch devices the page follows the iOS Text Size setting (`font: -apple-system-body`); Android follows the browser font size. The map scales its pins and clusters with the text.

- **Colors live in one place:** `apps/web/src/lib/themes.ts`. Every color is a CSS variable defined there for light, dark, color-blind (over each) and increased contrast, and `themeCss()` writes the stylesheet. **`global.css` must never contain a color of its own**: use a variable, and if you need a new color add it to `LIGHT` and `DARK` (and to the color-blind sets if it is a green or a red).
- **Checks:** `themes.test.ts` tests that every text and background pair reaches WCAG AA (4.5:1) in all four combinations, that every variable the site uses is defined, and that `global.css` has no raw colors.
- **Not by color alone:** the current page in chips and paging has a check mark or underline, map pins have a ring (and in the color-blind palette the searched place is larger), and labels carry text.
- **Logo:** dark pages use `logo-dark-320.webp` (white figure), light pages `logo-320.webp`. When the visitor follows the system, both are in a `<picture>` and the browser downloads the one that matches; an explicit choice sends just one. The color-blind palette does not change the logo. The full-size transparent source of the dark logo is `apps/web/design/logo-dark-background.png` (kept out of `public/` so it is not deployed); to regenerate the small file: `sharp("design/logo-dark-background.png").resize(320).webp({quality: 88, alphaQuality: 95})`.
- **Map:** the Amazon Location map uses its dark style (`color-scheme=Dark`) when the page is dark, and the pins read their colors from the theme variables.

## Coping skills and therapy

`/resources/coping` has guides written for this site (cravings, HALT, triggers, saying no, holidays, routines, relationships, supporting someone) and short descriptions of common therapies (CBT, DBT, motivational interviewing, EMDR, family therapy, medication-assisted treatment), each linking to a trusted source. Both are in `packages/resources/src/coping.ts`, in English and Spanish. Guides are general information, not medical advice, and each page points to Help now.

- **Review before publishing:** a guide has `reviewed: false` until a person has read and approved it. Unreviewed guides show (marked "Draft") only on staging and localhost (`showDrafts` in `apps/web/src/lib/coping.ts`); the public site shows only reviewed ones. Set `reviewed: true` to publish. The Spanish needs a native-speaker check too.
- **Therapies:** described in our own words, never copied; add a `url`, `source` and `verified` date.
- Related MedlinePlus topics (anxiety, panic disorder, PTSD, bereavement, exercise, stress, sleep, depression) are under Health information.

## Sober Activities

`/activities` is a public, curated guide to sober things to do, open to everyone without an account. It starts with a world view (a map of covered cities, each with its count) and a city page (`/activities/new-york`) with a map, cards and filters for category, cost, borough and neighbourhood. New York City is the first city: 31 entries across active, social, culture, outdoors and volunteering, including eleven individual museums in all five boroughs.

- **Where the data lives:** `packages/resources/src/activities.ts`, as typed entries reviewed through pull requests, like Resources. Each has a city, name, organisation and type (`nonprofit`, `government`, `community` or `commercial`), category, English and Spanish summary, an address or a "where" line, neighbourhood, borough, optional coordinates for the map pin, price (free, pay what you wish, a rough amount or "varies"), audience labels, the organiser's URL, source and a `verified` date. `pnpm --filter @swoli/resources test` checks it.
- **Adding an entry:** find the organiser's own page, confirm it is running and what it costs, then copy the shape of an existing entry. Write the summary and note yourself; never copy the organiser's text. Set `verified` to the day you checked. Add coordinates from the same page or a geocoder if it has one fixed home; otherwise give a `where` line and set `citywide: true`.
- **What goes in:** free and low-cost things run by governments, libraries, parks, non-profits and community groups, plus **commercial** venues that are genuinely alcohol-free (they are always labelled "Commercial"). Prices are approximate and shown with that caveat. **No paid placement and no affiliate links.** Do not add a venue whose main purpose is serving alcohol.
- **What does not:** live event feeds. Entries link to the organiser's own calendar. Activity URLs are in the weekly link check (`check-links.yml`), and an entry not re-verified in 180 days comes up in the issue, so prices and venues get checked at least twice a year.
- **Map:** MapLibre with Amazon Location (Standard style, sparse POIs). World pins show the activity count and open the city; city pins open a pop-up linking to the card. The dark style follows the page theme, and pins scale with the text size.
- **Location:** "Use my location" runs in the browser only, sends nothing to the server, and just offers the nearest covered city. Searches, coordinates and country are never logged.
- **Adding a city:** add an `ActivityCity` to `ACTIVITY_CITIES` and its entries to `ACTIVITIES`. The world map and city cards pick it up automatically. Check each entry and give the city a `verified` date.
- **Phase 3:** logged-in people will be able to add their own activities and edit only theirs. The public list stays open to everyone.

### Events

Dated events (holiday meeting marathons and sober New Year's Eve parties) live in `packages/resources/src/events.ts`, not in `activities.ts`. They are listed on `/events` and in the app under Meetings, and each hides after its `end`. Parties also show on their city's activities page. Installed apps receive new events through content updates after a web deploy.

## Health information (MedlinePlus)

The **Health information** pages show plain-language summaries from [MedlinePlus](https://medlineplus.gov) (US National Library of Medicine, public domain) in English and Spanish. The list of topics, with their English and Spanish MedlinePlus ids and the site topics they belong to, is `packages/resources/src/health-topics.ts`.

- **How it updates:** the importer Lambda reads MedlinePlus's [daily XML file](https://medlineplus.gov/xml.html) when its event names the source (`{"sources":["medlineplus"]}`), cleans each summary with `sanitizeHtml` (a short allowlist of tags, https links only, `rel="noopener noreferrer"`) and upserts it into `health_topics`. A topic whose Spanish twin has changed, or that is missing, keeps its last good copy; nothing is ever deleted. The schedule is `health_import_schedule` in OpenTofu (daily by default, weekly on staging). Run it by hand with `aws lambda invoke --function-name swoli-staging-importer --payload '{"sources":["medlineplus"]}' out.json`.
- **Adding a topic:** find the English topic and its `language-mapped-topic` id in the XML file, add a line to `health-topics.ts`, and run the importer.
- **Credit:** every page shows "Courtesy of MedlinePlus from the National Library of Medicine", links to the original page and shows the refresh date. Do not add the NLM logo or suggest that NLM endorses the site.

## Database

PostgreSQL 17 + PostGIS on RDS, reachable only from inside the VPC. The website connects as the limited `app` role with short-lived IAM tokens, so there is no database password in the web function. Schema changes:

```sh
# edit packages/db/src/schema.ts, then
pnpm --filter @swoli/db generate   # creates a SQL migration in packages/db/drizzle
```

The migration runs automatically on deploy. New tables are read-only for the `app` role by default; a migration must grant write access explicitly.

## Languages

Every page lives under a language prefix (`/en/about`, `/es/about`). A visitor with no prefix (for example `/`) is redirected to their language: an explicit choice from the language menu (saved in a cookie) wins, then the browser's `Accept-Language`, then English.

To add a language:

1. Copy `apps/web/src/i18n/messages/en.ts` to `<code>.ts` and translate it. TypeScript and the tests fail if a string is missing.
2. Register it in `apps/web/src/i18n/locales.ts` (and in `apps/web/src/i18n/index.ts`). Set `dir: "rtl"` for right-to-left languages; the layout uses logical CSS properties so it flips correctly.

The Spanish translation is a draft and should be reviewed by a native speaker. Only the interface is translated; content that people write (stories, events) stays in the language it was written in.

## Meeting finder

- **Sources:**
  - _Narcotics Anonymous_ is read directly from every regional server in the BMLT project's server list. Korea's NA meetings are not there, so they are read from the public list at nakorea.org; their addresses are geocoded with OpenStreetMap Nominatim and shown as approximate.
  - _A.A. Korea_ meetings (Korean in-person and online from aakorea.org, plus English-speaking meetings from aainkorea.org) are a committed snapshot in `packages/scrapers/data/korea-aa.json`, because the site uses bot protection, so refreshing is a manual step. Refresh the Korean listings with `pnpm --filter @swoli/scrapers refresh:korea-aa` (it reads the pages through r.jina.ai and keeps the hand-maintained English listings); update the English ones by hand when their pages change.
  - _Friends and family_ fellowships (Al-Anon, Nar-Anon, Gam-Anon) are read from [Reachout](https://reachout.kurtrasmussen.com/api/v1/docs), a free API that compiles the fellowships' own public lists. Its terms ask us to credit Reachout and the original lists, which the About page and every meeting do.
  - The importer runs every 12 hours; the committed A.A. Korea snapshot changes only when it is refreshed.
- **Safety:** listings are cleaned (emails and phone numbers are removed from notes, control characters stripped, only real dial-in numbers accepted), meetings marked "temporarily closed" are skipped, and a source that fails or suddenly shrinks keeps its old listings. Server addresses must be plain https hostnames.
- **Labels:** each meeting shows its fellowship and the addiction topic it serves, and "friends & family" meetings are labelled and searched separately from meetings for people in recovery (`audience` on each fellowship in `packages/db/src/fellowships.ts`).
- **Run the importer by hand:** `aws lambda invoke --function-name swoli-staging-importer --invocation-type Event --payload '{}' out.json` (it takes several minutes). To read only some sources: `'{"sources":["reachout"],"fellowships":["AL-ANON"]}'`.
- **Test sample (staging):** staging keeps only a small test set instead of every meeting: up to 50 meetings for each alcohol or narcotics fellowship (AA, Al-Anon, NA, Nar-Anon, CA and so on) and 25 for each of the others, chosen near nine test cities (Berlin, New York, Chicago, Los Angeles, Mexico City, São Paulo, London, Sydney, Seoul) and about a fifth of them online. It is set by `import_cap_main` and `import_cap_other` in `infra/envs/staging/main.tf`; production leaves them unset and keeps everything. After changing the caps, run the importer so the extra meetings are added or removed.
- **Reachout API key (optional):** without a key Reachout allows 10 requests a minute, which is enough for Al-Anon, Nar-Anon and Gam-Anon (about 6 minutes). A free key (sign in at reachout.kurtrasmussen.com with your email, then "Get an API key") raises it to 600 and is needed for large fellowships like AA. Set it with `TF_VAR_reachout_api_key=... tofu apply` in `infra/envs/staging`.
- **Search:** PostGIS finds meetings near a point. A typed place becomes a point on the server with Amazon Location, so searches never go to a third party. Locations are rounded to about 1 km and are not stored or logged.
- **Languages:** each meeting shows the language(s) spoken (from the source's language types, or the language its listing is written in). Chips are highlighted when the language is one the visitor uses (the site language or their browser's languages). Unknown languages are simply not shown.
- **Cards:** each result expands to show how to join (join link, dial-in, meeting ID in the notes), and directions links (Google, Apple, OpenStreetMap) for in-person meetings with an exact position.
- **Map:** MapLibre draws Amazon Location map tiles. The browser uses an API key that can only load map tiles and only from our own domain, which is why the `Referrer-Policy` is `strict-origin` (it sends the site address, never the page path).
- **Adding a source or fellowship:** add it to `packages/db/src/fellowships.ts` (with the topics it covers and who it is for), add its source or Reachout code to `packages/scrapers/src/run.ts`, and deploy.
- **Coverage depends on the sources.** For example there is no Mexican region in the NA data.
- The AWS account allows only 10 concurrent Lambda executions. Ask AWS to raise this before launch.

## Activities in more cities

Beyond New York City, the Activities guide covers London, Paris, Berlin, Toronto, Chicago, Los Angeles, Melbourne and Mexico City: five durable, official-page-backed entries each (active, social, culture, outdoors, volunteering). Prices are shown in each city's currency with its own cost-filter bands; only New York has a Borough filter.

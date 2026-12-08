# swoli

Sober Way of Life (`soberwayoflife.org`). See [docs/plan.md](docs/plan.md) for the full plan.

## Layout

| Path                 | Purpose                                                                                  |
| -------------------- | ---------------------------------------------------------------------------------------- |
| `infra/bootstrap`    | S3 bucket that stores all OpenTofu state (applied once)                                  |
| `infra/global`       | Domain registration in Route 53                                                          |
| `infra/modules/site` | Reusable static site: private S3 bucket, CloudFront, ACM certificate, DNS, edge function |
| `infra/envs/prod`    | `soberwayoflife.org` (serves `placeholder/` until launch)                                |
| `infra/envs/staging` | `staging.soberwayoflife.org` (password protected, `noindex`)                             |
| `placeholder/`       | The "Stay Tuned" page that prod serves today                                             |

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

Requires Node 22 and pnpm (`brew install node@22 && corepack enable`).

```sh
pnpm install
pnpm dev        # local dev server (no database needed; uses the built-in addiction list)
pnpm check      # type check
pnpm test
pnpm lint
pnpm build
```

## Staging

`https://staging.soberwayoflife.org` is password protected and not indexed by search engines. Merging to `main` deploys it automatically (`.github/workflows/deploy-staging.yml`).

To set or rotate the password: `scripts/set-staging-password.sh swoli --generate`. The password lives only in a CloudFront KeyValueStore, never in git or OpenTofu state.

Merging to `main` runs the whole deploy: database migrations (a Lambda inside the VPC), the web Lambda, the meeting importer's code, static files to S3, and a CDN cache clear.

Infrastructure changes (anything under `infra/`: settings, schedules, permissions, database size) are not part of that deploy. Apply them from the **Infrastructure (staging)** workflow (Actions tab, "Run workflow"). It always shows the plan; tick "apply" to make the changes. It runs in the `staging-infra` GitHub environment, which only accepts the `main` branch and needs a reviewer's approval for each run. The Reachout API key is that environment's `REACHOUT_API_KEY` secret (rotate it with `gh secret set REACHOUT_API_KEY --env staging-infra`), so nobody has to type it in. The role it uses (`swoli-github-infra-staging`, defined in `infra/github-oidc`) is limited to the services staging uses, cannot edit the GitHub roles, and can touch only staging's own state. Anyone who can approve a run can change staging, so keep the reviewers few. Changes to `infra/github-oidc` itself (the roles) are still applied by hand with `tofu apply`.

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
  - _Narcotics Anonymous_ is read directly from every regional server in the BMLT project's server list.
  - _Friends and family_ fellowships (Al-Anon, Nar-Anon, Gam-Anon) are read from [Reachout](https://reachout.kurtrasmussen.com/api/v1/docs), a free API that compiles the fellowships' own public lists. Its terms ask us to credit Reachout and the original lists, which the About page and every meeting do.
  - Every source is refreshed every 12 hours by the importer (`packages/scrapers`).
- **Safety:** listings are cleaned (emails and phone numbers are removed from notes, control characters stripped, only real dial-in numbers accepted), meetings marked "temporarily closed" are skipped, and a source that fails or suddenly shrinks keeps its old listings. Server addresses must be plain https hostnames.
- **Labels:** each meeting shows its fellowship and the addiction topic it serves, and "friends & family" meetings are labelled and searched separately from meetings for people in recovery (`audience` on each fellowship in `packages/db/src/fellowships.ts`).
- **Run the importer by hand:** `aws lambda invoke --function-name swoli-staging-importer --invocation-type Event --payload '{}' out.json` (it takes several minutes). To read only some sources: `'{"sources":["reachout"],"fellowships":["AL-ANON"]}'`.
- **Test sample (staging):** staging keeps only a small test set instead of every meeting: up to 50 meetings for each alcohol or narcotics fellowship (AA, Al-Anon, NA, Nar-Anon, CA and so on) and 25 for each of the others, chosen near eight test cities (Berlin, New York, Chicago, Los Angeles, Mexico City, São Paulo, London, Sydney) and about a fifth of them online. It is set by `import_cap_main` and `import_cap_other` in `infra/envs/staging/main.tf`; production leaves them unset and keeps everything. After changing the caps, run the importer so the extra meetings are added or removed.
- **Reachout API key (optional):** without a key Reachout allows 10 requests a minute, which is enough for Al-Anon, Nar-Anon and Gam-Anon (about 6 minutes). A free key (sign in at reachout.kurtrasmussen.com with your email, then "Get an API key") raises it to 600 and is needed for large fellowships like AA. The Infrastructure (staging) workflow supplies it from the `REACHOUT_API_KEY` secret. When applying by hand, set `TF_VAR_reachout_api_key=...`, or the key is cleared from the importer.
- **Search:** PostGIS finds meetings near a point. A typed place becomes a point on the server with Amazon Location, so searches never go to a third party. Locations are rounded to about 1 km and are not stored or logged.
- **Languages:** each meeting shows the language(s) spoken (from the source's language types, or the language its listing is written in). Chips are highlighted when the language is one the visitor uses (the site language or their browser's languages). Unknown languages are simply not shown.
- **Cards:** each result expands to show how to join (join link, dial-in, meeting ID in the notes), and directions links (Google, Apple, OpenStreetMap) for in-person meetings with an exact position.
- **Map:** MapLibre draws Amazon Location map tiles. The browser uses an API key that can only load map tiles and only from our own domain, which is why the `Referrer-Policy` is `strict-origin` (it sends the site address, never the page path).
- **Adding a source or fellowship:** add it to `packages/db/src/fellowships.ts` (with the topics it covers and who it is for), add its Reachout code to `REACHOUT_FELLOWSHIPS` in `packages/scrapers/src/run.ts`, and deploy.
- **Coverage depends on the sources.** For example there is no Mexican region in the NA data.
- The AWS account allows only 10 concurrent Lambda executions. Ask AWS to raise this before launch.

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

Merging to `main` runs the whole deploy: database migrations (a Lambda inside the VPC), the web Lambda, static files to S3, and a CDN cache clear.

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

- **Data:** the importer (`packages/scrapers`) reads every regional Narcotics Anonymous server listed by the BMLT project, directly from each server, every 12 hours. Listings are cleaned (emails and phone numbers are removed from notes), types are normalised using each source's standard type codes, and meetings marked "temporarily closed" are skipped. A server that fails, or suddenly returns far fewer meetings, keeps its old listings.
- **Run it by hand:** `aws lambda invoke --function-name swoli-staging-importer --cli-read-timeout 900 --payload '{}' out.json`
- **Search:** PostGIS finds meetings near a point. A typed place becomes a point on the server with Amazon Location, so searches never go to a third party. Locations are rounded to about 1 km and are not stored or logged.
- **Map:** MapLibre draws Amazon Location map tiles. The browser uses an API key that can only load map tiles and only from our own domain, which is why the `Referrer-Policy` is `strict-origin` (it sends the site address, never the page path).
- **Adding a source or fellowship:** add the fellowship to `packages/db/src/fellowships.ts` (with the addiction topics it covers) and write an importer next to `packages/scrapers/src/run.ts`.
- **Coverage depends on the sources.** For example there is currently no Mexican region in the NA data.
- The AWS account allows only 10 concurrent Lambda executions. Ask AWS to raise this before launch.

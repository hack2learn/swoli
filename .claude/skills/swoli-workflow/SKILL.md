---
name: swoli-workflow
description: How to work in the swoli repo - where code lives, checks, PR descriptions, CI, merge approval, deploys and database migrations. Use for any change, PR, merge, deploy or migration here.
---

# Working on swoli

`README.md` explains the features. This file is the workflow.

## Where things live

pnpm monorepo, Node 24.

| Path                 | What                                                                                         |
| -------------------- | -------------------------------------------------------------------------------------------- |
| `apps/web`           | Astro site and the JSON API the app uses (`src/pages/api/v1`)                                |
| `apps/mobile`        | Expo app. Read `apps/mobile/AGENTS.md` before touching Expo or React Native APIs             |
| `packages/db`        | Drizzle schema (`src/schema.ts`), SQL queries, migrations (`drizzle/`)                       |
| `packages/i18n`      | All shared strings, `en` and `es` (`src/messages`). Some app screens keep a local `T` object |
| `packages/theme`     | All colors (`src/themes.ts`): light, dark, color-blind, contrast                             |
| `packages/resources` | Reviewed content data (helplines, activities, coping guides)                                 |
| `packages/scrapers`  | Meeting importer                                                                             |
| `infra`              | OpenTofu. Not part of deploys; applied by hand                                               |

Rules that tests or users depend on:

- Every user-facing string exists in English and Spanish.
- No raw colors in `global.css`; add a token and its pair to `themes.test.ts`.
- The phone app talks to **staging** in development and **beta** in release builds. New API code does nothing for the app until it is deployed. Override with `EXPO_PUBLIC_API_ORIGIN`.

## Checks before a PR

Same as CI (`.github/workflows/ci.yml`):

```sh
pnpm lint && pnpm format:check && pnpm check && pnpm test && pnpm build && pnpm bundle
```

For app changes also run, in `apps/mobile`: `npx expo lint` and `npx expo-doctor`. Add native packages only with `npx expo install`.

There is no local database. To see signed-in web pages, set a fake `context.locals.user` in `apps/web/src/middleware.ts` and **revert it**. For the app, point `EXPO_PUBLIC_API_ORIGIN` at a small fake API. Use made-up logins, and do not log request bodies.

## Pull requests

Branch from up-to-date `origin/main`. Commit only your own changes; leave the user's uncommitted work alone.

Title: what the user gets, in the imperative ("Add optional sober date with day-count badge"). Body:

```markdown
## What

One or two sentences: what changes for the user.

## Changes

- Web:
- App:
- API / database:

## Testing

- Commands run and their results.
- What was checked by hand (with screenshots for UI).
- Not tested:

## Deploy notes

Migration number, new environment variables, `tofu apply` needed, or "None".
```

Delete lines that do not apply. Never claim a check that was not run.

## CI and merging

```sh
gh pr checks <number> --watch --fail-fast   # jobs: web, infra
```

If a check fails: `gh run view <run-id> --log-failed`, fix, push, watch again. Never merge a red PR.

The `main` ruleset blocks a normal merge, so merging needs the admin bypass:

```sh
gh pr merge <number> --squash --admin
```

**Ask the user before merging.** A merge that touches `apps/`, `packages/` or `pnpm-lock.yaml` deploys to staging.

## Deploys

Both environments run `.github/workflows/deploy.yml`: migrations, importer, web function, static files, CDN clear.

Staging (automatic on merge):

```sh
gh run list --branch main -L 3
gh run watch <run-id> --exit-status
```

Watch both `CI` and `Deploy staging`, then call the changed page or endpoint on `https://staging.soberwayoflife.org`.

Staging is behind HTTP basic auth. The login is in `~/.config/swoli/staging-site-credential.txt`. Read it only when checking staging; never print it, log it, or put it in a PR, commit, or chat reply.

Production (**only when the user asks**):

```sh
gh workflow run deploy-prod.yml            # latest main
gh workflow run deploy-prod.yml -f ref=$(git rev-parse origin/main)   # one commit: the FULL hash
```

Never pass a short hash as `ref`: checkout takes it for a branch or tag name and fails with
`A branch or tag with the name '...' could not be found`, after the user has already approved the run.

It waits for a reviewer. The user approves it in the Actions tab (Review deployments).

Do not use `scripts/deploy-staging-web.sh` for anything that needs a migration: it updates the web code only.

## Database migrations

```sh
# edit packages/db/src/schema.ts, then
pnpm --filter @swoli/db generate --name <short_name>
```

- Read the generated SQL, and commit it with `drizzle/meta`.
- Deploys run migrations **before** the new web code, so the old code must still work after the migration. Add columns as nullable or with a default. Drop or rename only in a later release.
- The web function connects as the limited `app` role. New tables are read-only for it; grant write access in the migration.
- Migrations run by themselves on deploy. The job fails if the migrate function returns `errorMessage`.

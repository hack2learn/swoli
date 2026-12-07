# swoli

Sober Way of Life (`soberwayoflife.org`). See [docs/plan.md](docs/plan.md) for the full plan.

## Layout

| Path | Purpose |
|---|---|
| `infra/bootstrap` | S3 bucket that stores all OpenTofu state (applied once) |
| `infra/global` | Domain registration in Route 53 |
| `infra/modules/site` | Reusable static site: private S3 bucket, CloudFront, ACM certificate, DNS, edge function |
| `infra/envs/prod` | `soberwayoflife.org` (serves `placeholder/` until launch) |
| `infra/envs/staging` | `staging.soberwayoflife.org` (password protected, `noindex`) |
| `placeholder/` | The "Stay Tuned" page that prod serves today |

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

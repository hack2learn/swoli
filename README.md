# swoli

OpenTofu config for the `soberwayoflife.org` domain (AWS Route 53).

- `bootstrap/` creates the S3 bucket that holds state (already applied; its own state lives in the same bucket).
- The root config registers the domain. State key: `domain/terraform.tfstate`.

## Register the domain

```sh
cp terraform.tfvars.example terraform.tfvars   # fill in contact details (gitignored)
tofu init
tofu plan
tofu apply                                     # charges ~$16/year
```

After applying, confirm the ICANN verification email sent to the registrant address within 15 days, or the domain may be suspended.

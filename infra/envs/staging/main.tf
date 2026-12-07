locals {
  domain_name = "staging.soberwayoflife.org"
}

data "aws_route53_zone" "this" {
  name         = "soberwayoflife.org"
  private_zone = false
}

module "site" {
  source = "../../modules/site"

  name          = "soberwayoflife-staging-site"
  function_name = "soberwayoflife-staging-edge"
  domain_name   = local.domain_name
  zone_id       = data.aws_route53_zone.this.zone_id

  basic_auth        = true
  noindex           = true
  clean_urls        = true
  custom_404        = true
  cache_policy_name = "Managed-CachingDisabled"
}

output "site_url" {
  value = "https://${local.domain_name}"
}

output "bucket" {
  value = module.site.bucket
}

output "distribution_id" {
  value = module.site.distribution_id
}

output "key_value_store_arn" {
  value = module.site.key_value_store_arn
}

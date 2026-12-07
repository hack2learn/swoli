locals {
  domain_name = "soberwayoflife.org"
}

data "aws_route53_zone" "this" {
  name         = local.domain_name
  private_zone = false
}

module "site" {
  source = "../../modules/site"

  name            = "soberwayoflife-site"
  function_name   = "soberwayoflife-www-redirect"
  domain_name     = local.domain_name
  alternate_names = ["www.${local.domain_name}"]
  zone_id         = data.aws_route53_zone.this.zone_id
  www_redirect    = true

  # Placeholder page; replaced by the Astro build at launch.
  content_dir = "${path.root}/../../../placeholder"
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

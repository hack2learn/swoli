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
  cache_policy_name = "Managed-CachingDisabled"

  # Pages are rendered by the Lambda; only static assets come from S3.
  lambda_function_url = module.app.function_url
  origin_secret       = module.app.origin_secret
}

# Amazon Location API key for the browser's map tiles (only from this site).
module "maps_key" {
  source = "../../modules/maps-key"

  name     = "swoli-staging-maps"
  referers = ["https://${local.domain_name}/*"]
}

moved {
  from = terraform_data.maps_key
  to   = module.maps_key.terraform_data.this
}

module "network" {
  source = "../../modules/network"

  name = "swoli-staging"
}

module "database" {
  source = "../../modules/database"

  name                      = "swoli-staging"
  vpc_id                    = module.network.vpc_id
  subnet_ids                = module.network.private_subnet_ids
  client_security_group_ids = [module.app.security_group_id]
  deletion_protection       = false
}

module "app" {
  source = "../../modules/app"

  name                 = "swoli-staging"
  vpc_id               = module.network.vpc_id
  subnet_ids           = module.network.private_subnet_ids
  db_address           = module.database.address
  db_port              = module.database.port
  db_name              = module.database.db_name
  db_resource_id       = module.database.resource_id
  db_master_secret_arn = module.database.master_secret_arn
  map_api_key          = module.maps_key.key
  reachout_api_key     = var.reachout_api_key

  # A small test set is plenty here: 50 meetings for each alcohol or narcotics fellowship, 25 for the rest,
  # kept near the test cities.
  import_cap_main  = 50
  import_cap_other = 25

  # Weekly on staging (Wednesdays); production keeps the daily default.
  health_import_schedule = "cron(0 7 ? * WED *)"

  # Staging and production share one Reachout key (600 requests a minute), and even a capped import reads
  # every listing, so staging runs two hours after production's 04/16 and 10/22 UTC defaults.
  import_schedule       = "cron(0 6,18 * * ? *)"
  large_import_schedule = "cron(0 0,12 * * ? *)"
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

output "web_function_name" {
  value = module.app.web_function_name
}

output "migrate_function_name" {
  value = module.app.migrate_function_name
}

output "web_function_arn" {
  value = module.app.web_function_arn
}

output "migrate_function_arn" {
  value = module.app.migrate_function_arn
}

output "function_url" {
  value = module.app.function_url
}

output "importer_function_name" {
  value = module.app.importer_function_name
}

output "importer_function_arn" {
  value = module.app.importer_function_arn
}

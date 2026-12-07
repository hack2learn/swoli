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

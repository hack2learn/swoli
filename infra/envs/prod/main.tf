locals {
  domain_name = "soberwayoflife.org"
  beta_domain = "beta.${local.domain_name}"
}

data "aws_route53_zone" "this" {
  name         = local.domain_name
  private_zone = false
}
resource "aws_route53_record" "gsc_verification" {
  zone_id = data.aws_route53_zone.this.zone_id
  name    = local.domain_name
  type    = "TXT"
  ttl     = 300
  records = [var.gsc_verification_token]
}

# The public site: www is canonical; the apex redirects to it.
module "site" {
  source = "../../modules/site"

  name            = "soberwayoflife-site"
  function_name   = "soberwayoflife-www-redirect"
  domain_name     = "www.${local.domain_name}"
  alternate_names = [local.domain_name]
  zone_id         = data.aws_route53_zone.this.zone_id
  canonical_host  = "www.${local.domain_name}"

  lambda_function_url = module.app.function_url
  origin_secret       = module.app.origin_secret

  web_acl_arn = module.waf.arn
}

# The app while in beta: public, but search engines are asked not to list it.
module "beta" {
  source = "../../modules/site"

  name          = "soberwayoflife-beta-site"
  function_name = "soberwayoflife-beta-edge"
  domain_name   = local.beta_domain
  zone_id       = data.aws_route53_zone.this.zone_id

  noindex     = true
  redirect_to = "https://www.${local.domain_name}"

  # Pages are rendered by the Lambda; only static assets come from S3.
  lambda_function_url = module.app.function_url
  origin_secret       = module.app.origin_secret

  web_acl_arn = module.waf.arn
}

# Amazon Location API key for the browser's map tiles (only from beta and, after launch, the apex).
module "maps_key" {
  source = "../../modules/maps-key"

  name     = "swoli-prod-maps"
  referers = ["https://www.${local.domain_name}/*", "https://${local.beta_domain}/*"]
}

module "network" {
  source = "../../modules/network"

  name = "swoli-prod"
}

module "database" {
  source = "../../modules/database"

  name                      = "swoli-prod"
  vpc_id                    = module.network.vpc_id
  subnet_ids                = module.network.private_subnet_ids
  client_security_group_ids = [module.app.security_group_id]

  instance_class          = "db.t4g.small"
  allocated_storage       = 20
  max_allocated_storage   = 100
  backup_retention_period = 14
}

module "app" {
  source = "../../modules/app"

  name                 = "swoli-prod"
  vpc_id               = module.network.vpc_id
  subnet_ids           = module.network.private_subnet_ids
  db_address           = module.database.address
  db_port              = module.database.port
  db_name              = module.database.db_name
  db_resource_id       = module.database.resource_id
  db_master_secret_arn = module.database.master_secret_arn
  map_api_key          = module.maps_key.key
  reachout_api_key     = var.reachout_api_key
  web_memory_mb        = 1024

  # No caps and the default schedules: every meeting, twice a day (AA in its own run), health topics daily.
}

module "waf" {
  source = "../../modules/waf"

  name = "swoli-prod"
}

module "monitoring" {
  source = "../../modules/monitoring"

  name                    = "swoli-prod"
  alarm_email             = var.alarm_email
  web_function_name       = module.app.web_function_name
  importer_function_name  = module.app.importer_function_name
  importer_log_group_name = module.app.importer_log_group_name
  distribution_id         = module.beta.distribution_id
  db_identifier           = module.database.identifier
  nat_instance_id         = module.network.nat_instance_id
  migrate_function_name   = module.app.migrate_function_name
}

output "site_url" {
  value = "https://${local.beta_domain}"
}

output "bucket" {
  value = module.beta.bucket
}

output "www_bucket" {
  value = module.site.bucket
}

output "www_distribution_id" {
  value = module.site.distribution_id
}

output "distribution_id" {
  value = module.beta.distribution_id
}

output "key_value_store_arn" {
  value = module.beta.key_value_store_arn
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

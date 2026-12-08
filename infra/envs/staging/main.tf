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

# Amazon Location API key for the browser's map tiles. It can only load map tiles, and only from our own
# domain. The AWS provider has no resource for these keys, so the AWS CLI creates it (run `tofu apply` from
# a machine with AWS credentials and the CLI installed).
locals {
  maps_key_name = "swoli-staging-maps"
  maps_key_restrictions = jsonencode({
    AllowActions   = ["geo-maps:GetTile"]
    AllowResources = ["arn:aws:geo-maps:us-east-1::provider/default"]
    AllowReferers  = ["https://${local.domain_name}/*"]
  })
}

resource "terraform_data" "maps_key" {
  input            = local.maps_key_name
  triggers_replace = [local.maps_key_name, local.maps_key_restrictions]

  provisioner "local-exec" {
    command = <<-EOT
      aws location delete-key --region us-east-1 --key-name ${local.maps_key_name} --force-delete 2>/dev/null || true
      aws location create-key --region us-east-1 --key-name ${local.maps_key_name} --no-expiry \
        --restrictions '${local.maps_key_restrictions}' >/dev/null
    EOT
  }

  provisioner "local-exec" {
    when    = destroy
    command = "aws location delete-key --region us-east-1 --key-name ${self.input} --force-delete"
  }
}

# The key's value is only available from the Location API.
data "external" "maps_key" {
  program    = ["bash", "-c", "aws location describe-key --region us-east-1 --key-name ${local.maps_key_name} --query '{key: Key}' --output json"]
  depends_on = [terraform_data.maps_key]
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
  map_api_key          = data.external.maps_key.result.key
  reachout_api_key     = var.reachout_api_key

  # A small test set is plenty here: 50 meetings for each alcohol or narcotics fellowship, 25 for the rest,
  # kept near the test cities.
  import_cap_main  = 50
  import_cap_other = 25

  # Weekly on staging (Wednesdays); production keeps the daily default.
  health_import_schedule = "cron(0 7 ? * WED *)"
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

variable "name" {
  description = "Name prefix, for example swoli-staging."
  type        = string
}

variable "vpc_id" {
  type = string
}

variable "subnet_ids" {
  type = list(string)
}

variable "db_address" {
  type = string
}

variable "db_port" {
  type    = number
  default = 5432
}

variable "db_name" {
  type = string
}

variable "db_resource_id" {
  description = "RDS resource ID, used in the rds-db:connect policy."
  type        = string
}

variable "db_master_secret_arn" {
  type = string
}

variable "app_db_user" {
  description = "Database role the website connects as, using IAM authentication."
  type        = string
  default     = "app"
}

variable "web_memory_mb" {
  type    = number
  default = 512
}

variable "log_retention_days" {
  type    = number
  default = 14
}

# AWS Lambda Web Adapter layer (arm64). See https://github.com/aws/aws-lambda-web-adapter
variable "lwa_layer_arn" {
  type    = string
  default = "arn:aws:lambda:us-east-1:753240598075:layer:LambdaAdapterLayerArm64:30"
}

variable "importer_db_user" {
  description = "Database role the meeting importer connects as, using IAM authentication."
  type        = string
  default     = "importer"
}

variable "import_schedule" {
  description = "How often meetings are refreshed from their sources."
  type        = string
  default     = "rate(12 hours)"
}

variable "map_api_key" {
  description = "Amazon Location API key used by the browser to load map tiles (restricted to map actions and our domains)."
  type        = string
  default     = null
  sensitive   = true
}

variable "reachout_api_key" {
  description = "Optional free Reachout API key. Without one the importer is limited to 10 requests a minute."
  type        = string
  default     = null
  sensitive   = true
}

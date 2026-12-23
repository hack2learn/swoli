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
  description = "When meetings are refreshed from their sources (UTC), everything except the very large fellowships."
  type        = string
  default     = "cron(0 4,16 * * ? *)"
}

variable "large_import_schedule" {
  description = "When the very large fellowships (AA) are refreshed, separately so they never delay the rest."
  type        = string
  default     = "cron(0 10,22 * * ? *)"
}

variable "health_import_schedule" {
  description = "When the MedlinePlus health topics are refreshed (UTC). MedlinePlus publishes Tuesday to Saturday at about 02:30."
  type        = string
  default     = "cron(0 7 * * ? *)"
}

variable "events_import_schedule" {
  description = "When the intergroup event calendars are read (UTC)."
  type        = string
  default     = "cron(0 8 ? * MON *)"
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

variable "import_cap_main" {
  description = "Test sites only: most meetings kept for each alcohol or narcotics fellowship. Null keeps everything."
  type        = number
  default     = null
}

variable "import_cap_other" {
  description = "Test sites only: most meetings kept for every other fellowship. Null keeps everything."
  type        = number
  default     = null
}

variable "lambda_runtime" {
  description = "Node.js runtime for every function. AWS deprecates runtimes about four years after release; keep this, .nvmrc and the esbuild targets in step."
  type        = string
  default     = "nodejs24.x"
}

variable "mail_from" {
  description = "Sender of the website's emails. Its domain must be a verified SES identity (infra/global)."
  type        = string
  default     = "no-reply@soberwayoflife.org"
}

variable "feedback_to" {
  description = "Inbox that receives the feedback form. Must be a verified SES identity while the account is in the sandbox."
  type        = string
  default     = "soberwayoflife.org@gmail.com"
}

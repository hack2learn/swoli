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

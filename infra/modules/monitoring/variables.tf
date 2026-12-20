variable "name" {
  description = "Name prefix, for example swoli-prod."
  type        = string
}

variable "alarm_email" {
  description = "Address that receives alarm emails. AWS sends it a confirmation link first."
  type        = string
}

variable "web_function_name" {
  type = string
}

variable "importer_function_name" {
  type = string
}

variable "migrate_function_name" {
  type = string
}

variable "importer_log_group_name" {
  type = string
}

variable "distribution_id" {
  description = "CloudFront distribution in front of the site."
  type        = string
}

variable "db_identifier" {
  description = "RDS instance identifier."
  type        = string
}

variable "nat_instance_id" {
  description = "EC2 NAT instance the Lambdas reach the internet through."
  type        = string
}

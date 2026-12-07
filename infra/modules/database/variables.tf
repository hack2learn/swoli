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

variable "client_security_group_ids" {
  description = "Security groups allowed to connect to the database."
  type        = list(string)
}

variable "instance_class" {
  type    = string
  default = "db.t4g.micro"
}

variable "allocated_storage" {
  type    = number
  default = 20
}

variable "engine_version" {
  type    = string
  default = "17.12"
}

variable "deletion_protection" {
  type    = bool
  default = true
}

variable "db_name" {
  type    = string
  default = "swoli"
}

variable "master_username" {
  type    = string
  default = "swoli_admin"
}

variable "apply_immediately" {
  description = "Apply changes such as a new instance size now instead of in the next maintenance window."
  type        = bool
  default     = false
}

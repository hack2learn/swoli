variable "name" {
  description = "Name prefix for network resources."
  type        = string
}

variable "cidr" {
  description = "CIDR block of the VPC."
  type        = string
  default     = "10.20.0.0/16"
}

variable "nat_instance_type" {
  type    = string
  default = "t4g.nano"
}

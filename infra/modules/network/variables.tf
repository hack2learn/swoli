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

variable "nat_elastic_ip" {
  description = "Give the NAT instance a fixed Elastic IP, so outbound traffic keeps one address that sites can allowlist."
  type        = bool
  default     = false
}

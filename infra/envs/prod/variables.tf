variable "alarm_email" {
  description = "Address that receives CloudWatch alarm emails (set in terraform.tfvars)."
  type        = string
}

variable "reachout_api_key" {
  description = "Optional free Reachout API key for the meeting importer (set with TF_VAR_reachout_api_key)."
  type        = string
  default     = null
  sensitive   = true
}

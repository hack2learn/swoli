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

variable "gsc_verification_token" {
  description = "Full TXT value from Google Search Console, e.g. google-site-verification=abc (set with TF_VAR_gsc_verification_token)."
  type        = string
}

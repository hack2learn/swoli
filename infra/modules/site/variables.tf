variable "name" {
  description = "Base name for the bucket (suffixed with the account ID) and origin access control."
  type        = string
}

variable "function_name" {
  description = "Name of the CloudFront viewer-request function."
  type        = string
}

variable "domain_name" {
  description = "Primary hostname, for example soberwayoflife.org."
  type        = string
}

variable "alternate_names" {
  description = "Additional hostnames served by the same distribution and certificate."
  type        = list(string)
  default     = []
}

variable "zone_id" {
  description = "Route 53 hosted zone that contains all hostnames."
  type        = string
}

variable "content_dir" {
  description = "If set, OpenTofu uploads every file in this directory to the bucket. Leave null when CI deploys the content."
  type        = string
  default     = null
}

variable "canonical_host" {
  description = "If set, every other host of this distribution gets a 301 to https://<canonical_host> with the same path and query."
  type        = string
  default     = ""
}

variable "redirect_to" {
  description = "If set, every request gets a 301 to this origin with the same path and query."
  type        = string
  default     = ""
}

variable "basic_auth" {
  description = "Require HTTP Basic Auth. The credential is the \"auth\" key in the key-value store and is set with scripts/set-site-password.sh."
  type        = bool
  default     = false
}

variable "noindex" {
  description = "Send X-Robots-Tag: noindex, nofollow on every response."
  type        = bool
  default     = false
}

variable "clean_urls" {
  description = "Serve /about as /about/index.html (static site output)."
  type        = bool
  default     = false
}

variable "custom_404" {
  description = "Serve /404.html with a 404 status for missing pages."
  type        = bool
  default     = false
}

variable "cache_policy_name" {
  description = "Name of the managed CloudFront cache policy."
  type        = string
  default     = "Managed-CachingOptimized"
}

variable "lambda_function_url" {
  description = "If set, requests are served by this Lambda function URL (server-rendered app). Only static_path_patterns are served from S3."
  type        = string
  default     = null
}

variable "origin_secret" {
  description = "Secret sent to the Lambda origin in the x-origin-verify header."
  type        = string
  default     = null
  sensitive   = true
}

variable "static_path_patterns" {
  description = "Paths served from S3 when lambda_function_url is set."
  type        = list(string)
  default     = ["/_astro/*", "/favicon.*", "/robots.txt", "/sitemap.xml", "/images/*", "/content/*"]
}

variable "web_acl_arn" {
  description = "If set, this AWS WAF web ACL (CLOUDFRONT scope) protects the distribution."
  type        = string
  default     = null
}

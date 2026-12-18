variable "name" {
  description = "Name of the Amazon Location API key, for example swoli-staging-maps."
  type        = string
}

variable "referers" {
  description = "Pages allowed to use the key, for example [\"https://soberwayoflife.org/*\"]."
  type        = list(string)
}

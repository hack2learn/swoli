variable "domain_name" {
  type    = string
  default = "soberwayoflife.org"
}

variable "contact" {
  description = "Registrant/admin/tech contact details."
  type = object({
    first_name     = string
    last_name      = string
    email          = string
    phone_number   = string # format: +1.5555555555
    address_line_1 = string
    city           = string
    state          = string
    zip_code       = string
    country_code   = string # ISO 3166-1 alpha-2, e.g. US
  })
}

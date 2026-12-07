resource "aws_route53domains_domain" "this" {
  domain_name = var.domain_name
  auto_renew  = true

  admin_privacy      = true
  registrant_privacy = true
  tech_privacy       = true

  admin_contact {
    first_name     = var.contact.first_name
    last_name      = var.contact.last_name
    email          = var.contact.email
    phone_number   = var.contact.phone_number
    address_line_1 = var.contact.address_line_1
    city           = var.contact.city
    state          = var.contact.state
    zip_code       = var.contact.zip_code
    country_code   = var.contact.country_code
    contact_type   = "PERSON"
  }

  registrant_contact {
    first_name     = var.contact.first_name
    last_name      = var.contact.last_name
    email          = var.contact.email
    phone_number   = var.contact.phone_number
    address_line_1 = var.contact.address_line_1
    city           = var.contact.city
    state          = var.contact.state
    zip_code       = var.contact.zip_code
    country_code   = var.contact.country_code
    contact_type   = "PERSON"
  }

  tech_contact {
    first_name     = var.contact.first_name
    last_name      = var.contact.last_name
    email          = var.contact.email
    phone_number   = var.contact.phone_number
    address_line_1 = var.contact.address_line_1
    city           = var.contact.city
    state          = var.contact.state
    zip_code       = var.contact.zip_code
    country_code   = var.contact.country_code
    contact_type   = "PERSON"
  }

  lifecycle {
    prevent_destroy = true
  }
}

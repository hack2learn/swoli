data "aws_route53_zone" "this" {
  name         = var.domain_name
  private_zone = false

  depends_on = [aws_route53domains_domain.this]
}

locals {
  www_domain = "www.${var.domain_name}"
}

output "domain_name" {
  value = aws_route53domains_domain.this.domain_name
}

output "name_servers" {
  value = aws_route53domains_domain.this.name_server
}

output "expiration_date" {
  value = aws_route53domains_domain.this.expiration_date
}

output "site_url" {
  value = "https://${var.domain_name}"
}

output "cloudfront_distribution_id" {
  value = aws_cloudfront_distribution.site.id
}

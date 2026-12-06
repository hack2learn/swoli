resource "aws_route53_record" "site" {
  for_each = {
    apex  = { name = var.domain_name, type = "A" }
    www   = { name = local.www_domain, type = "A" }
    apex6 = { name = var.domain_name, type = "AAAA" }
    www6  = { name = local.www_domain, type = "AAAA" }
  }

  zone_id = data.aws_route53_zone.this.zone_id
  name    = each.value.name
  type    = each.value.type

  alias {
    name                   = aws_cloudfront_distribution.site.domain_name
    zone_id                = aws_cloudfront_distribution.site.hosted_zone_id
    evaluate_target_health = false
  }
}

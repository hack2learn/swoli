data "aws_caller_identity" "current" {}

locals {
  hosts      = concat([var.domain_name], var.alternate_names)
  has_lambda = var.lambda_function_url != null

  record_sets = {
    for p in setproduct(local.hosts, ["A", "AAAA"]) :
    "${p[0]}-${p[1]}" => { name = p[0], type = p[1] }
  }

  content_files = var.content_dir == null ? [] : [
    for f in fileset(var.content_dir, "**") : f if basename(f) != ".DS_Store"
  ]

  content_types = {
    html = "text/html; charset=utf-8"
    png  = "image/png"
    jpg  = "image/jpeg"
    jpeg = "image/jpeg"
    webp = "image/webp"
    svg  = "image/svg+xml"
    css  = "text/css"
    js   = "application/javascript"
    ico  = "image/x-icon"
    txt  = "text/plain"
  }
}

# Certificate (CloudFront requires us-east-1)

resource "aws_acm_certificate" "site" {
  domain_name               = var.domain_name
  subject_alternative_names = var.alternate_names
  validation_method         = "DNS"

  lifecycle {
    create_before_destroy = true
  }
}

resource "aws_route53_record" "cert_validation" {
  for_each = {
    for dvo in aws_acm_certificate.site.domain_validation_options : dvo.domain_name => {
      name   = dvo.resource_record_name
      record = dvo.resource_record_value
      type   = dvo.resource_record_type
    }
  }

  zone_id         = var.zone_id
  name            = each.value.name
  type            = each.value.type
  records         = [each.value.record]
  ttl             = 60
  allow_overwrite = true
}

resource "aws_acm_certificate_validation" "site" {
  certificate_arn         = aws_acm_certificate.site.arn
  validation_record_fqdns = [for r in aws_route53_record.cert_validation : r.fqdn]
}

# Private bucket

resource "aws_s3_bucket" "site" {
  bucket = "${var.name}-${data.aws_caller_identity.current.account_id}"
}

resource "aws_s3_bucket_public_access_block" "site" {
  bucket = aws_s3_bucket.site.id

  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

resource "aws_s3_bucket_server_side_encryption_configuration" "site" {
  bucket = aws_s3_bucket.site.id

  rule {
    apply_server_side_encryption_by_default {
      sse_algorithm = "AES256"
    }
  }
}

data "aws_iam_policy_document" "site" {
  statement {
    actions   = ["s3:GetObject"]
    resources = ["${aws_s3_bucket.site.arn}/*"]

    principals {
      type        = "Service"
      identifiers = ["cloudfront.amazonaws.com"]
    }

    condition {
      test     = "StringEquals"
      variable = "AWS:SourceArn"
      values   = [aws_cloudfront_distribution.site.arn]
    }
  }
}

resource "aws_s3_bucket_policy" "site" {
  bucket = aws_s3_bucket.site.id
  policy = data.aws_iam_policy_document.site.json

  depends_on = [aws_s3_bucket_public_access_block.site]
}

# CloudFront

resource "aws_cloudfront_origin_access_control" "site" {
  name                              = var.name
  origin_access_control_origin_type = "s3"
  signing_behavior                  = "always"
  signing_protocol                  = "sigv4"
}

data "aws_cloudfront_cache_policy" "this" {
  name = var.cache_policy_name
}

# Read even without a Lambda origin: whether there is one is unknown until the function URL exists, and a
# count cannot depend on that.
data "aws_cloudfront_cache_policy" "disabled" {
  name = "Managed-CachingDisabled"
}

data "aws_cloudfront_origin_request_policy" "all_viewer" {
  name = "Managed-AllViewerExceptHostHeader"
}

resource "aws_cloudfront_key_value_store" "auth" {
  count = var.basic_auth ? 1 : 0

  name    = "${var.name}-auth"
  comment = "Holds the Basic Auth credential under the key \"auth\". Set with scripts/set-staging-password.sh."
}

resource "aws_cloudfront_function" "edge" {
  name    = var.function_name
  runtime = "cloudfront-js-2.0"
  publish = true
  code = templatefile("${path.module}/edge.js.tftpl", {
    www_redirect = var.www_redirect
    www_host     = "www.${var.domain_name}"
    domain_name  = var.domain_name
    basic_auth   = var.basic_auth
    noindex      = var.noindex
    clean_urls   = var.clean_urls
    forward_host = local.has_lambda
  })

  key_value_store_associations = var.basic_auth ? [aws_cloudfront_key_value_store.auth[0].arn] : []
}

resource "aws_cloudfront_response_headers_policy" "noindex" {
  count = var.noindex ? 1 : 0

  name = "${var.name}-noindex"

  custom_headers_config {
    items {
      header   = "X-Robots-Tag"
      value    = "noindex, nofollow"
      override = true
    }
  }
}

resource "aws_cloudfront_distribution" "site" {
  enabled             = true
  is_ipv6_enabled     = true
  default_root_object = local.has_lambda ? null : "index.html"
  price_class         = "PriceClass_100"
  aliases             = local.hosts
  web_acl_id          = var.web_acl_arn

  origin {
    domain_name              = aws_s3_bucket.site.bucket_regional_domain_name
    origin_id                = "site-s3"
    origin_access_control_id = aws_cloudfront_origin_access_control.site.id
  }

  dynamic "origin" {
    for_each = local.has_lambda ? [1] : []

    content {
      domain_name = regex("^https://([^/]+)", var.lambda_function_url)[0]
      origin_id   = "app-lambda"

      custom_origin_config {
        http_port              = 80
        https_port             = 443
        origin_protocol_policy = "https-only"
        origin_ssl_protocols   = ["TLSv1.2"]
      }

      custom_header {
        name  = "x-origin-verify"
        value = var.origin_secret
      }

      # Viewers are always redirected to HTTPS, so the app can treat every request as HTTPS.
      custom_header {
        name  = "x-forwarded-proto"
        value = "https"
      }
    }
  }

  default_cache_behavior {
    target_origin_id           = local.has_lambda ? "app-lambda" : "site-s3"
    viewer_protocol_policy     = "redirect-to-https"
    allowed_methods            = local.has_lambda ? ["GET", "HEAD", "OPTIONS", "PUT", "POST", "PATCH", "DELETE"] : ["GET", "HEAD"]
    cached_methods             = ["GET", "HEAD"]
    compress                   = true
    cache_policy_id            = local.has_lambda ? data.aws_cloudfront_cache_policy.disabled.id : data.aws_cloudfront_cache_policy.this.id
    origin_request_policy_id   = local.has_lambda ? data.aws_cloudfront_origin_request_policy.all_viewer.id : null
    response_headers_policy_id = var.noindex ? aws_cloudfront_response_headers_policy.noindex[0].id : null

    function_association {
      event_type   = "viewer-request"
      function_arn = aws_cloudfront_function.edge.arn
    }
  }

  dynamic "ordered_cache_behavior" {
    for_each = local.has_lambda ? var.static_path_patterns : []

    content {
      path_pattern               = ordered_cache_behavior.value
      target_origin_id           = "site-s3"
      viewer_protocol_policy     = "redirect-to-https"
      allowed_methods            = ["GET", "HEAD"]
      cached_methods             = ["GET", "HEAD"]
      compress                   = true
      cache_policy_id            = data.aws_cloudfront_cache_policy.this.id
      response_headers_policy_id = var.noindex ? aws_cloudfront_response_headers_policy.noindex[0].id : null

      function_association {
        event_type   = "viewer-request"
        function_arn = aws_cloudfront_function.edge.arn
      }
    }
  }

  dynamic "custom_error_response" {
    for_each = var.custom_404 ? [403, 404] : []

    content {
      error_code            = custom_error_response.value
      response_code         = 404
      response_page_path    = "/404.html"
      error_caching_min_ttl = 10
    }
  }

  restrictions {
    geo_restriction {
      restriction_type = "none"
    }
  }

  viewer_certificate {
    acm_certificate_arn      = aws_acm_certificate_validation.site.certificate_arn
    ssl_support_method       = "sni-only"
    minimum_protocol_version = "TLSv1.2_2021"
  }
}

# DNS

resource "aws_route53_record" "site" {
  for_each = local.record_sets

  zone_id = var.zone_id
  name    = each.value.name
  type    = each.value.type

  alias {
    name                   = aws_cloudfront_distribution.site.domain_name
    zone_id                = aws_cloudfront_distribution.site.hosted_zone_id
    evaluate_target_health = false
  }
}

# Content managed by OpenTofu (only when content_dir is set)

resource "aws_s3_object" "site" {
  for_each = toset(local.content_files)

  bucket        = aws_s3_bucket.site.id
  key           = each.value
  source        = "${var.content_dir}/${each.value}"
  etag          = filemd5("${var.content_dir}/${each.value}")
  content_type  = lookup(local.content_types, reverse(split(".", each.value))[0], "application/octet-stream")
  cache_control = "max-age=300"
}

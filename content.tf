locals {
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

  site_files = fileset("${path.module}/site", "**")
}

resource "aws_s3_object" "site" {
  for_each = toset([for f in local.site_files : f if basename(f) != ".DS_Store"])

  bucket        = aws_s3_bucket.site.id
  key           = each.value
  source        = "${path.module}/site/${each.value}"
  etag          = filemd5("${path.module}/site/${each.value}")
  content_type  = lookup(local.content_types, reverse(split(".", each.value))[0], "application/octet-stream")
  cache_control = "max-age=300"
}

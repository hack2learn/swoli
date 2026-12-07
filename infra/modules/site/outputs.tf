output "bucket" {
  value = aws_s3_bucket.site.id
}

output "bucket_arn" {
  value = aws_s3_bucket.site.arn
}

output "distribution_id" {
  value = aws_cloudfront_distribution.site.id
}

output "distribution_arn" {
  value = aws_cloudfront_distribution.site.arn
}

output "key_value_store_arn" {
  value = var.basic_auth ? aws_cloudfront_key_value_store.auth[0].arn : null
}

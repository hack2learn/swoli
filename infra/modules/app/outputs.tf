output "security_group_id" {
  value = aws_security_group.app.id
}

output "web_function_name" {
  value = aws_lambda_function.web.function_name
}

output "web_function_arn" {
  value = aws_lambda_function.web.arn
}

output "migrate_function_name" {
  value = aws_lambda_function.migrate.function_name
}

output "migrate_function_arn" {
  value = aws_lambda_function.migrate.arn
}

output "function_url" {
  value = aws_lambda_function_url.web.function_url
}

output "origin_secret" {
  value     = random_password.origin_secret.result
  sensitive = true
}

output "importer_function_name" {
  value = aws_lambda_function.importer.function_name
}

output "importer_function_arn" {
  value = aws_lambda_function.importer.arn
}

output "importer_log_group_name" {
  value = aws_cloudwatch_log_group.importer.name
}

output "web_log_group_name" {
  value = aws_cloudwatch_log_group.web.name
}

output "key" {
  value     = data.external.this.result.key
  sensitive = true
}

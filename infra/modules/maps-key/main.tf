# Amazon Location API key for the browser's map tiles. It can only load map tiles, and only from the given
# referers. The AWS provider has no resource for these keys, so the AWS CLI creates it (run `tofu apply` from
# a machine with AWS credentials and the CLI installed).
locals {
  restrictions = jsonencode({
    AllowActions   = ["geo-maps:GetTile"]
    AllowResources = ["arn:aws:geo-maps:us-east-1::provider/default"]
    AllowReferers  = var.referers
  })
}

resource "terraform_data" "this" {
  input            = var.name
  triggers_replace = [var.name, local.restrictions]

  provisioner "local-exec" {
    command = <<-EOT
      aws location delete-key --region us-east-1 --key-name ${var.name} --force-delete 2>/dev/null || true
      aws location create-key --region us-east-1 --key-name ${var.name} --no-expiry \
        --restrictions '${local.restrictions}' >/dev/null
    EOT
  }

  provisioner "local-exec" {
    when    = destroy
    command = "aws location delete-key --region us-east-1 --key-name ${self.input} --force-delete"
  }
}

# The key's value is only available from the Location API.
data "external" "this" {
  program    = ["bash", "-c", "aws location describe-key --region us-east-1 --key-name ${var.name} --query '{key: Key}' --output json"]
  depends_on = [terraform_data.this]
}

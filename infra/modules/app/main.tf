data "aws_caller_identity" "current" {}
data "aws_region" "current" {}

# CloudFront adds this header to every request it forwards. The app rejects requests without it,
# so the Lambda function URL cannot be used to bypass CloudFront (and its password on staging).
resource "random_password" "origin_secret" {
  length  = 40
  special = false
}

resource "aws_security_group" "app" {
  name        = "${var.name}-app"
  description = "Lambda functions that talk to the database and the internet"
  vpc_id      = var.vpc_id

  egress {
    description = "All outbound"
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }
}

# Placeholder code. CI replaces it on every deploy (see .github/workflows/deploy-staging.yml).
data "archive_file" "web_placeholder" {
  type        = "zip"
  output_path = "${path.module}/.web-placeholder.zip"

  source {
    filename = "run.sh"
    content  = <<-SH
      #!/bin/sh
      exec node -e "require('http').createServer((q,s)=>s.end('placeholder')).listen(8080,'0.0.0.0')"
    SH
  }
}

data "archive_file" "migrate_placeholder" {
  type        = "zip"
  output_path = "${path.module}/.migrate-placeholder.zip"

  source {
    filename = "migrate.mjs"
    content  = "export const handler = async () => ({ ok: false, reason: 'placeholder' });\n"
  }
}

# Web function

data "aws_iam_policy_document" "lambda_trust" {
  statement {
    actions = ["sts:AssumeRole"]

    principals {
      type        = "Service"
      identifiers = ["lambda.amazonaws.com"]
    }
  }
}

resource "aws_iam_role" "web" {
  name               = "${var.name}-web"
  assume_role_policy = data.aws_iam_policy_document.lambda_trust.json
}

resource "aws_iam_role_policy_attachment" "web_vpc" {
  role       = aws_iam_role.web.name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AWSLambdaVPCAccessExecutionRole"
}

data "aws_iam_policy_document" "web" {
  statement {
    actions   = ["rds-db:connect"]
    resources = ["arn:aws:rds-db:${data.aws_region.current.region}:${data.aws_caller_identity.current.account_id}:dbuser:${var.db_resource_id}/${var.app_db_user}"]
  }
}

resource "aws_iam_role_policy" "web" {
  name   = "database-access"
  role   = aws_iam_role.web.id
  policy = data.aws_iam_policy_document.web.json
}

resource "aws_cloudwatch_log_group" "web" {
  name              = "/aws/lambda/${var.name}-web"
  retention_in_days = var.log_retention_days
}

resource "aws_lambda_function" "web" {
  function_name = "${var.name}-web"
  role          = aws_iam_role.web.arn
  runtime       = "nodejs22.x"
  architectures = ["arm64"]
  handler       = "run.sh"
  memory_size   = var.web_memory_mb
  timeout       = 15
  layers        = [var.lwa_layer_arn]

  filename         = data.archive_file.web_placeholder.output_path
  source_code_hash = data.archive_file.web_placeholder.output_base64sha256

  vpc_config {
    subnet_ids         = var.subnet_ids
    security_group_ids = [aws_security_group.app.id]
  }

  environment {
    variables = {
      AWS_LAMBDA_EXEC_WRAPPER      = "/opt/bootstrap"
      AWS_LWA_PORT                 = "8080"
      AWS_LWA_READINESS_CHECK_PATH = "/healthz"
      PORT                         = "8080"
      HOST                         = "0.0.0.0"
      NODE_ENV                     = "production"
      DB_HOST                      = var.db_address
      DB_PORT                      = tostring(var.db_port)
      DB_NAME                      = var.db_name
      DB_USER                      = var.app_db_user
      ORIGIN_SECRET                = random_password.origin_secret.result
      NODE_EXTRA_CA_CERTS          = "/var/task/rds-global-bundle.pem"
    }
  }

  depends_on = [aws_cloudwatch_log_group.web, aws_iam_role_policy_attachment.web_vpc]

  lifecycle {
    ignore_changes = [filename, source_code_hash]
  }
}

resource "aws_lambda_function_url" "web" {
  function_name      = aws_lambda_function.web.function_name
  authorization_type = "NONE"
}

# Migration function (creates the app database role, applies migrations, seeds data)

resource "aws_iam_role" "migrate" {
  name               = "${var.name}-migrate"
  assume_role_policy = data.aws_iam_policy_document.lambda_trust.json
}

resource "aws_iam_role_policy_attachment" "migrate_vpc" {
  role       = aws_iam_role.migrate.name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AWSLambdaVPCAccessExecutionRole"
}

data "aws_iam_policy_document" "migrate" {
  statement {
    actions   = ["secretsmanager:GetSecretValue"]
    resources = [var.db_master_secret_arn]
  }
}

resource "aws_iam_role_policy" "migrate" {
  name   = "read-database-master-secret"
  role   = aws_iam_role.migrate.id
  policy = data.aws_iam_policy_document.migrate.json
}

resource "aws_cloudwatch_log_group" "migrate" {
  name              = "/aws/lambda/${var.name}-migrate"
  retention_in_days = var.log_retention_days
}

resource "aws_lambda_function" "migrate" {
  function_name = "${var.name}-migrate"
  role          = aws_iam_role.migrate.arn
  runtime       = "nodejs22.x"
  architectures = ["arm64"]
  handler       = "migrate.handler"
  memory_size   = 512
  timeout       = 120

  filename         = data.archive_file.migrate_placeholder.output_path
  source_code_hash = data.archive_file.migrate_placeholder.output_base64sha256

  vpc_config {
    subnet_ids         = var.subnet_ids
    security_group_ids = [aws_security_group.app.id]
  }

  environment {
    variables = {
      DB_HOST             = var.db_address
      DB_PORT             = tostring(var.db_port)
      DB_NAME             = var.db_name
      MASTER_SECRET_ARN   = var.db_master_secret_arn
      APP_DB_USER         = var.app_db_user
      NODE_EXTRA_CA_CERTS = "/var/task/rds-global-bundle.pem"
    }
  }

  depends_on = [aws_cloudwatch_log_group.migrate, aws_iam_role_policy_attachment.migrate_vpc]

  lifecycle {
    ignore_changes = [filename, source_code_hash]
  }
}

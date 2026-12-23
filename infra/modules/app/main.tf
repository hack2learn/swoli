data "aws_caller_identity" "current" {}
data "aws_region" "current" {}

# CloudFront adds this header to every request it forwards. The app rejects requests without it,
# so the Lambda function URL cannot be used to bypass CloudFront (and its password on staging).
resource "random_password" "origin_secret" {
  length  = 40
  special = false
}

# Signs the sign-up form's proof-of-work challenges (ALTCHA).
resource "random_password" "captcha_secret" {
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

# Placeholder code. CI replaces it on every deploy (see .github/workflows/deploy.yml).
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

data "archive_file" "importer_placeholder" {
  type        = "zip"
  output_path = "${path.module}/.importer-placeholder.zip"

  source {
    filename = "handler.mjs"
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

# Place search ("Berlin", "10001") goes through Amazon Location from the server, so visitors' searches
# are not sent to a third party and the permission never reaches the browser.
data "aws_iam_policy_document" "web_places" {
  statement {
    actions   = ["geo-places:Geocode"]
    resources = ["arn:aws:geo-places:${data.aws_region.current.region}::provider/default"]
  }
}

resource "aws_iam_role_policy" "web_places" {
  name   = "place-search"
  role   = aws_iam_role.web.id
  policy = data.aws_iam_policy_document.web_places.json
}

resource "aws_iam_role_policy" "web" {
  name   = "database-access"
  role   = aws_iam_role.web.id
  policy = data.aws_iam_policy_document.web.json
}

# The feedback form may send only from mail_from and only to feedback_to, so the role cannot be used to spam.
data "aws_iam_policy_document" "web_feedback" {
  statement {
    actions = ["ses:SendEmail"]
    resources = [
      "arn:aws:ses:${data.aws_region.current.region}:${data.aws_caller_identity.current.account_id}:identity/${split("@", var.mail_from)[1]}",
      "arn:aws:ses:${data.aws_region.current.region}:${data.aws_caller_identity.current.account_id}:identity/${var.feedback_to}",
    ]

    condition {
      test     = "StringEquals"
      variable = "ses:FromAddress"
      values   = [var.mail_from]
    }

    condition {
      test     = "ForAllValues:StringEquals"
      variable = "ses:Recipients"
      values   = [var.feedback_to]
    }
  }
}

resource "aws_iam_role_policy" "web_feedback" {
  name   = "send-feedback"
  role   = aws_iam_role.web.id
  policy = data.aws_iam_policy_document.web_feedback.json
}

resource "aws_cloudwatch_log_group" "web" {
  name              = "/aws/lambda/${var.name}-web"
  retention_in_days = var.log_retention_days
}

resource "aws_lambda_function" "web" {
  function_name = "${var.name}-web"
  role          = aws_iam_role.web.arn
  runtime       = var.lambda_runtime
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
      CAPTCHA_SECRET               = random_password.captcha_secret.result
      NODE_EXTRA_CA_CERTS          = "/var/task/rds-global-bundle.pem"
      MAP_REGION                   = data.aws_region.current.region
      MAP_API_KEY                  = var.map_api_key == null ? "" : var.map_api_key
      MAIL_FROM                    = var.mail_from
      FEEDBACK_TO                  = var.feedback_to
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
  runtime       = var.lambda_runtime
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
      IMPORTER_DB_USER    = var.importer_db_user
      NODE_EXTRA_CA_CERTS = "/var/task/rds-global-bundle.pem"
    }
  }

  depends_on = [aws_cloudwatch_log_group.migrate, aws_iam_role_policy_attachment.migrate_vpc]

  lifecycle {
    ignore_changes = [filename, source_code_hash]
  }
}

# Meeting importer (refreshes meetings from their sources on a schedule)

resource "aws_iam_role" "importer" {
  name               = "${var.name}-importer"
  assume_role_policy = data.aws_iam_policy_document.lambda_trust.json
}

resource "aws_iam_role_policy_attachment" "importer_vpc" {
  role       = aws_iam_role.importer.name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AWSLambdaVPCAccessExecutionRole"
}

data "aws_iam_policy_document" "importer" {
  statement {
    actions   = ["rds-db:connect"]
    resources = ["arn:aws:rds-db:${data.aws_region.current.region}:${data.aws_caller_identity.current.account_id}:dbuser:${var.db_resource_id}/${var.importer_db_user}"]
  }

  # A full import that runs out of time hands the rest to a new invocation of itself. The ARN is built
  # as a string because the function depends on this role.
  statement {
    actions   = ["lambda:InvokeFunction"]
    resources = ["arn:aws:lambda:${data.aws_region.current.region}:${data.aws_caller_identity.current.account_id}:function:${var.name}-importer"]
  }
}

resource "aws_iam_role_policy" "importer" {
  name   = "database-access"
  role   = aws_iam_role.importer.id
  policy = data.aws_iam_policy_document.importer.json
}

resource "aws_cloudwatch_log_group" "importer" {
  name              = "/aws/lambda/${var.name}-importer"
  retention_in_days = var.log_retention_days
}

resource "aws_lambda_function" "importer" {
  function_name = "${var.name}-importer"
  role          = aws_iam_role.importer.arn
  runtime       = var.lambda_runtime
  architectures = ["arm64"]
  handler       = "handler.handler"
  memory_size   = 1024
  timeout       = 900

  filename         = data.archive_file.importer_placeholder.output_path
  source_code_hash = data.archive_file.importer_placeholder.output_base64sha256

  vpc_config {
    subnet_ids         = var.subnet_ids
    security_group_ids = [aws_security_group.app.id]
  }

  environment {
    variables = {
      DB_HOST             = var.db_address
      DB_PORT             = tostring(var.db_port)
      DB_NAME             = var.db_name
      DB_USER             = var.importer_db_user
      NODE_EXTRA_CA_CERTS = "/var/task/rds-global-bundle.pem"
      REACHOUT_API_KEY    = var.reachout_api_key == null ? "" : var.reachout_api_key
      IMPORT_CAP_MAIN     = var.import_cap_main == null ? "" : tostring(var.import_cap_main)
      IMPORT_CAP_OTHER    = var.import_cap_other == null ? "" : tostring(var.import_cap_other)
    }
  }

  depends_on = [aws_cloudwatch_log_group.importer, aws_iam_role_policy_attachment.importer_vpc]

  lifecycle {
    ignore_changes = [filename, source_code_hash]
  }
}

# The schedules and the importer's own hand-offs are asynchronous invocations. Lambda would retry a failed
# one twice, starting duplicate chains of the same import, so failures are left to the alarms instead.
resource "aws_lambda_function_event_invoke_config" "importer" {
  function_name                = aws_lambda_function.importer.function_name
  maximum_retry_attempts       = 0
  maximum_event_age_in_seconds = 3600
}

data "aws_iam_policy_document" "scheduler_trust" {
  statement {
    actions = ["sts:AssumeRole"]

    principals {
      type        = "Service"
      identifiers = ["scheduler.amazonaws.com"]
    }
  }
}

resource "aws_iam_role" "scheduler" {
  name               = "${var.name}-import-scheduler"
  assume_role_policy = data.aws_iam_policy_document.scheduler_trust.json
}

data "aws_iam_policy_document" "scheduler" {
  statement {
    actions   = ["lambda:InvokeFunction"]
    resources = [aws_lambda_function.importer.arn]
  }
}

resource "aws_iam_role_policy" "scheduler" {
  name   = "invoke-importer"
  role   = aws_iam_role.scheduler.id
  policy = data.aws_iam_policy_document.scheduler.json
}

resource "aws_scheduler_schedule" "importer" {
  name                = "${var.name}-import-meetings"
  schedule_expression = var.import_schedule

  flexible_time_window {
    mode = "OFF"
  }

  target {
    arn      = aws_lambda_function.importer.arn
    role_arn = aws_iam_role.scheduler.arn
    input    = jsonencode({ skip = ["AA"] })

    retry_policy {
      maximum_retry_attempts = 0
    }
  }
}

resource "aws_scheduler_schedule" "importer_large" {
  name                = "${var.name}-import-large-fellowships"
  schedule_expression = var.large_import_schedule

  flexible_time_window {
    mode = "OFF"
  }

  target {
    arn      = aws_lambda_function.importer.arn
    role_arn = aws_iam_role.scheduler.arn
    input    = jsonencode({ sources = ["reachout"], fellowships = ["AA"] })

    retry_policy {
      maximum_retry_attempts = 0
    }
  }
}

resource "aws_scheduler_schedule" "importer_health" {
  name                = "${var.name}-import-health-topics"
  schedule_expression = var.health_import_schedule

  flexible_time_window {
    mode = "OFF"
  }

  target {
    arn      = aws_lambda_function.importer.arn
    role_arn = aws_iam_role.scheduler.arn
    input    = jsonencode({ sources = ["medlineplus"] })

    retry_policy {
      maximum_retry_attempts = 0
    }
  }
}

resource "aws_scheduler_schedule" "importer_events" {
  name                = "${var.name}-import-events"
  schedule_expression = var.events_import_schedule

  flexible_time_window {
    mode = "OFF"
  }

  target {
    arn      = aws_lambda_function.importer.arn
    role_arn = aws_iam_role.scheduler.arn
    input    = jsonencode({ sources = ["events"] })

    retry_policy {
      maximum_retry_attempts = 0
    }
  }
}

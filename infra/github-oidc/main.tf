locals {
  # This repo uses GitHub's immutable subject claims (owner and repo IDs), which survive renames
  # and cannot be claimed by a recreated repo with the same name.
  # See: gh api repos/hack2learn/swoli/actions/oidc/customization/sub
  repo_sub = "repo:hack2learn@822679/swoli@1486221364"

  # One deploy role per GitHub environment (the key is the environment's name).
  deploy_envs = {
    staging    = { role = "swoli-github-deploy-staging", state = data.terraform_remote_state.staging.outputs }
    production = { role = "swoli-github-deploy-prod", state = data.terraform_remote_state.prod.outputs }
  }
}

data "aws_caller_identity" "current" {}

data "terraform_remote_state" "staging" {
  backend = "s3"

  config = {
    bucket = "swoli-tofu-state-569366760310"
    key    = "staging/terraform.tfstate"
    region = "us-east-1"
  }
}

data "terraform_remote_state" "prod" {
  backend = "s3"

  config = {
    bucket = "swoli-tofu-state-569366760310"
    key    = "prod/terraform.tfstate"
    region = "us-east-1"
  }
}

resource "aws_iam_openid_connect_provider" "github" {
  url            = "https://token.actions.githubusercontent.com"
  client_id_list = ["sts.amazonaws.com"]
}

# Deploys the build to one environment. Only jobs running in that GitHub environment can assume it, and
# each environment only allows the main branch (the repo is public, so pull requests must never get
# deploy access). Production also needs a reviewer's approval.
data "aws_iam_policy_document" "trust" {
  for_each = local.deploy_envs

  statement {
    actions = ["sts:AssumeRoleWithWebIdentity"]

    principals {
      type        = "Federated"
      identifiers = [aws_iam_openid_connect_provider.github.arn]
    }

    condition {
      test     = "StringEquals"
      variable = "token.actions.githubusercontent.com:aud"
      values   = ["sts.amazonaws.com"]
    }

    condition {
      test     = "StringEquals"
      variable = "token.actions.githubusercontent.com:sub"
      values   = ["${local.repo_sub}:environment:${each.key}"]
    }
  }
}

resource "aws_iam_role" "deploy" {
  for_each = local.deploy_envs

  name                 = each.value.role
  assume_role_policy   = data.aws_iam_policy_document.trust[each.key].json
  max_session_duration = 3600
}

data "aws_iam_policy_document" "deploy" {
  for_each = local.deploy_envs

  statement {
    actions   = ["s3:ListBucket"]
    resources = ["arn:aws:s3:::${each.value.state.bucket}"]
  }

  statement {
    actions   = ["s3:PutObject", "s3:DeleteObject", "s3:GetObject"]
    resources = ["arn:aws:s3:::${each.value.state.bucket}/*"]
  }

  statement {
    actions = ["lambda:UpdateFunctionCode", "lambda:GetFunction", "lambda:GetFunctionConfiguration"]
    resources = [
      each.value.state.web_function_arn,
      each.value.state.migrate_function_arn,
      each.value.state.importer_function_arn,
    ]
  }

  statement {
    actions   = ["lambda:InvokeFunction"]
    resources = [each.value.state.migrate_function_arn]
  }

  statement {
    actions   = ["cloudfront:CreateInvalidation"]
    resources = ["arn:aws:cloudfront::${data.aws_caller_identity.current.account_id}:distribution/${each.value.state.distribution_id}"]
  }

  # Only environments with a www site (production) mirror static files there.
  dynamic "statement" {
    for_each = lookup(each.value.state, "www_bucket", null) == null ? [] : [1]
    content {
      actions   = ["s3:ListBucket"]
      resources = ["arn:aws:s3:::${each.value.state.www_bucket}"]
    }
  }

  dynamic "statement" {
    for_each = lookup(each.value.state, "www_bucket", null) == null ? [] : [1]
    content {
      actions   = ["s3:PutObject", "s3:DeleteObject", "s3:GetObject"]
      resources = ["arn:aws:s3:::${each.value.state.www_bucket}/*"]
    }
  }

  dynamic "statement" {
    for_each = lookup(each.value.state, "www_distribution_id", null) == null ? [] : [1]
    content {
      actions   = ["cloudfront:CreateInvalidation"]
      resources = ["arn:aws:cloudfront::${data.aws_caller_identity.current.account_id}:distribution/${each.value.state.www_distribution_id}"]
    }
  }
}

resource "aws_iam_role_policy" "deploy" {
  for_each = local.deploy_envs

  name   = "deploy-${each.key}"
  role   = aws_iam_role.deploy[each.key].id
  policy = data.aws_iam_policy_document.deploy[each.key].json
}

moved {
  from = aws_iam_role.deploy_staging
  to   = aws_iam_role.deploy["staging"]
}

moved {
  from = aws_iam_role_policy.deploy_staging
  to   = aws_iam_role_policy.deploy["staging"]
}

output "deploy_staging_role_arn" {
  value = aws_iam_role.deploy["staging"].arn
}

output "deploy_prod_role_arn" {
  value = aws_iam_role.deploy["production"].arn
}

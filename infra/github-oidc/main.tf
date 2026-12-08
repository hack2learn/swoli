locals {
  # This repo uses GitHub's immutable subject claims (owner and repo IDs), which survive renames
  # and cannot be claimed by a recreated repo with the same name.
  # See: gh api repos/hack2learn/swoli/actions/oidc/customization/sub
  repo_sub = "repo:hack2learn@822679/swoli@1486221364"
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

resource "aws_iam_openid_connect_provider" "github" {
  url            = "https://token.actions.githubusercontent.com"
  client_id_list = ["sts.amazonaws.com"]
}

# Deploys the Astro build to staging. Only workflows running on the main branch of this repo
# can assume it (the repo is public, so pull requests must never get deploy access).
data "aws_iam_policy_document" "staging_trust" {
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
      values   = ["${local.repo_sub}:ref:refs/heads/main"]
    }
  }
}

resource "aws_iam_role" "deploy_staging" {
  name                 = "swoli-github-deploy-staging"
  assume_role_policy   = data.aws_iam_policy_document.staging_trust.json
  max_session_duration = 3600
}

data "aws_iam_policy_document" "deploy_staging" {
  statement {
    actions   = ["s3:ListBucket"]
    resources = ["arn:aws:s3:::${data.terraform_remote_state.staging.outputs.bucket}"]
  }

  statement {
    actions   = ["s3:PutObject", "s3:DeleteObject", "s3:GetObject"]
    resources = ["arn:aws:s3:::${data.terraform_remote_state.staging.outputs.bucket}/*"]
  }

  statement {
    actions = ["lambda:UpdateFunctionCode", "lambda:GetFunction", "lambda:GetFunctionConfiguration"]
    resources = [
      data.terraform_remote_state.staging.outputs.web_function_arn,
      data.terraform_remote_state.staging.outputs.migrate_function_arn,
      data.terraform_remote_state.staging.outputs.importer_function_arn,
    ]
  }

  statement {
    actions   = ["lambda:InvokeFunction"]
    resources = [data.terraform_remote_state.staging.outputs.migrate_function_arn]
  }

  statement {
    actions   = ["cloudfront:CreateInvalidation"]
    resources = ["arn:aws:cloudfront::${data.aws_caller_identity.current.account_id}:distribution/${data.terraform_remote_state.staging.outputs.distribution_id}"]
  }
}

resource "aws_iam_role_policy" "deploy_staging" {
  name   = "deploy-staging"
  role   = aws_iam_role.deploy_staging.id
  policy = data.aws_iam_policy_document.deploy_staging.json
}

output "deploy_staging_role_arn" {
  value = aws_iam_role.deploy_staging.arn
}

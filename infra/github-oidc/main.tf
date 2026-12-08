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

# Applies the staging infrastructure (`tofu apply`) from the "Infrastructure (staging)" workflow.
#
# This role is far more powerful than the deploy role above, so it is kept apart from it and is limited:
# - Only a job that runs in the "staging-infra" GitHub environment can assume it. That environment accepts
#   only the main branch and needs a reviewer's approval for every run.
# - It works only with the services staging uses, only on swoli-* IAM roles, and only on staging's own state.
# - It cannot change the GitHub roles (so it cannot widen itself), and the only managed IAM policy it may
#   attach is the one the Lambda functions need.
# Anyone who can approve a run of that workflow can change staging's infrastructure, so keep the environment's
# reviewers few.
locals {
  infra_environment = "staging-infra"
  state_bucket      = "swoli-tofu-state-569366760310"
  account_id        = data.aws_caller_identity.current.account_id
}

data "aws_iam_policy_document" "infra_staging_trust" {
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
      values   = ["${local.repo_sub}:environment:${local.infra_environment}"]
    }
  }
}

resource "aws_iam_role" "infra_staging" {
  name                 = "swoli-github-infra-staging"
  assume_role_policy   = data.aws_iam_policy_document.infra_staging_trust.json
  max_session_duration = 3600
}

data "aws_iam_policy_document" "infra_staging" {
  # The services the staging stack is made of. (Their resources are created by name or ID, so the
  # actions cannot be narrowed to resources.)
  statement {
    sid = "StagingServices"
    actions = [
      "acm:*",
      "cloudfront:*",
      "ec2:*",
      "lambda:*",
      "logs:*",
      "rds:*",
      "route53:*",
      "scheduler:*",
      "secretsmanager:DescribeSecret",
      "secretsmanager:GetResourcePolicy",
    ]
    resources = ["*"]
  }

  statement {
    sid       = "MapKey"
    actions   = ["geo:*"]
    resources = ["arn:aws:geo:us-east-1:${local.account_id}:api-key/swoli-*"]
  }

  statement {
    sid       = "SiteBucket"
    actions   = ["s3:*"]
    resources = ["arn:aws:s3:::soberwayoflife-staging-site-*", "arn:aws:s3:::soberwayoflife-staging-site-*/*"]
  }

  # Staging's own state and lock file, and nothing else in the state bucket.
  statement {
    sid       = "StateList"
    actions   = ["s3:ListBucket"]
    resources = ["arn:aws:s3:::${local.state_bucket}"]
    condition {
      test     = "StringLike"
      variable = "s3:prefix"
      values   = ["staging/*"]
    }
  }

  statement {
    sid       = "StateObjects"
    actions   = ["s3:GetObject", "s3:PutObject", "s3:DeleteObject"]
    resources = ["arn:aws:s3:::${local.state_bucket}/staging/*"]
  }

  statement {
    sid = "Roles"
    actions = [
      "iam:CreateRole",
      "iam:DeleteRole",
      "iam:GetRole",
      "iam:UpdateRole",
      "iam:UpdateAssumeRolePolicy",
      "iam:TagRole",
      "iam:UntagRole",
      "iam:ListRoleTags",
      "iam:PutRolePolicy",
      "iam:DeleteRolePolicy",
      "iam:GetRolePolicy",
      "iam:ListRolePolicies",
      "iam:AttachRolePolicy",
      "iam:DetachRolePolicy",
      "iam:ListAttachedRolePolicies",
      "iam:ListInstanceProfilesForRole",
      "iam:PassRole",
    ]
    resources = ["arn:aws:iam::${local.account_id}:role/swoli-*"]
  }

  statement {
    sid       = "ServiceLinkedRoles"
    actions   = ["iam:CreateServiceLinkedRole"]
    resources = ["*"]
  }

  statement {
    sid       = "NotTheGithubRoles"
    effect    = "Deny"
    actions   = ["iam:*"]
    resources = ["arn:aws:iam::${local.account_id}:role/swoli-github-*"]
  }

  statement {
    sid       = "OnlyTheLambdaManagedPolicy"
    effect    = "Deny"
    actions   = ["iam:AttachRolePolicy"]
    resources = ["*"]
    condition {
      test     = "ArnNotEquals"
      variable = "iam:PolicyARN"
      values   = ["arn:aws:iam::aws:policy/service-role/AWSLambdaVPCAccessExecutionRole"]
    }
  }
}

resource "aws_iam_role_policy" "infra_staging" {
  name   = "infra-staging"
  role   = aws_iam_role.infra_staging.id
  policy = data.aws_iam_policy_document.infra_staging.json
}

output "infra_staging_role_arn" {
  value = aws_iam_role.infra_staging.arn
}

output "deploy_staging_role_arn" {
  value = aws_iam_role.deploy_staging.arn
}

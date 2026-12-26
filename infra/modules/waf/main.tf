# Web ACL for the CloudFront distribution. Only metrics are kept: requests are not sampled or logged, so
# visitors' IP addresses are never stored.

locals {
  managed_rules = {
    "ip-reputation"    = { priority = 0, rule_group = "AWSManagedRulesAmazonIpReputationList" }
    "common"           = { priority = 1, rule_group = "AWSManagedRulesCommonRuleSet" }
    "known-bad-inputs" = { priority = 2, rule_group = "AWSManagedRulesKnownBadInputsRuleSet" }
  }

  # Sign-in, sign-up and account recovery endpoints (POST only).
  sign_in_paths = [
    { match = "STARTS_WITH", value = "/api/v1/auth/" },
    { match = "ENDS_WITH", value = "/login" },
    { match = "ENDS_WITH", value = "/signup" },
    { match = "ENDS_WITH", value = "/recover" },
  ]
}

resource "aws_wafv2_web_acl" "this" {
  name  = var.name
  scope = "CLOUDFRONT"

  default_action {
    allow {}
  }

  dynamic "rule" {
    for_each = local.managed_rules

    content {
      name     = rule.key
      priority = rule.value.priority

      override_action {
        none {}
      }

      statement {
        managed_rule_group_statement {
          vendor_name = "AWS"
          name        = rule.value.rule_group
        }
      }

      visibility_config {
        cloudwatch_metrics_enabled = true
        sampled_requests_enabled   = false
        metric_name                = "${var.name}-${rule.key}"
      }
    }
  }

  # The real limit on password guessing; the app's in-memory limiter only sees one Lambda instance.
  rule {
    name     = "sign-in-rate"
    priority = 3

    action {
      block {}
    }

    statement {
      rate_based_statement {
        limit                 = 50
        evaluation_window_sec = 300
        aggregate_key_type    = "IP"

        scope_down_statement {
          and_statement {
            statement {
              byte_match_statement {
                search_string         = "POST"
                positional_constraint = "EXACTLY"

                field_to_match {
                  method {}
                }

                text_transformation {
                  priority = 0
                  type     = "NONE"
                }
              }
            }

            statement {
              or_statement {
                dynamic "statement" {
                  for_each = local.sign_in_paths

                  content {
                    byte_match_statement {
                      search_string         = statement.value.value
                      positional_constraint = statement.value.match

                      field_to_match {
                        uri_path {}
                      }

                      text_transformation {
                        priority = 0
                        type     = "NONE"
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }
    }

    visibility_config {
      cloudwatch_metrics_enabled = true
      sampled_requests_enabled   = false
      metric_name                = "${var.name}-sign-in-rate"
    }
  }

  rule {
    name     = "rate"
    priority = 4

    action {
      block {}
    }

    statement {
      rate_based_statement {
        limit                 = 2000
        evaluation_window_sec = 300
        aggregate_key_type    = "IP"
      }
    }

    visibility_config {
      cloudwatch_metrics_enabled = true
      sampled_requests_enabled   = false
      metric_name                = "${var.name}-rate"
    }
  }

  # Feedback posts each send an email; a low limit keeps one address from flooding the inbox.
  rule {
    name     = "feedback-rate"
    priority = 5

    action {
      block {}
    }

    statement {
      rate_based_statement {
        limit                 = 10
        evaluation_window_sec = 600
        aggregate_key_type    = "IP"

        scope_down_statement {
          and_statement {
            statement {
              byte_match_statement {
                search_string         = "POST"
                positional_constraint = "EXACTLY"

                field_to_match {
                  method {}
                }

                text_transformation {
                  priority = 0
                  type     = "NONE"
                }
              }
            }

            statement {
              byte_match_statement {
                search_string         = "/feedback"
                positional_constraint = "ENDS_WITH"

                field_to_match {
                  uri_path {}
                }

                text_transformation {
                  priority = 0
                  type     = "NONE"
                }
              }
            }
          }
        }
      }
    }

    visibility_config {
      cloudwatch_metrics_enabled = true
      sampled_requests_enabled   = false
      metric_name                = "${var.name}-feedback-rate"
    }
  }

  # Public API reads (meetings, readings, events) have no per-endpoint limit; this caps scraping per IP.
  rule {
    name     = "api-rate"
    priority = 6

    action {
      block {}
    }

    statement {
      rate_based_statement {
        limit                 = 1000
        evaluation_window_sec = 300
        aggregate_key_type    = "IP"

        scope_down_statement {
          byte_match_statement {
            search_string         = "/api/"
            positional_constraint = "STARTS_WITH"

            field_to_match {
              uri_path {}
            }

            text_transformation {
              priority = 0
              type     = "NONE"
            }
          }
        }
      }
    }

    visibility_config {
      cloudwatch_metrics_enabled = true
      sampled_requests_enabled   = false
      metric_name                = "${var.name}-api-rate"
    }
  }
  visibility_config {
    cloudwatch_metrics_enabled = true
    sampled_requests_enabled   = false
    metric_name                = var.name
  }
}

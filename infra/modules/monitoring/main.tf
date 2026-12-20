data "aws_region" "current" {}

resource "aws_sns_topic" "alarms" {
  name = "${var.name}-alarms"
}

resource "aws_sns_topic_subscription" "email" {
  topic_arn = aws_sns_topic.alarms.arn
  protocol  = "email"
  endpoint  = var.alarm_email
}

# The importer logs one JSON summary per invocation; `failed` counts the sources that could not be read.
resource "aws_cloudwatch_log_metric_filter" "importer_failed" {
  name           = "${var.name}-importer-failed-sources"
  log_group_name = var.importer_log_group_name
  pattern        = "{ $.failed > 0 }"

  metric_transformation {
    name      = "${var.name}-importer-failed-sources"
    namespace = "Swoli"
    value     = "$.failed"
  }
}

locals {
  alarms = {
    web-errors = {
      description = "The web Lambda is failing requests."
      namespace   = "AWS/Lambda"
      metric      = "Errors"
      dimensions  = { FunctionName = var.web_function_name }
      statistic   = "Sum"
      comparison  = "GreaterThanOrEqualToThreshold"
      threshold   = 5
      periods     = 1
      period      = 300
      actions     = []
    }
    web-throttles = {
      description = "The web Lambda is being throttled (account concurrency limit)."
      namespace   = "AWS/Lambda"
      metric      = "Throttles"
      dimensions  = { FunctionName = var.web_function_name }
      statistic   = "Sum"
      comparison  = "GreaterThanOrEqualToThreshold"
      threshold   = 1
      periods     = 1
      period      = 300
      actions     = []
    }
    importer-errors = {
      description = "The importer Lambda crashed or could not hand off to its next invocation."
      namespace   = "AWS/Lambda"
      metric      = "Errors"
      dimensions  = { FunctionName = var.importer_function_name }
      statistic   = "Sum"
      comparison  = "GreaterThanOrEqualToThreshold"
      threshold   = 1
      periods     = 1
      period      = 3600
      actions     = []
    }
    importer-failed-sources = {
      description = "A meeting source could not be imported (see the importer's logs)."
      namespace   = "Swoli"
      metric      = aws_cloudwatch_log_metric_filter.importer_failed.metric_transformation[0].name
      dimensions  = {}
      statistic   = "Sum"
      comparison  = "GreaterThanOrEqualToThreshold"
      threshold   = 1
      periods     = 1
      period      = 3600
      actions     = []
    }
    cdn-5xx = {
      description = "More than 5% of CloudFront responses are server errors."
      namespace   = "AWS/CloudFront"
      metric      = "5xxErrorRate"
      dimensions  = { DistributionId = var.distribution_id, Region = "Global" }
      statistic   = "Average"
      comparison  = "GreaterThanThreshold"
      threshold   = 5
      periods     = 2
      period      = 300
      actions     = []
    }
    db-storage = {
      description = "The database has less than 5 GB of free storage."
      namespace   = "AWS/RDS"
      metric      = "FreeStorageSpace"
      dimensions  = { DBInstanceIdentifier = var.db_identifier }
      statistic   = "Minimum"
      comparison  = "LessThanThreshold"
      threshold   = 5e9
      periods     = 1
      period      = 300
      actions     = []
    }
    db-cpu = {
      description = "The database CPU has been above 80% for 15 minutes."
      namespace   = "AWS/RDS"
      metric      = "CPUUtilization"
      dimensions  = { DBInstanceIdentifier = var.db_identifier }
      statistic   = "Average"
      comparison  = "GreaterThanThreshold"
      threshold   = 80
      periods     = 3
      period      = 300
      actions     = []
    }
    # The web Lambda reaches Amazon Location (place search) through the NAT instance.
    nat-system = {
      description = "The NAT instance's host failed; EC2 is recovering it."
      namespace   = "AWS/EC2"
      metric      = "StatusCheckFailed_System"
      dimensions  = { InstanceId = var.nat_instance_id }
      statistic   = "Maximum"
      comparison  = "GreaterThanOrEqualToThreshold"
      threshold   = 1
      periods     = 2
      period      = 60
      actions     = ["arn:aws:automate:${data.aws_region.current.region}:ec2:recover"]
    }
    nat-instance = {
      description = "The NAT instance stopped responding; EC2 is rebooting it."
      namespace   = "AWS/EC2"
      metric      = "StatusCheckFailed_Instance"
      dimensions  = { InstanceId = var.nat_instance_id }
      statistic   = "Maximum"
      comparison  = "GreaterThanOrEqualToThreshold"
      threshold   = 1
      periods     = 3
      period      = 60
      actions     = ["arn:aws:automate:${data.aws_region.current.region}:ec2:reboot"]
    }
  }
}

resource "aws_cloudwatch_metric_alarm" "this" {
  for_each = local.alarms

  alarm_name          = "${var.name}-${each.key}"
  alarm_description   = each.value.description
  namespace           = each.value.namespace
  metric_name         = each.value.metric
  dimensions          = each.value.dimensions
  statistic           = each.value.statistic
  comparison_operator = each.value.comparison
  threshold           = each.value.threshold
  evaluation_periods  = each.value.periods
  period              = each.value.period
  treat_missing_data  = "notBreaching"
  alarm_actions       = concat([aws_sns_topic.alarms.arn], each.value.actions)
  ok_actions          = [aws_sns_topic.alarms.arn]
}

# Page views per visitor country, from the web Lambda's embedded metrics (see apps/web/src/lib/viewer-metrics.ts).
locals {
  country_search = "SEARCH('{Swoli/Web,Country} MetricName=\"PageViews\"', 'Sum', %d)"
}

resource "aws_cloudwatch_dashboard" "visitors" {
  dashboard_name = "${var.name}-visitors"
  dashboard_body = jsonencode({
    widgets = [
      {
        type   = "metric"
        x      = 0
        y      = 0
        width  = 8
        height = 6
        properties = {
          title  = "Page views, last 24 h"
          view   = "singleValue"
          stat   = "Sum"
          period = 86400
          start  = "-P1D"
          region = data.aws_region.current.region
          metrics = [
            [{ expression = format("SUM(%s)", format(local.country_search, 86400)), id = "e1", period = 86400 }],
            [{ expression = format(local.country_search, 86400), id = "s1", visible = false, period = 86400 }],
          ]
        }
      },
      {
        type   = "metric"
        x      = 8
        y      = 0
        width  = 16
        height = 6
        properties = {
          title  = "Page views by country, last 24 h"
          view   = "bar"
          stat   = "Sum"
          period = 86400
          start  = "-P1D"
          region = data.aws_region.current.region
          metrics = [
            [{ expression = format(local.country_search, 86400), id = "e2", label = "$${PROP('Dim.Country')}", period = 86400 }],
          ]
        }
      },
      {
        type   = "metric"
        x      = 0
        y      = 6
        width  = 24
        height = 8
        properties = {
          title   = "Page views by country, hourly, last 7 d"
          view    = "timeSeries"
          stacked = true
          stat    = "Sum"
          period  = 3600
          start   = "-P7D"
          region  = data.aws_region.current.region
          metrics = [
            [{ expression = format(local.country_search, 3600), id = "e3", label = "$${PROP('Dim.Country')}", period = 3600 }],
          ]
        }
      },
    ]
  })
}

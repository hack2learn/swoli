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

resource "aws_cloudwatch_dashboard" "performance" {
  dashboard_name = "${var.name}-performance"
  dashboard_body = jsonencode({
    widgets = [
      {
        type   = "metric"
        x      = 0
        y      = 0
        width  = 8
        height = 6
        properties = {
          title  = "Web Lambda duration, ms"
          view   = "timeSeries"
          period = 60
          start  = "-PT6H"
          region = data.aws_region.current.region
          metrics = [
            ["AWS/Lambda", "Duration", "FunctionName", var.web_function_name, { stat = "p50", label = "p50" }],
            ["AWS/Lambda", "Duration", "FunctionName", var.web_function_name, { stat = "p95", label = "p95" }],
            ["AWS/Lambda", "Duration", "FunctionName", var.web_function_name, { stat = "p99", label = "p99" }],
          ]
        }
      },
      {
        type   = "metric"
        x      = 8
        y      = 0
        width  = 8
        height = 6
        properties = {
          title  = "Importer Lambda duration, ms"
          view   = "timeSeries"
          period = 300
          start  = "-PT24H"
          region = data.aws_region.current.region
          metrics = [
            ["AWS/Lambda", "Duration", "FunctionName", var.importer_function_name, { stat = "p50", label = "p50" }],
            ["AWS/Lambda", "Duration", "FunctionName", var.importer_function_name, { stat = "p95", label = "p95" }],
            ["AWS/Lambda", "Duration", "FunctionName", var.importer_function_name, { stat = "p99", label = "p99" }],
          ]
        }
      },
      {
        type   = "metric"
        x      = 16
        y      = 0
        width  = 8
        height = 6
        properties = {
          title  = "Migrate Lambda duration, ms"
          view   = "timeSeries"
          period = 300
          start  = "-PT24H"
          region = data.aws_region.current.region
          metrics = [
            ["AWS/Lambda", "Duration", "FunctionName", var.migrate_function_name, { stat = "p50", label = "p50" }],
            ["AWS/Lambda", "Duration", "FunctionName", var.migrate_function_name, { stat = "p95", label = "p95" }],
            ["AWS/Lambda", "Duration", "FunctionName", var.migrate_function_name, { stat = "p99", label = "p99" }],
          ]
        }
      },
      {
        type   = "metric"
        x      = 0
        y      = 6
        width  = 6
        height = 6
        properties = {
          title  = "Web Lambda errors and throttles"
          view   = "timeSeries"
          period = 300
          start  = "-PT24H"
          region = data.aws_region.current.region
          metrics = [
            ["AWS/Lambda", "Errors", "FunctionName", var.web_function_name, { stat = "Sum" }],
            ["AWS/Lambda", "Throttles", "FunctionName", var.web_function_name, { stat = "Sum" }],
          ]
        }
      },
      {
        type   = "metric"
        x      = 6
        y      = 6
        width  = 6
        height = 6
        properties = {
          title  = "Web Lambda concurrent executions"
          view   = "timeSeries"
          period = 60
          start  = "-PT6H"
          region = data.aws_region.current.region
          metrics = [
            ["AWS/Lambda", "ConcurrentExecutions", "FunctionName", var.web_function_name, { stat = "Maximum" }],
          ]
        }
      },
      {
        type   = "metric"
        x      = 12
        y      = 6
        width  = 6
        height = 6
        properties = {
          title  = "Lambda duration average, ms"
          view   = "timeSeries"
          period = 300
          start  = "-PT24H"
          region = data.aws_region.current.region
          metrics = [
            ["AWS/Lambda", "Duration", "FunctionName", var.web_function_name, { stat = "Average" }],
            ["AWS/Lambda", "Duration", "FunctionName", var.importer_function_name, { stat = "Average" }],
            ["AWS/Lambda", "Duration", "FunctionName", var.migrate_function_name, { stat = "Average" }],
          ]
        }
      },
      {
        type   = "metric"
        x      = 18
        y      = 6
        width  = 6
        height = 6
        properties = {
          title  = "Lambda invocations"
          view   = "timeSeries"
          period = 300
          start  = "-PT24H"
          region = data.aws_region.current.region
          metrics = [
            ["AWS/Lambda", "Invocations", "FunctionName", var.web_function_name, { stat = "Sum" }],
            ["AWS/Lambda", "Invocations", "FunctionName", var.importer_function_name, { stat = "Sum" }],
            ["AWS/Lambda", "Invocations", "FunctionName", var.migrate_function_name, { stat = "Sum" }],
          ]
        }
      },
      {
        type   = "metric"
        x      = 0
        y      = 12
        width  = 12
        height = 6
        properties = {
          title  = "CloudFront beta origin latency and requests"
          view   = "timeSeries"
          period = 300
          start  = "-PT24H"
          region = data.aws_region.current.region
          metrics = [
            ["AWS/CloudFront", "OriginLatency", "DistributionId", var.distribution_id, "Region", "Global", { stat = "Average" }],
            ["AWS/CloudFront", "Requests", "DistributionId", var.distribution_id, "Region", "Global", { stat = "Sum" }],
          ]
        }
      },
      {
        type   = "metric"
        x      = 12
        y      = 12
        width  = 12
        height = 6
        properties = {
          title  = "CloudFront beta cache hit and 5xx"
          view   = "timeSeries"
          period = 300
          start  = "-PT24H"
          region = data.aws_region.current.region
          metrics = [
            ["AWS/CloudFront", "CacheHitRate", "DistributionId", var.distribution_id, "Region", "Global", { stat = "Average" }],
            ["AWS/CloudFront", "5xxErrorRate", "DistributionId", var.distribution_id, "Region", "Global", { stat = "Average" }],
          ]
        }
      },
      {
        type   = "metric"
        x      = 0
        y      = 18
        width  = 8
        height = 6
        properties = {
          title  = "Database CPU and connections"
          view   = "timeSeries"
          period = 300
          start  = "-PT24H"
          region = data.aws_region.current.region
          metrics = [
            ["AWS/RDS", "CPUUtilization", "DBInstanceIdentifier", var.db_identifier, { stat = "Average" }],
            ["AWS/RDS", "DatabaseConnections", "DBInstanceIdentifier", var.db_identifier, { stat = "Maximum" }],
          ]
        }
      },
      {
        type   = "metric"
        x      = 8
        y      = 18
        width  = 8
        height = 6
        properties = {
          title  = "Database read and write latency, s"
          view   = "timeSeries"
          period = 300
          start  = "-PT24H"
          region = data.aws_region.current.region
          metrics = [
            ["AWS/RDS", "ReadLatency", "DBInstanceIdentifier", var.db_identifier, { stat = "Average" }],
            ["AWS/RDS", "WriteLatency", "DBInstanceIdentifier", var.db_identifier, { stat = "Average" }],
          ]
        }
      },
      {
        type   = "metric"
        x      = 16
        y      = 18
        width  = 8
        height = 6
        properties = {
          title  = "Database freeable memory, bytes"
          view   = "timeSeries"
          period = 300
          start  = "-PT24H"
          region = data.aws_region.current.region
          metrics = [
            ["AWS/RDS", "FreeableMemory", "DBInstanceIdentifier", var.db_identifier, { stat = "Minimum" }],
          ]
        }
      },
      {
        type   = "metric"
        x      = 0
        y      = 24
        width  = 12
        height = 6
        properties = {
          title  = "NAT instance CPU, %"
          view   = "timeSeries"
          period = 300
          start  = "-PT24H"
          region = data.aws_region.current.region
          metrics = [
            ["AWS/EC2", "CPUUtilization", "InstanceId", var.nat_instance_id, { stat = "Average" }],
          ]
        }
      },
      {
        type   = "metric"
        x      = 12
        y      = 24
        width  = 12
        height = 6
        properties = {
          title  = "NAT instance network, bytes"
          view   = "timeSeries"
          period = 300
          start  = "-PT24H"
          region = data.aws_region.current.region
          metrics = [
            ["AWS/EC2", "NetworkIn", "InstanceId", var.nat_instance_id, { stat = "Sum" }],
            ["AWS/EC2", "NetworkOut", "InstanceId", var.nat_instance_id, { stat = "Sum" }],
          ]
        }
      },
    ]
  })
}

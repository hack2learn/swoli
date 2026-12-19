data "aws_route53_zone" "this" {
  name         = var.domain_name
  private_zone = false
}

# Sends the feedback form's emails from no-reply@<domain> (Easy DKIM, so mail passes DMARC alignment).
resource "aws_sesv2_email_identity" "domain" {
  email_identity = var.domain_name
}

resource "aws_route53_record" "ses_dkim" {
  count   = 3
  zone_id = data.aws_route53_zone.this.zone_id
  name    = "${aws_sesv2_email_identity.domain.dkim_signing_attributes[0].tokens[count.index]}._domainkey.${var.domain_name}"
  type    = "CNAME"
  ttl     = 1800
  records = ["${aws_sesv2_email_identity.domain.dkim_signing_attributes[0].tokens[count.index]}.dkim.amazonses.com"]
}

resource "aws_route53_record" "dmarc" {
  zone_id = data.aws_route53_zone.this.zone_id
  name    = "_dmarc.${var.domain_name}"
  type    = "TXT"
  ttl     = 1800
  records = ["v=DMARC1; p=none"]
}

# While the account is in the SES sandbox, recipients must be verified too. AWS emails a link to this
# address; someone must click it once.
resource "aws_sesv2_email_identity" "feedback_to" {
  email_identity = var.feedback_to
}

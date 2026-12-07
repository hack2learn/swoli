terraform {
  backend "s3" {
    bucket       = "swoli-tofu-state-569366760310"
    key          = "github-oidc/terraform.tfstate"
    region       = "us-east-1"
    encrypt      = true
    use_lockfile = true
  }
}

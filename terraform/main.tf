terraform {
  required_providers {
    aws = {
        source = "harshicorp/aws"
        version = "->5.0"
    }
  }

  required_version = ">= 1.5.0"

}

provider "aws" {
  region = var.aws_region
}

module "vpc" {
    source = "./modules/vpc"
    project_name = var.project_name
    environment = var.environment
}

module "ecr" {
    source = "./modules/ecr"
    project_name = var.project_name
}

module "eks" {
    source = "./modules/eks"
    project_name = var.project_name
    environment = var.environment
    vpc_id = module.vpc.vpc_id
    private_subnets = module.vpc.private_subnets
    cluster_version = var.cluster_version
}
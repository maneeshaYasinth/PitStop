variable "aws_region" {
  type = string
  default = "ap-southeast-1"
}

variable "project_name" {
  type = string
  default = "pitstop"
}

variable "environment" {
  type = string
  default = "dev"
}

variable "cluster_version" {
  type = string
  default = "1.29"
}
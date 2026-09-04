import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  const samples = [
    {
      id: 'sample-microservices',
      name: 'E-Commerce Microservices Stack (Terraform Plan JSON)',
      description: 'Production infrastructure upgrade adding an Application Load Balancer, 2x EC2 app workers, and an RDS Postgres database.',
      toolType: 'terraform',
      rawContent: JSON.stringify({
        format_version: '1.2',
        terraform_version: '1.7.5',
        resource_changes: [
          {
            address: 'aws_lb.main_alb',
            type: 'aws_lb',
            name: 'main_alb',
            change: {
              actions: ['create'],
              before: null,
              after: {
                load_balancer_type: 'application',
                internal: false,
                tags: { Environment: 'production', Project: 'Storefront', Owner: 'checkout-team' },
              },
            },
          },
          {
            address: 'aws_instance.api_worker_1',
            type: 'aws_instance',
            name: 'api_worker_1',
            change: {
              actions: ['create'],
              before: null,
              after: {
                instance_type: 't3.medium',
                root_block_device: { volume_size: 30, volume_type: 'gp3' },
                tags: { Environment: 'production', Project: 'Storefront', Owner: 'checkout-team' },
              },
            },
          },
          {
            address: 'aws_instance.api_worker_2',
            type: 'aws_instance',
            name: 'api_worker_2',
            change: {
              actions: ['create'],
              before: null,
              after: {
                instance_type: 't3.medium',
                root_block_device: { volume_size: 30, volume_type: 'gp3' },
                tags: { Environment: 'production', Project: 'Storefront', Owner: 'checkout-team' },
              },
            },
          },
          {
            address: 'aws_db_instance.postgres_db',
            type: 'aws_db_instance',
            name: 'postgres_db',
            change: {
              actions: ['create'],
              before: null,
              after: {
                instance_class: 'db.t3.medium',
                allocated_storage: 50,
                storage_type: 'gp3',
                multi_az: true,
                tags: { Environment: 'production', Project: 'Storefront', Owner: 'checkout-team' },
              },
            },
          },
        ],
      }, null, 2),
    },
    {
      id: 'sample-legacy-gp2',
      name: 'Legacy GP2 Migration (Policy Violations)',
      description: 'Contains legacy gp2 EBS volumes and missing enterprise governance tags. Flags FINOPS-001 and TAG-001 violations.',
      toolType: 'terraform',
      rawContent: JSON.stringify({
        format_version: '1.2',
        terraform_version: '1.7.5',
        resource_changes: [
          {
            address: 'aws_ebs_volume.legacy_database_disk',
            type: 'aws_ebs_volume',
            name: 'legacy_database_disk',
            change: {
              actions: ['create'],
              before: null,
              after: {
                size: 250,
                type: 'gp2', // Triggers FINOPS-001
                tags: {}, // Triggers TAG-001 (missing Environment, Owner, Project)
              },
            },
          },
          {
            address: 'aws_nat_gateway.dev_nat',
            type: 'aws_nat_gateway',
            name: 'dev_nat',
            change: {
              actions: ['create'],
              before: null,
              after: {
                tags: { Environment: 'staging' }, // Triggers FINOPS-003
              },
            },
          },
        ],
      }, null, 2),
    },
    {
      id: 'sample-expensive-gpu',
      name: 'AI Model Training Cluster (High-Cost Gatekeeper)',
      description: 'Attempts to spin up an expensive p3.2xlarge GPU machine ($2,233/mo) without FinOps lead authorization. Triggers critical FINOPS-002 block.',
      toolType: 'terraform',
      rawContent: JSON.stringify({
        format_version: '1.2',
        terraform_version: '1.7.5',
        resource_changes: [
          {
            address: 'aws_instance.deep_learning_trainer',
            type: 'aws_instance',
            name: 'deep_learning_trainer',
            change: {
              actions: ['create'],
              before: null,
              after: {
                instance_type: 'p3.2xlarge',
                root_block_device: { volume_size: 200, volume_type: 'gp3' },
                tags: { Environment: 'research', Project: 'LLM-FineTuning' },
              },
            },
          },
        ],
      }, null, 2),
    },
  ];

  return NextResponse.json({ success: true, samples });
}

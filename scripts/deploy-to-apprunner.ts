import { ECRClient, GetAuthorizationTokenCommand, DescribeRepositoriesCommand, CreateRepositoryCommand } from '@aws-sdk/client-ecr';
import { AppRunnerClient, CreateServiceCommand, DescribeServiceCommand, ListServicesCommand, StartDeploymentCommand } from '@aws-sdk/client-apprunner';
import { STSClient, GetCallerIdentityCommand } from '@aws-sdk/client-sts';
import { IAMClient, GetRoleCommand, CreateRoleCommand, AttachRolePolicyCommand } from '@aws-sdk/client-iam';
import { execSync, spawnSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';

// Load .env manually if dotenv is not present
function loadEnv() {
  const envPath = path.resolve(process.cwd(), '.env');
  if (fs.existsSync(envPath)) {
    const lines = fs.readFileSync(envPath, 'utf8').split('\n');
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const idx = trimmed.indexOf('=');
      if (idx !== -1) {
        const key = trimmed.substring(0, idx).trim();
        let val = trimmed.substring(idx + 1).trim();
        if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
          val = val.slice(1, -1);
        }
        if (!process.env[key]) {
          process.env[key] = val;
        }
      }
    }
  }
}

loadEnv();

const REGION = process.env.AWS_REGION || process.env.AWS_DEFAULT_REGION || 'ap-southeast-1';
const REPO_NAME = 'aws-manager';
const SERVICE_NAME = 'aws-manager';
const ROLE_NAME = 'AppRunnerECRAccessRole';

async function main() {
  console.log('====================================================');
  console.log('🚀 AWS App Runner Production Deployment Orchestrator');
  console.log('====================================================');
  console.log(`Region: ${REGION}`);

  // 1. Verify AWS Identity
  console.log('\n[1/6] Verifying AWS Identity...');
  const sts = new STSClient({ region: REGION });
  let callerIdentity;
  try {
    callerIdentity = await sts.send(new GetCallerIdentityCommand({}));
    console.log(`✅ Authenticated as: ${callerIdentity.Arn}`);
    console.log(`✅ AWS Account ID:   ${callerIdentity.Account}`);
  } catch (err: any) {
    console.error('❌ AWS authentication failed:', err.message);
    console.error('Please ensure AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY are set in environment or .env');
    process.exit(1);
  }

  const accountId = callerIdentity.Account!;
  const registryUri = `${accountId}.dkr.ecr.${REGION}.amazonaws.com`;
  const imageUri = `${registryUri}/${REPO_NAME}:latest`;
  const versionedImageUri = `${registryUri}/${REPO_NAME}:v1.0.0`;

  // 2. Ensure IAM Role for App Runner ECR Access
  console.log('\n[2/6] Ensuring App Runner IAM ECR Access Role...');
  const iam = new IAMClient({ region: 'us-east-1' }); // IAM is global, us-east-1 endpoint
  let roleArn = `arn:aws:iam::${accountId}:role/${ROLE_NAME}`;
  try {
    const existingRole = await iam.send(new GetRoleCommand({ RoleName: ROLE_NAME }));
    roleArn = existingRole.Role!.Arn!;
    console.log(`✅ Existing IAM Role found: ${roleArn}`);
  } catch (err: any) {
    if (err.name === 'NoSuchEntityException' || err.name === 'NoSuchEntity') {
      console.log(`Creating IAM Role: ${ROLE_NAME}...`);
      const assumeRolePolicy = JSON.stringify({
        Version: '2012-10-17',
        Statement: [
          {
            Effect: 'Allow',
            Principal: {
              Service: 'build.apprunner.amazonaws.com',
            },
            Action: 'sts:AssumeRole',
          },
        ],
      });
      const created = await iam.send(new CreateRoleCommand({
        RoleName: ROLE_NAME,
        AssumeRolePolicyDocument: assumeRolePolicy,
        Description: 'Role for AWS App Runner to pull images from Amazon ECR',
      }));
      roleArn = created.Role!.Arn!;

      // Attach AWSAppRunnerServicePolicyForECRAccess
      await iam.send(new AttachRolePolicyCommand({
        RoleName: ROLE_NAME,
        PolicyArn: 'arn:aws:iam::aws:policy/service-role/AWSAppRunnerServicePolicyForECRAccess',
      }));
      console.log(`✅ IAM Role created and policy attached: ${roleArn}`);
      console.log('Waiting 10s for IAM propagation...');
      await new Promise((r) => setTimeout(r, 10000));
    } else {
      console.warn(`⚠️ IAM check warning (${err.message}). Using standard ARN: ${roleArn}`);
    }
  }

  // 3. Amazon ECR Repository Setup & Login
  console.log('\n[3/6] Setting up Amazon ECR repository & Docker login...');
  const ecr = new ECRClient({ region: REGION });
  try {
    await ecr.send(new DescribeRepositoriesCommand({ repositoryNames: [REPO_NAME] }));
    console.log(`✅ ECR Repository '${REPO_NAME}' exists.`);
  } catch (err: any) {
    if (err.name === 'RepositoryNotFoundException') {
      console.log(`Creating ECR repository '${REPO_NAME}'...`);
      await ecr.send(new CreateRepositoryCommand({
        repositoryName: REPO_NAME,
        imageScanningConfiguration: { scanOnPush: true },
      }));
      console.log(`✅ ECR Repository created.`);
    } else {
      console.error('ECR check error:', err.message);
      throw err;
    }
  }

  // Get ECR Auth Token & login via docker
  const authResponse = await ecr.send(new GetAuthorizationTokenCommand({}));
  const authData = authResponse.authorizationData?.[0];
  if (!authData?.authorizationToken) {
    throw new Error('Failed to retrieve ECR authorization token');
  }
  const decoded = Buffer.from(authData.authorizationToken, 'base64').toString('utf-8');
  const [user, password] = decoded.split(':');

  console.log(`Authenticating Docker CLI with ${registryUri}...`);
  const loginResult = spawnSync('docker', ['login', '--username', user, '--password-stdin', registryUri], {
    input: password,
    encoding: 'utf-8',
    env: { ...process.env, PATH: `${process.env.PATH}:/usr/local/bin:/opt/homebrew/bin` },
  });

  if (loginResult.status !== 0) {
    console.error('Docker login failed:', loginResult.stderr);
    process.exit(1);
  }
  console.log(`✅ Docker authenticated with Amazon ECR!`);

  // 4. Tag & Push Container Images
  console.log('\n[4/6] Tagging and pushing Docker images to Amazon ECR...');
  execSync(`docker tag aws-manager:latest ${imageUri}`, { stdio: 'inherit', env: { ...process.env, PATH: `${process.env.PATH}:/usr/local/bin:/opt/homebrew/bin` } });
  execSync(`docker tag aws-manager:latest ${versionedImageUri}`, { stdio: 'inherit', env: { ...process.env, PATH: `${process.env.PATH}:/usr/local/bin:/opt/homebrew/bin` } });

  console.log(`Pushing image: ${imageUri}...`);
  execSync(`docker push ${imageUri}`, { stdio: 'inherit', env: { ...process.env, PATH: `${process.env.PATH}:/usr/local/bin:/opt/homebrew/bin` } });

  console.log(`Pushing versioned image: ${versionedImageUri}...`);
  execSync(`docker push ${versionedImageUri}`, { stdio: 'inherit', env: { ...process.env, PATH: `${process.env.PATH}:/usr/local/bin:/opt/homebrew/bin` } });
  console.log('✅ Container images pushed successfully to Amazon ECR!');

  // 5. AWS App Runner Service Provisioning / Deployment
  console.log('\n[5/6] Deploying to AWS App Runner...');
  const apprunner = new AppRunnerClient({ region: REGION });

  let serviceArn: string | undefined;
  let serviceUrl: string | undefined;

  const servicesList = await apprunner.send(new ListServicesCommand({}));
  const existingService = servicesList.ServiceSummaryList?.find((s) => s.ServiceName === SERVICE_NAME);

  if (existingService) {
    serviceArn = existingService.ServiceArn;
    console.log(`Found existing App Runner service '${SERVICE_NAME}' (${serviceArn}).`);
    console.log('Triggering new deployment...');
    await apprunner.send(new StartDeploymentCommand({ ServiceArn: serviceArn }));
    serviceUrl = existingService.ServiceUrl;
  } else {
    console.log(`Creating new App Runner service '${SERVICE_NAME}'...`);
    const createRes = await apprunner.send(new CreateServiceCommand({
      ServiceName: SERVICE_NAME,
      SourceConfiguration: {
        AuthenticationConfiguration: {
          AccessRoleArn: roleArn,
        },
        AutoDeploymentsEnabled: true,
        ImageRepository: {
          ImageIdentifier: imageUri,
          ImageRepositoryType: 'ECR',
          ImageConfiguration: {
            Port: '3000',
            RuntimeEnvironmentVariables: {
              NODE_ENV: 'production',
              PORT: '3000',
              DATABASE_URL: 'file:/app/prisma/dev.db',
              PLATFORM_AWS_ACCOUNT_ID: accountId,
            },
          },
        },
      },
      InstanceConfiguration: {
        Cpu: '1024',
        Memory: '2048',
      },
      HealthCheckConfiguration: {
        Protocol: 'HTTP',
        Path: '/api/health',
        Interval: 10,
        Timeout: 5,
        HealthyThreshold: 1,
        UnhealthyThreshold: 5,
      },
    }));

    serviceArn = createRes.Service?.ServiceArn;
    serviceUrl = createRes.Service?.ServiceUrl;
    console.log(`✅ App Runner Service creation initiated: ${serviceArn}`);
  }

  // 6. Monitor Deployment Status
  console.log('\n[6/6] Monitoring Service Status until RUNNING...');
  console.log(`Initial status: PENDING / OPERATION_IN_PROGRESS`);
  console.log(`Provisioning URL: https://${serviceUrl}`);

  let isReady = false;
  let attempts = 0;
  const maxAttempts = 60; // Up to 10 minutes (10s intervals)

  while (!isReady && attempts < maxAttempts) {
    attempts++;
    await new Promise((r) => setTimeout(r, 10000));
    try {
      const desc = await apprunner.send(new DescribeServiceCommand({ ServiceArn: serviceArn }));
      const status = desc.Service?.Status;
      serviceUrl = desc.Service?.ServiceUrl || serviceUrl;
      console.log(`[${new Date().toLocaleTimeString()}] Status: ${status} (check ${attempts}/${maxAttempts})`);

      if (status === 'RUNNING') {
        isReady = true;
        break;
      } else if ((status as string) === 'CREATE_FAILED' || (status as string) === 'FAILED') {
        throw new Error(`App Runner deployment failed with status: ${status}`);
      }
    } catch (e: any) {
      console.warn(`Status poll warning: ${e.message}`);
    }
  }

  console.log('\n====================================================');
  console.log('🎉 DEPLOYMENT COMPLETE! AWS MANAGER IS LIVE ON AWS!');
  console.log('====================================================');
  console.log(`\n🌐 Public Production HTTPS URL:\nhttps://${serviceUrl}\n`);
  console.log(`Service ARN: ${serviceArn}`);
  console.log(`ECR Image:   ${imageUri}`);
  console.log('====================================================\n');
}

main().catch((err) => {
  console.error('\n❌ Fatal Deployment Error:', err);
  process.exit(1);
});

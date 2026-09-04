export interface DiagnosticResult {
  issueTitle: string;
  platform: 'Jenkins' | 'GitHub Actions' | 'GitLab CI' | 'General CI/CD';
  severity: 'critical' | 'high' | 'medium';
  rootCause: string;
  impact: string;
  recommendedFix: string;
  copyableSnippet: string;
  devopsBestPractice: string;
}

const FAILURE_SIGNATURES: Array<{
  matchers: RegExp[];
  diagnose: (log: string) => DiagnosticResult;
}> = [
  // 1. Docker Daemon / Socket Permission
  {
    matchers: [
      /Cannot connect to the Docker daemon at unix:\/\/\/var\/run\/docker\.sock/i,
      /permission denied while trying to connect to the Docker daemon socket/i,
      /docker: Got permission denied/i,
    ],
    diagnose: () => ({
      issueTitle: 'Docker Daemon Socket Permission Denied',
      platform: 'Jenkins',
      severity: 'critical',
      rootCause: 'The `jenkins` user running the pipeline does not have permission to read/write to `/var/run/docker.sock`, or is not a member of the host `docker` group.',
      impact: 'Pipeline immediately fails at the `docker build` or `docker login` stage.',
      recommendedFix: 'Add the `jenkins` user to the Linux `docker` group and grant socket permissions, or mount the Docker socket with correct group permissions in Jenkins container.',
      copyableSnippet: `# Run on the Jenkins controller or worker node:
sudo usermod -aG docker jenkins
sudo chmod 666 /var/run/docker.sock # temporary check
sudo systemctl restart docker
sudo systemctl restart jenkins

# If running Jenkins inside Docker (Docker-in-Docker):
# Ensure docker.sock is mounted in docker-compose.yml:
volumes:
  - /var/run/docker.sock:/var/run/docker.sock`,
      devopsBestPractice: 'Use rootless Docker or Kaniko for unprivileged container builds in enterprise Kubernetes/Jenkins clusters.',
    }),
  },

  // 2. Disk Space Exhaustion on CI Agent
  {
    matchers: [
      /No space left on device/i,
      /java\.io\.IOException: No space left on device/i,
      /failed to register layer: .* no space left on device/i,
    ],
    diagnose: () => ({
      issueTitle: 'CI Agent Disk Space Exhaustion (Docker Layers / Workspace Bloat)',
      platform: 'General CI/CD',
      severity: 'critical',
      rootCause: 'Accumulated dangling Docker images, untracked build caches, and old Jenkins workspaces have exhausted the root or `/var/lib/docker` partition.',
      impact: 'Build crashes when extracting layers, writing logs, or checking out Git repositories.',
      recommendedFix: 'Prune unused Docker images/volumes and configure an automated post-build cleanup stage or nightly cron.',
      copyableSnippet: `# Immediate cleanup on the CI worker node:
docker system prune -af --volumes
sudo rm -rf /var/lib/jenkins/workspace/*@tmp

# Add automated cleanup in your Jenkinsfile post block:
post {
    always {
        cleanWs() # Deletes workspace after build
        sh 'docker system prune -f --filter "until=24h"'
    }
}`,
      devopsBestPractice: 'Mount an expandable EBS volume on `/var/lib/docker` and configure ephemeral agent workers that terminate after each job.',
    }),
  },

  // 3. AWS STS / IAM Credentials Expired
  {
    matchers: [
      /The security token included in the request is expired/i,
      /ExpiredTokenException/i,
      /Unable to locate credentials/i,
      /AccessDeniedException: User: .* is not authorized to perform/i,
    ],
    diagnose: () => ({
      issueTitle: 'AWS IAM / STS Session Token Expired in Pipeline',
      platform: 'General CI/CD',
      severity: 'critical',
      rootCause: 'The temporary STS AssumeRole session token generated for deployment expired before the build/deployment step completed, or AWS credentials were not injected.',
      impact: 'Deployment steps fail when pushing to Amazon ECR or modifying ECS/EKS resources.',
      recommendedFix: 'Increase the STS AssumeRole `DurationSeconds` to at least 7200 seconds, or migrate to OpenID Connect (OIDC) keyless authentication.',
      copyableSnippet: `# Jenkins Pipeline credentials block:
withAWS(role: 'arn:aws:iam::123456789012:role/JenkinsDeployRole', roleSessionName: 'jenkins-build', duration: 7200) {
    sh 'aws ecr get-login-password | docker login --username AWS --password-stdin $ECR_REGISTRY'
}

# GitHub Actions OIDC step (no stored keys):
- name: Configure AWS Credentials via OIDC
  uses: aws-actions/configure-aws-credentials@v4
  with:
    role-to-assume: arn:aws:iam::123456789012:role/GitHubActionsRole
    aws-region: us-east-1
    role-duration-seconds: 3600`,
      devopsBestPractice: 'Never store static AWS Access Keys in Jenkins/GitHub secrets. Use OIDC federation or IAM Instance Profiles.',
    }),
  },

  // 4. Memory Exhaustion / OOM Heap Crash
  {
    matchers: [
      /JavaScript heap out of memory/i,
      /Fatal process out of memory/i,
      /Java heap space/i,
      /command killed: exit code 137/i,
      /Killed.*build/i,
    ],
    diagnose: () => ({
      issueTitle: 'Out of Memory (OOM) Crash / Heap Limit Exceeded',
      platform: 'General CI/CD',
      severity: 'high',
      rootCause: 'Webpack/Next.js/Gradle build exceeded default memory allocation limit (Node.js defaults to ~1.4GB memory, JVM defaults to container cgroup quota), triggering kernel OOM-killer (exit code 137).',
      impact: 'Build dies abruptly during bundling or compilation.',
      recommendedFix: 'Explicitly configure memory heap limits via `NODE_OPTIONS` or `_JAVA_OPTIONS` in your pipeline environment.',
      copyableSnippet: `# In your Jenkinsfile or GitHub Actions environment:
environment {
    NODE_OPTIONS = '--max-old-space-size=4096' # Allocates 4GB heap
    _JAVA_OPTIONS = '-Xmx3072m -Xms1024m'
}

# Or prefix your build command:
sh 'NODE_OPTIONS="--max-old-space-size=4096" npm run build'`,
      devopsBestPractice: 'Ensure your CI worker container/VM has at least 4-8GB RAM allocated if compiling TypeScript, Webpack, or Java.',
    }),
  },

  // 5. Terraform State Lock Conflict
  {
    matchers: [
      /Error acquiring the state lock/i,
      /Lock Info: ID:/i,
      /ConditionalCheckFailedException.*LockID/i,
    ],
    diagnose: () => ({
      issueTitle: 'Terraform State Lock Conflict',
      platform: 'General CI/CD',
      severity: 'high',
      rootCause: 'A previous pipeline crashed before releasing the DynamoDB state lock, or another concurrent PR pipeline is actively running `terraform apply`.',
      impact: 'All subsequent infrastructure deployments are blocked until the lock is released.',
      recommendedFix: 'Inspect running pipelines to ensure no active deployment is underway, then release the lock with `force-unlock`.',
      copyableSnippet: `# Identify the Lock ID from your error log (e.g., 3e4b52-...)
# Run force-unlock with verified Lock ID:
terraform force-unlock <LOCK_ID>

# Prevent lock collisions by adding concurrency grouping in GitHub Actions:
concurrency:
  group: terraform-production
  cancel-in-progress: false`,
      devopsBestPractice: 'Always configure pipeline concurrency locks to serialize Terraform plan and apply jobs across environments.',
    }),
  },

  // 6. Slow / Missing Layer Caching
  {
    matchers: [
      /npm install.*took [0-9]+ minutes/i,
      /Sending build context to Docker daemon/i,
      /Step 1\/[0-9]+ : FROM/i,
    ],
    diagnose: () => ({
      issueTitle: 'Uncached Docker Build & Slow Pipeline Execution',
      platform: 'General CI/CD',
      severity: 'medium',
      rootCause: 'Docker BuildKit caching is disabled or `package.json` is copied after application code, busting cache layers on every single commit.',
      impact: 'Builds take 15 to 30 minutes, burning CI credits and delaying deployments.',
      recommendedFix: 'Enable Docker BuildKit, reorder `COPY package*.json` before copying source code, and use remote registry cache.',
      copyableSnippet: `# Enable BuildKit in your pipeline:
export DOCKER_BUILDKIT=1

# Dockerfile layer optimization:
COPY package*.json ./
RUN npm ci # Cached unless package.json changed!
COPY . .
RUN npm run build

# Jenkins BuildKit command with inline cache:
sh 'docker build --build-arg BUILDKIT_INLINE_CACHE=1 --cache-from $ECR_REGISTRY:latest -t $ECR_REGISTRY:$BUILD_NUMBER .'`,
      devopsBestPractice: 'Keep dependency files separate from source code to ensure 90%+ of Docker layers are served from cache in under 60 seconds.',
    }),
  },
];

/**
 * Diagnoses failing CI/CD logs against known DevOps root causes.
 */
export function diagnoseCiLog(logContent: string): DiagnosticResult[] {
  const results: DiagnosticResult[] = [];

  for (const sig of FAILURE_SIGNATURES) {
    const isMatch = sig.matchers.some((m) => m.test(logContent));
    if (isMatch) {
      results.push(sig.diagnose(logContent));
    }
  }

  // Generic fallback if no specific pattern matched
  if (results.length === 0) {
    results.push({
      issueTitle: 'General Pipeline Execution Failure',
      platform: 'General CI/CD',
      severity: 'medium',
      rootCause: 'Non-zero exit code encountered during pipeline script step execution.',
      impact: 'Job aborted before reaching deployment target.',
      recommendedFix: 'Inspect the commands preceding the failure code and ensure all required environment variables and secrets are defined in CI credentials.',
      copyableSnippet: `# Add debug flags to inspect pipeline runtime environment:
set -e  # Exit on first failure
set -x  # Echo each executed command
env | grep -v -E "SECRET|PASSWORD|KEY|TOKEN" # Safely check environment`,
      devopsBestPractice: 'Implement strict exit-on-error handling and structured error logging in shell steps.',
    });
  }

  return results;
}

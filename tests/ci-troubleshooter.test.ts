import assert from 'assert';
import { diagnoseCiLog } from '../src/lib/devops/ci-troubleshooter';

export async function runCiTroubleshooterTests() {
  console.log('  🧪 Running CI/CD Troubleshooter & Diagnostics Tests...');

  // Test 1: Docker Socket Error
  const dockerLog = `
    [ERROR] Step 3/5 : RUN docker login
    Cannot connect to the Docker daemon at unix:///var/run/docker.sock. Is the docker daemon running?
    Build step 'Execute shell' marked build as failure
  `;
  const dockerIssues = diagnoseCiLog(dockerLog);
  assert(dockerIssues.length > 0, 'Must detect issue for Docker socket log');
  assert.strictEqual(dockerIssues[0].issueTitle, 'Docker Daemon Socket Permission Denied');
  assert.strictEqual(dockerIssues[0].severity, 'critical');
  assert(dockerIssues[0].copyableSnippet.includes('usermod -aG docker jenkins'), 'Must recommend adding user to docker group');

  // Test 2: Disk Full
  const diskLog = `
    write /var/lib/docker/overlay2/123/diff/bin: no space left on device
    java.io.IOException: No space left on device
  `;
  const diskIssues = diagnoseCiLog(diskLog);
  assert(diskIssues.length > 0, 'Must detect disk space issue');
  assert.strictEqual(diskIssues[0].issueTitle, 'CI Agent Disk Space Exhaustion (Docker Layers / Workspace Bloat)');
  assert(diskIssues[0].copyableSnippet.includes('docker system prune'), 'Must recommend docker system prune');

  // Test 3: AWS STS Token Expired
  const stsLog = `
    An error occurred (ExpiredTokenException) when calling the GetAuthorizationToken operation: The security token included in the request is expired
  `;
  const stsIssues = diagnoseCiLog(stsLog);
  assert(stsIssues.length > 0, 'Must detect AWS token expiration');
  assert.strictEqual(stsIssues[0].issueTitle, 'AWS IAM / STS Session Token Expired in Pipeline');

  // Test 4: Node Heap OOM
  const oomLog = `
    FATAL ERROR: Ineffective mark-compacts near heap limit Allocation failed - JavaScript heap out of memory
    npm ERR! errno 137
  `;
  const oomIssues = diagnoseCiLog(oomLog);
  assert(oomIssues.length > 0, 'Must detect heap OOM crash');
  assert.strictEqual(oomIssues[0].issueTitle, 'Out of Memory (OOM) Crash / Heap Limit Exceeded');
  assert(oomIssues[0].copyableSnippet.includes('--max-old-space-size'), 'Must recommend max-old-space-size');

  console.log('  ✅ CI/CD Troubleshooter & Diagnostics Tests Passed!');
}

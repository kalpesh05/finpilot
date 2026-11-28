/**
 * Configuration helper for AWS SDK v3 clients.
 * Automatically enables local cloud simulators (such as Floci or LocalStack)
 * either globally via AWS_ENDPOINT_URL or per-tenant via credentials.endpointUrl.
 */
export function getAwsEndpointConfig() {
  const endpoint = process.env.AWS_ENDPOINT_URL;
  if (!endpoint) {
    return {};
  }

  return {
    endpoint,
    // When running against local simulators like Floci or LocalStack,
    // S3 bucket subdomains cannot be resolved via DNS without path style.
    forcePathStyle: true,
  };
}

/**
 * Resolves the client endpoint configuration dynamically.
 * Prioritizes the tenant's individual connection endpointUrl if provided,
 * falling back to global process.env.AWS_ENDPOINT_URL.
 */
export function resolveEndpointConfig(creds?: { endpointUrl?: string }) {
  if (creds?.endpointUrl) {
    return {
      endpoint: creds.endpointUrl.trim(),
      forcePathStyle: true,
    };
  }
  return getAwsEndpointConfig();
}

/**
 * Returns true if the system or credentials point to a local simulator.
 */
export function isSimulatorActive(creds?: { endpointUrl?: string }): boolean {
  return Boolean(creds?.endpointUrl || process.env.AWS_ENDPOINT_URL);
}

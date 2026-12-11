import {
  MCP_PATH,
  parseLogLevel,
  type NodeHttpAdapterOptions,
} from '@davidmrtns/mcp-server-lib';

const DEFAULT_ALLOWED_HOSTS = ['localhost', '127.0.0.1', '[::1]'];

function parseAllowedValues(
  value: string | undefined,
  defaults: string[],
): string[] {
  const values = value
    ?.split(',')
    .map((item) => item.trim())
    .filter(Boolean);

  return values?.length ? values : defaults;
}

function parsePort(value: string | undefined): number {
  const port = Number.parseInt(value ?? '3000', 10);

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`Invalid PORT: ${value ?? '3000'}`);
  }

  return port;
}

export function getServerConfig(
  env: NodeJS.ProcessEnv = process.env,
): NodeHttpAdapterOptions {
  return {
    host: env.HOST ?? '127.0.0.1',
    port: parsePort(env.PORT),
    allowedHosts: parseAllowedValues(env.ALLOWED_HOSTS, DEFAULT_ALLOWED_HOSTS),
    allowedOrigins: parseAllowedValues(
      env.ALLOWED_ORIGINS,
      DEFAULT_ALLOWED_HOSTS,
    ),
    validAuthTokens: (env.MCP_AUTH_TOKENS ?? '')
      .split(',')
      .map((token) => token.trim())
      .filter(Boolean),
    logLevel: parseLogLevel(env.LOG_LEVEL),
    mcpPath: MCP_PATH,
    requestAuth: {
      headerName: 'X-ACCESS-TOKEN',
      authInfoProperty: 'integrationApiKey',
    },
  };
}

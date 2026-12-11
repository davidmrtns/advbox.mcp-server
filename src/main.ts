import { getServerConfig } from './config/server.config.js';
import {
  generateMcpHandler,
  Logger,
  parseLogLevel,
  startNodeHttpAdapter,
} from '@davidmrtns/mcp-server-lib';
import './tools/index.js';

const MCP_SERVER_NAME = 'mcp-server';
const MCP_SERVER_VERSION = '1.0.0';

const logger = new Logger(parseLogLevel(process.env.LOG_LEVEL));
const mcpHandler = generateMcpHandler(MCP_SERVER_NAME, MCP_SERVER_VERSION);
const serverConfig = getServerConfig();
const runningServer = await startNodeHttpAdapter(mcpHandler, serverConfig);

let shuttingDown = false;
async function shutdown(signal: string): Promise<void> {
  if (shuttingDown) return;
  shuttingDown = true;
  logger.info('Shutdown initiated', { signal });

  try {
    await runningServer.close();
    logger.info('Shutdown complete', { signal });
  } catch (error) {
    logger.error('Shutdown failed', error, { signal });
    process.exitCode = 1;
  }
}

process.once('SIGTERM', () => {
  void shutdown('SIGTERM').finally(() => process.exit(process.exitCode ?? 0));
});

process.once('SIGINT', () => {
  void shutdown('SIGINT').finally(() => process.exit(process.exitCode ?? 0));
});

process.once('uncaughtException', (error) => {
  logger.error('Uncaught exception', error);
  process.exit(1);
});

process.once('unhandledRejection', (error) => {
  logger.error('Unhandled promise rejection', error);
  process.exit(1);
});

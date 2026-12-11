import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import test from 'node:test';
import {
  Client,
  StreamableHTTPClientTransport,
} from '@modelcontextprotocol/client';

const baseUrl = 'http://127.0.0.1:3000/mcp';
const healthUrl = 'http://127.0.0.1:3000/health/live';

async function waitForServer(): Promise<void> {
  for (let attempt = 0; attempt < 40; attempt++) {
    try {
      const response = await fetch(healthUrl);
      if (response.ok) return;
    } catch {
      // Server not listening yet.
    }

    await new Promise((resolve) => setTimeout(resolve, 50));
  }

  throw new Error('MCP server did not start on port 3000');
}

test('requires MCP authentication and lists Advbox tools', async () => {
  let receivedAuthorization: string | undefined;
  const receivedPaths: string[] = [];
  const apiServer = createServer((req, res) => {
    receivedAuthorization = req.headers.authorization;
    receivedPaths.push(req.url ?? '');
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ source: 'mock-api' }));
  });
  await new Promise<void>((resolve) =>
    apiServer.listen(0, '127.0.0.1', resolve),
  );
  const apiAddress = apiServer.address();
  assert.ok(apiAddress && typeof apiAddress !== 'string');

  const server = spawn(process.execPath, ['--import', 'tsx', 'src/main.ts'], {
    cwd: process.cwd(),
    env: {
      ...process.env,
      MCP_AUTH_TOKENS: 'test-mcp-token',
      ADVBOX_TOKEN: '',
      ADVBOX_API_URL: `http://127.0.0.1:${apiAddress.port}`,
    },
    stdio: 'ignore',
  });

  const client = new Client({ name: 'test-client', version: '1.0.0' });
  try {
    await waitForServer();

    const unauthorized = await fetch(baseUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'initialize',
        params: {},
      }),
    });
    assert.equal(unauthorized.status, 401);

    await client.connect(
      new StreamableHTTPClientTransport(new URL(baseUrl), {
        authProvider: {
          token: async () => 'test-mcp-token',
        },
        requestInit: {
          headers: {
            'X-ACCESS-TOKEN': 'test-advbox-key',
          },
        },
      }),
    );

    const tools = await client.listTools();
    assert.ok(tools.tools.some((tool) => tool.name === 'configuracoes_conta'));

    const result = await client.callTool({
      name: 'configuracoes_conta',
      arguments: {},
    });
    assert.equal(receivedAuthorization, 'Bearer test-advbox-key');
    assert.ok(
      result.content.some(
        (item) => item.type === 'text' && item.text.includes('mock-api'),
      ),
    );

    const invalidDocumentSearch = await client.callTool({
      name: 'buscar_documentos',
      arguments: {},
    });
    assert.equal(invalidDocumentSearch.isError, true);
    assert.ok(
      invalidDocumentSearch.content.some(
        (item) =>
          item.type === 'text' &&
          item.text.includes('Informe pelo menos um destes filtros'),
      ),
    );

    await client.callTool({
      name: 'historico_tarefas_processo',
      arguments: { lawsuit_id: 42, status: 'all' },
    });
    assert.equal(receivedPaths.at(-1), '/history/42');
  } finally {
    await client.close();

    if (server.exitCode === null) {
      server.kill();
      await new Promise<void>((resolve) =>
        server.once('exit', () => resolve()),
      );
    }

    await new Promise<void>((resolve, reject) => {
      apiServer.close((error) => (error ? reject(error) : resolve()));
    });
  }
});

import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import test from 'node:test';
import { checkJsonRpcEnvelope, lintTools, probeStdioServer } from '../dist/index.mjs';

const require = createRequire(import.meta.url);

test('lints invalid tool schemas, names, descriptions, and JSON-RPC envelopes', () => {
  const issues = lintTools([
    { name: 'bad name!', description: 'hi', inputSchema: { type: 'object', properties: { x: { type: 'bogus' } }, required: ['missing'] } },
  ]);
  const checks = new Set(issues.map((i) => i.check));
  assert.ok(checks.has('tool-naming'));
  assert.ok(checks.has('description-quality'));
  assert.ok(checks.has('schema-types'));
  assert.ok(checkJsonRpcEnvelope({ jsonrpc: '1.0' }).length > 0);
  const cjs = require('../dist/index.cjs');
  assert.equal(cjs.lintTools([{ name: 'ok_tool', description: 'Valid description here.', inputSchema: { type: 'object', properties: {} } }]).length, 0);
});

test('probes a live stdio mock MCP JSON-RPC 2.0 server', async () => {
  const mockScript = `
    const rl = require('readline').createInterface({ input: process.stdin });
    rl.on('line', (line) => {
      const msg = JSON.parse(line);
      if (msg.method === 'initialize') console.log(JSON.stringify({ jsonrpc: '2.0', id: msg.id, result: { protocolVersion: '2024-11-05' } }));
      if (msg.method === 'tools/list') console.log(JSON.stringify({ jsonrpc: '2.0', id: msg.id, result: { tools: [{ name: 'ping_tool', description: 'Checks server health.', inputSchema: { type: 'object', properties: {} } }] } }));
    });
  `;
  const res = await probeStdioServer(process.execPath, ['-e', mockScript], 3000);
  assert.equal(res.ok, true);
  assert.equal(res.tools.length, 1);
  assert.equal(res.tools[0].name, 'ping_tool');
});

test('reports each duplicate tool name once, scoped to each lint invocation', () => {
  const makeTool = name => ({ name, description: 'Valid description here.', inputSchema: { type: 'object', properties: {} } });
  const duplicates = tools => lintTools(tools).filter(issue => issue.check === 'duplicate-tool-name');
  assert.deepEqual(duplicates(['ping', 'pong', 'ping', 'ping', 'pong', 'Ping', undefined, undefined].map(makeTool)).map(issue => [issue.target, issue.severity]), [['ping', 'error'], ['pong', 'error']]);
  assert.deepEqual(duplicates(['ping', 'Ping', 'pong'].map(makeTool)), []);
  assert.deepEqual(duplicates([]), []);
  assert.deepEqual(lintTools(['ping', 'ping'].map(makeTool), []), []);
});

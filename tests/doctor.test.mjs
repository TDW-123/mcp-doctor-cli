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

test('warns about estimated description token budget without rejecting valid tools', () => {
  const tool = (name, description) => ({ name, description, inputSchema: { type: 'object', properties: {} } });
  const issues = lintTools([
    tool('at_budget', 'a'.repeat(1024)),
    tool('over_budget', 'a'.repeat(1025)),
    tool('unicode_budget', 'é'.repeat(513)),
    tool('missing_description', null),
    tool('short_description', 'hi'),
  ]);
  const budget = issues.filter((issue) => issue.check === 'description-token-budget');
  assert.deepEqual(budget.map((issue) => issue.target), ['over_budget', 'unicode_budget']);
  assert.ok(budget.every((issue) => issue.severity === 'warning'));
  assert.ok(budget.every((issue) => issue.message.includes('estimated')));
  assert.ok(budget.every((issue) => issue.message.includes('256')));
  assert.ok(issues.some((issue) => issue.check === 'description-quality' && issue.target === 'missing_description'));
  assert.ok(issues.some((issue) => issue.check === 'description-quality' && issue.target === 'short_description'));
  assert.equal(lintTools([tool('over_budget', 'a'.repeat(1025))], []).length, 0);
});

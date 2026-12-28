import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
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

test('CLI probe accepts a handshake timeout and preserves its default', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'mcp-doctor-timeout-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const script = join(dir, 'server.cjs');
  const marker = join(dir, 'started');
  writeFileSync(script, `
    require('fs').writeFileSync(process.argv[2], 'started');
    const validArgs = process.argv.slice(3).join('|') === 'synthetic|--fixture';
    const rl = require('readline').createInterface({ input: process.stdin });
    rl.on('line', (line) => {
      const msg = JSON.parse(line);
      if (msg.method === 'initialize') setTimeout(() => console.log(JSON.stringify({ jsonrpc: '2.0', id: msg.id, result: { protocolVersion: '2024-11-05' } })), 500);
      if (msg.method === 'tools/list') console.log(JSON.stringify({ jsonrpc: '2.0', id: msg.id, result: { tools: [{ name: validArgs ? 'argv_ok' : 'wrong args!', description: 'Checks synthetic arguments.', inputSchema: { type: 'object', properties: {} } }] } }));
    });
  `);
  const child = [process.execPath, script, marker, 'synthetic', '--fixture'];
  const run = (...args) => spawnSync(process.execPath, ['dist/cli.mjs', 'probe', ...args], { encoding: 'utf8', timeout: 8000 });

  await t.test('default succeeds and forwards child arguments', () => {
    const result = run(...child);
    assert.equal(result.status, 0, result.stderr);
    const report = JSON.parse(result.stdout);
    assert.equal(report.ok, true);
    assert.equal(report.toolCount, 1);
    assert.deepEqual(report.issues, []);
    assert.ok(existsSync(marker));
    // The child reports incorrect arguments as an invalid tool name.
    assert.doesNotMatch(result.stdout, /wrong args!/);
  });
  await t.test('probe help and version retain global dispatch', () => {
    const help = run('--help');
    assert.equal(help.status, 0, help.stderr);
    assert.match(help.stdout, /Usage:/);
    const version = run('--version');
    assert.equal(version.status, 0, version.stderr);
    assert.equal(version.stdout.trim(), '1.0.0');
  });
  await t.test('explicit timeout cuts off initialization', () => {
    const result = run('--timeout', '200', ...child);
    assert.equal(result.status, 1, result.stderr);
    const report = JSON.parse(result.stdout);
    assert.equal(report.ok, false);
    assert.ok(report.issues.some((issue) => /Timeout after 200ms waiting for initialize/.test(issue.message)));
  });
  await t.test('invalid or missing timeout is rejected before spawning', () => {
    for (const value of ['0', '-1', 'abc', '1.5', '2147483648']) {
      rmSync(marker, { force: true });
      const result = run('--timeout', value, ...child);
      assert.notEqual(result.status, 0, value);
      assert.match(result.stderr, /timeout/i);
      assert.equal(existsSync(marker), false, value);
    }
    const missing = run('--timeout');
    assert.notEqual(missing.status, 0);
    assert.match(missing.stderr, /timeout/i);
    const noCommand = run('--timeout', '200');
    assert.notEqual(noCommand.status, 0);
    assert.match(noCommand.stderr, /command/i);
  });
});

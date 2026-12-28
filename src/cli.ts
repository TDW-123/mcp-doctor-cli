import { readFileSync } from 'node:fs';
import { lintTools, probeStdioServer } from './index.js';
import type { McpToolDef } from './checks/types.js';

const argv = process.argv.slice(2);
if (argv.includes('--help') || argv.includes('-h')) {
  console.log('mcp-doctor v1.0.0\nUsage:\n  mcp-doctor lint <tools.json>\n  mcp-doctor probe [--timeout <milliseconds>] <command> [args...]');
  process.exit(0);
}
if (argv.includes('--version') || argv.includes('-v')) { console.log('1.0.0'); process.exit(0); }

if (argv[0] === 'probe') {
  let commandIndex = 1;
  let timeoutMs: number | undefined;
  if (argv[1] === '--timeout') {
    const value = argv[2] ?? '';
    timeoutMs = Number(value);
    if (!/^\d+$/.test(value) || !Number.isInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 2147483647) {
      console.error('Expected --timeout in milliseconds as a positive integer between 1 and 2147483647.');
      process.exit(1);
    }
    commandIndex = 3;
  }
  const command = argv[commandIndex];
  if (!command) { console.error('Provide a command to probe.'); process.exit(1); }
  const res = await probeStdioServer(command, argv.slice(commandIndex + 1), timeoutMs);
  const lintIssues = lintTools(res.tools);
  const issues = [...res.issues, ...lintIssues];
  console.log(JSON.stringify({ ok: res.ok && lintIssues.every((i) => i.severity !== 'error'), latencyMs: res.latencyMs, toolCount: res.tools.length, issues }, null, 2));
  if (issues.some((i) => i.severity === 'error')) process.exit(1);
} else {
  const file = argv[0] === 'lint' ? argv[1] : argv[0];
  if (!file) { console.error('Provide a tools JSON file or use `mcp-doctor probe <cmd>`.'); process.exit(1); }
  const parsed = JSON.parse(readFileSync(file, 'utf8')) as McpToolDef[] | { tools: McpToolDef[] };
  const tools = Array.isArray(parsed) ? parsed : parsed.tools;
  const issues = lintTools(tools);
  console.log(JSON.stringify({ ok: issues.every((i) => i.severity !== 'error'), toolCount: tools.length, issues }, null, 2));
  if (issues.some((i) => i.severity === 'error')) process.exit(1);
}

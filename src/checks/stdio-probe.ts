import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { checkJsonRpcEnvelope } from './jsonrpc-envelope.js';
import { withTimeout } from './timeout-guard.js';
import { isRecord } from './types.js';
import type { DiagnosticIssue, McpToolDef } from './types.js';

export interface ProbeResult {
  readonly ok: boolean;
  readonly latencyMs: number;
  readonly tools: readonly McpToolDef[];
  readonly issues: readonly DiagnosticIssue[];
}

export async function probeStdioServer(
  command: string,
  args: readonly string[],
  timeoutMs = 5000,
): Promise<ProbeResult> {
  const start = performance.now();
  const child = spawn(command, [...args], { stdio: ['pipe', 'pipe', 'pipe'] });
  const rl = createInterface({ input: child.stdout });
  const pending = new Map<number, (msg: unknown) => void>();
  const issues: DiagnosticIssue[] = [];

  rl.on('line', (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    try {
      const parsed: unknown = JSON.parse(trimmed);
      if (isRecord(parsed) && typeof parsed['id'] === 'number') {
        const resolver = pending.get(parsed['id']);
        if (resolver) {
          pending.delete(parsed['id']);
          resolver(parsed);
        }
      }
    } catch {
      issues.push({ check: 'stdio-probe', severity: 'error', target: 'stdout', message: `Non-JSON stdout emitted by server: "${trimmed.slice(0, 80)}"` });
    }
  });

  const rpc = (id: number, method: string, params: Record<string, unknown> = {}): Promise<unknown> => {
    const payload = JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n';
    const promise = new Promise<unknown>((resolve) => { pending.set(id, resolve); });
    child.stdin.write(payload);
    return withTimeout(promise, timeoutMs, method);
  };

  try {
    const initRes = await rpc(1, 'initialize', { protocolVersion: '2024-11-05', capabilities: {}, clientInfo: { name: 'mcp-doctor-cli', version: '1.0.0' } });
    issues.push(...checkJsonRpcEnvelope(initRes, 1));
    child.stdin.write(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }) + '\n');

    const toolsRes = await rpc(2, 'tools/list');
    issues.push(...checkJsonRpcEnvelope(toolsRes, 2));
    const tools = isRecord(toolsRes) && isRecord(toolsRes['result']) && Array.isArray(toolsRes['result']['tools'])
      ? (toolsRes['result']['tools'] as McpToolDef[])
      : [];
    return { ok: issues.every((i) => i.severity !== 'error'), latencyMs: Math.round(performance.now() - start), tools, issues };
  } catch (error) {
    issues.push({ check: 'timeout-guard', severity: 'error', target: 'server', message: error instanceof Error ? error.message : String(error) });
    return { ok: false, latencyMs: Math.round(performance.now() - start), tools: [], issues };
  } finally {
    rl.close();
    child.kill();
  }
}

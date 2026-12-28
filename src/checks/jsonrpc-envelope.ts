import { isRecord } from './types.js';
import type { DiagnosticIssue } from './types.js';

export function checkJsonRpcEnvelope(message: unknown, expectedId?: number | string): DiagnosticIssue[] {
  const issues: DiagnosticIssue[] = [];
  if (!isRecord(message)) {
    return [{ check: 'jsonrpc-envelope', severity: 'error', target: 'response', message: 'JSON-RPC response must be an object.' }];
  }
  if (message['jsonrpc'] !== '2.0') {
    issues.push({ check: 'jsonrpc-envelope', severity: 'error', target: 'jsonrpc', message: 'Missing or invalid "jsonrpc": "2.0" field.' });
  }
  if (expectedId !== undefined && message['id'] !== expectedId) {
    issues.push({ check: 'jsonrpc-envelope', severity: 'error', target: 'id', message: `Response id "${String(message['id'])}" does not match request id "${String(expectedId)}".` });
  }
  const hasResult = 'result' in message;
  const hasError = 'error' in message;
  if (hasResult === hasError) {
    issues.push({ check: 'jsonrpc-envelope', severity: 'error', target: 'envelope', message: 'Response must contain exactly one of "result" or "error".' });
  }
  return issues;
}

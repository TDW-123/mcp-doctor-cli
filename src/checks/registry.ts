import { descriptionQualityCheck } from './description-quality.js';
import { descriptionTokenBudgetCheck } from './description-token-budget.js';
import { checkJsonRpcEnvelope } from './jsonrpc-envelope.js';
import { schemaTypesCheck } from './schema-types.js';
import { probeStdioServer } from './stdio-probe.js';
import { withTimeout } from './timeout-guard.js';
import { toolNamingCheck } from './tool-naming.js';
import type { DiagnosticIssue, DoctorCheck, McpToolDef } from './types.js';

export function createDefaultChecks(): DoctorCheck[] {
  return [toolNamingCheck, schemaTypesCheck, descriptionQualityCheck, descriptionTokenBudgetCheck];
}

export function lintTools(tools: readonly McpToolDef[], checks: readonly DoctorCheck[] = createDefaultChecks()): DiagnosticIssue[] {
  const issues: DiagnosticIssue[] = [];
  for (const tool of tools) {
    for (const check of checks) issues.push(...check.checkTool(tool));
  }
  return issues;
}

export { checkJsonRpcEnvelope, descriptionQualityCheck, descriptionTokenBudgetCheck, probeStdioServer, schemaTypesCheck, toolNamingCheck, withTimeout };
export type { DiagnosticIssue, DoctorCheck, McpToolDef } from './types.js';

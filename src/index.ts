export {
  checkJsonRpcEnvelope, createDefaultChecks, descriptionQualityCheck, duplicateToolNameCheck, lintTools, probeStdioServer, schemaTypesCheck, toolNamingCheck, withTimeout,
} from './checks/registry.js';
export type { DiagnosticIssue, DoctorCheck, McpToolDef } from './checks/types.js';
export type { ProbeResult } from './checks/stdio-probe.js';

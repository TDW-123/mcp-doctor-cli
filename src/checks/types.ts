export interface McpToolDef {
  readonly name?: unknown;
  readonly description?: unknown;
  readonly inputSchema?: unknown;
}

export interface DiagnosticIssue {
  readonly check: string;
  readonly severity: 'error' | 'warning';
  readonly target: string;
  readonly message: string;
}

export interface DoctorCheck {
  readonly id: string;
  readonly description: string;
  checkTool(tool: McpToolDef): DiagnosticIssue[];
  checkTools?(tools: readonly McpToolDef[]): DiagnosticIssue[];
}

export function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

import type { DiagnosticIssue, DoctorCheck, McpToolDef } from './types.js';

export const duplicateToolNameCheck: DoctorCheck = {
  id: 'duplicate-tool-name',
  description: 'Flags duplicate tool names in a server tool list.',
  checkTool() { return []; },
  checkTools(tools: readonly McpToolDef[]): DiagnosticIssue[] {
    const seen = new Set<string>();
    const reported = new Set<string>();
    const issues: DiagnosticIssue[] = [];
    for (const tool of tools) {
      const name = tool.name;
      if (typeof name !== 'string' || !name.trim()) continue;
      if (seen.has(name) && !reported.has(name)) {
        reported.add(name);
        issues.push({ check: 'duplicate-tool-name', severity: 'error', target: name, message: `Tool name "${name}" is listed more than once.` });
      }
      seen.add(name);
    }
    return issues;
  },
};

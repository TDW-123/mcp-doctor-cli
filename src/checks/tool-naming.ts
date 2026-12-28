import type { DoctorCheck } from './types.js';

const TOOL_NAME_RE = /^[a-zA-Z0-9_-]{1,64}$/;

export const toolNamingCheck: DoctorCheck = {
  id: 'tool-naming',
  description: 'Ensures tool names follow MCP provider constraints (alphanumeric, _ or -, max 64 chars).',
  checkTool(tool) {
    if (typeof tool.name !== 'string' || !tool.name.trim()) {
      return [{ check: 'tool-naming', severity: 'error', target: '(unnamed)', message: 'Tool name must be a non-empty string.' }];
    }
    if (!TOOL_NAME_RE.test(tool.name)) {
      return [{ check: 'tool-naming', severity: 'error', target: tool.name, message: `Tool name "${tool.name}" contains invalid characters or exceeds 64 chars.` }];
    }
    return [];
  },
};

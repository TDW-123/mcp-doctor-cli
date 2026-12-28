import { isRecord } from './types.js';
import type { DiagnosticIssue, DoctorCheck } from './types.js';

const VALID_TYPES = new Set(['string', 'number', 'integer', 'boolean', 'object', 'array', 'null']);

export const schemaTypesCheck: DoctorCheck = {
  id: 'schema-types',
  description: 'Verifies tool inputSchema defines type=object, valid property types, and valid required keys.',
  checkTool(tool) {
    const name = typeof tool.name === 'string' ? tool.name : '(unnamed)';
    const issues: DiagnosticIssue[] = [];
    if (!isRecord(tool.inputSchema)) {
      return [{ check: 'schema-types', severity: 'error', target: name, message: 'Tool is missing an object inputSchema.' }];
    }
    if (tool.inputSchema['type'] !== 'object') {
      issues.push({ check: 'schema-types', severity: 'error', target: name, message: 'inputSchema.type must be "object".' });
    }
    const props = isRecord(tool.inputSchema['properties']) ? tool.inputSchema['properties'] : {};
    for (const [propName, propDef] of Object.entries(props)) {
      if (!isRecord(propDef)) {
        issues.push({ check: 'schema-types', severity: 'error', target: `${name}.${propName}`, message: 'Property schema must be an object.' });
        continue;
      }
      const type = propDef['type'];
      if (typeof type !== 'string' || !VALID_TYPES.has(type)) {
        issues.push({ check: 'schema-types', severity: 'error', target: `${name}.${propName}`, message: `Invalid or missing JSON Schema type "${String(type)}".` });
      }
    }
    if (Array.isArray(tool.inputSchema['required'])) {
      for (const reqKey of tool.inputSchema['required']) {
        if (typeof reqKey !== 'string' || !(reqKey in props)) {
          issues.push({ check: 'schema-types', severity: 'error', target: `${name}.${String(reqKey)}`, message: `Required property "${String(reqKey)}" is not defined in properties.` });
        }
      }
    }
    return issues;
  },
};

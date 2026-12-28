import type { DoctorCheck } from './types.js';

export const descriptionQualityCheck: DoctorCheck = {
  id: 'description-quality',
  description: 'Warns when tool descriptions are missing or too terse for reliable LLM routing.',
  checkTool(tool) {
    const name = typeof tool.name === 'string' ? tool.name : '(unnamed)';
    if (typeof tool.description !== 'string' || tool.description.trim().length < 10) {
      return [{ check: 'description-quality', severity: 'warning', target: name, message: 'Tool description is missing or shorter than 10 characters.' }];
    }
    return [];
  },
};

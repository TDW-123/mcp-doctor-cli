import type { DoctorCheck } from './types.js';

// A lightweight size heuristic, not a model-specific tokenizer.
const DEFAULT_DESCRIPTION_TOKEN_BUDGET = 256;

export const descriptionTokenBudgetCheck: DoctorCheck = {
  id: 'description-token-budget',
  description: 'Warns when a tool description exceeds a heuristic token budget.',
  checkTool(tool) {
    if (typeof tool.description !== 'string') return [];
    const estimatedTokens = Math.ceil(Buffer.byteLength(tool.description, 'utf8') / 4);
    if (estimatedTokens <= DEFAULT_DESCRIPTION_TOKEN_BUDGET) return [];

    const name = typeof tool.name === 'string' ? tool.name : '(unnamed)';
    return [{
      check: 'description-token-budget',
      severity: 'warning',
      target: name,
      message: `Tool description has ${estimatedTokens} estimated tokens (budget: ${DEFAULT_DESCRIPTION_TOKEN_BUDGET}); consider shortening it.`,
    }];
  },
};

import { performance } from 'node:perf_hooks';
import { lintTools } from '../dist/index.mjs';
const tools = Array.from({ length: 25 }, (_, i) => ({
  name: `tool_${i}`,
  description: `Executes deterministic operation number ${i} safely.`,
  inputSchema: { type: 'object', properties: { query: { type: 'string' }, limit: { type: 'integer' } }, required: ['query'] },
}));
const iterations = 5000;
const start = performance.now();
for (let i = 0; i < iterations; i += 1) lintTools(tools);
const elapsedMs = performance.now() - start;
console.log(JSON.stringify({ workload: '25 tools x 5000 lints', elapsedMs: Number(elapsedMs.toFixed(2)), lintsPerSec: Math.round((iterations / elapsedMs) * 1000) }, null, 2));

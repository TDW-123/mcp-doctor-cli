# mcp-doctor-cli

[![CI](https://github.com/TDW-123/mcp-doctor-cli/actions/workflows/ci.yml/badge.svg)](https://github.com/TDW-123/mcp-doctor-cli/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Dependencies](https://img.shields.io/badge/dependencies-0-brightgreen.svg)](package.json)

**Zero-dependency diagnostic CLI and linter testing MCP servers for JSON-RPC 2.0 protocol bugs, invalid tool schemas, and timeouts.**

## Why This Exists

Debugging broken stdio MCP servers inside Claude Desktop or Cursor is painful — one non-JSON `console.log` or malformed `inputSchema` silently breaks every tool call. `mcp-doctor-cli` probes live servers and lints schemas directly in your terminal and CI.

## Benchmark

Measured on Node.js (`npm run bench`):

| Workload | Total Time | Throughput |
| --- | ---: | --- |
| 25 tool schemas × 5,000 lints | 46.21 ms | **108,211 lints/sec** |

## Quick Start

```bash
npx mcp-doctor lint tools.json
npx mcp-doctor probe node ./my-mcp-server.js
```

## Description token budget

The default lint checks warn about descriptions above an estimated 256-token
budget (roughly 1 KiB of UTF-8 text). The estimate is UTF-8 bytes divided by four,
rounded up. It is intentionally lightweight and not an exact count for any model
or a protocol limit. Long descriptions can still be valid: this warning does not
make the CLI fail. Missing or short descriptions are handled by the existing
description-quality check.

## Contributing

Add a new check in 2 minutes — see [CONTRIBUTING.md](CONTRIBUTING.md).

## 15 Good First Issues

1. Add `sse-probe` check for HTTP/SSE MCP transports
2. Add `duplicate-tool-name` check
3. Add `nested-schema-depth` check for overly complex tool schemas
4. Add `enum-empty` check flagging empty `enum: []` arrays
5. Add `description-token-budget` warning for bloated tool descriptions (implemented)
6. Add `additional-properties` strict-mode recommendation check
7. Add `resources-list-probe` checking MCP `resources/list`
8. Add `prompts-list-probe` checking MCP `prompts/list`
9. Add `tool-call-smoke-test` calling safe read-only tools
10. Add `--timeout <ms>` CLI flag for slow servers
11. Add `--strict` flag treating warnings as failures
12. Add GitHub Actions annotation formatter
13. Add SARIF 2.1.0 report output
14. Add `--pretty` colored terminal reporter
15. Add `init` command generating a minimal compliant MCP server scaffold

## License

[MIT](LICENSE) © TDW-123

# Contributing to mcp-doctor-cli

## First PR in 2 Minutes
1. Create `src/checks/<check>.ts` implementing `DoctorCheck`.
2. Register it in `src/checks/registry.ts`.
3. Add a test in `tests/doctor.test.mjs`.
4. Run `npm run typecheck && npm run build && npm test`.
5. Open a PR.

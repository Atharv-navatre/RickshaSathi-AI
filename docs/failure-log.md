# Failure Log

## 1. Environment Issue: PowerShell Executable Missing from `%PATH%`

- **Observed:** Initial `run_command` execution failed with:
  `exec: "d:\\Company PR_Tasks\\RickshaSathi-AI\\powershell": executable file not found in %PATH%.`
- **Classification:** Local Windows environment / `%PATH%` configuration issue (not an application failure).
- **Root Cause:** `C:\Windows\System32\WindowsPowerShell\v1.0` was not present in the user `%PATH%` seen by the terminal runner.
- **Resolution:** User added `C:\Windows\System32\WindowsPowerShell\v1.0` to the user `PATH` and restarted Antigravity. Subsequent command execution (`Get-Location`, `Get-ChildItem -Force`, `node -v`, `npm -v`, `git --version`) succeeded with exit code 0.

## 2. Dependency Resolution: `globals@^25.1.0` `ETARGET`

- **Observed:** Initial `npm install` failed with `npm error notarget No matching version found for globals@^25.1.0`.
- **Root Cause:** Latest published `globals` version was `17.15.0`.
- **Resolution:** Verified latest version with `npm view globals version` (`17.15.0`) and updated `backend/package.json` and `frontend/package.json` to `"globals": "^17.15.0"`. Re-running `npm install` succeeded.

## 3. Backend Lint: Unused `_next` Parameter in Express Error Handler

- **Observed:** `eslint .` in `backend/` failed on `backend/src/middleware/errorHandler.ts` with `@typescript-eslint/no-unused-vars` for `_next`.
- **Root Cause:** Express requires 4 parameters `(err, _req, res, _next)` to register an error-handling middleware, and the default `@typescript-eslint/no-unused-vars` rule flags unused `_next`.
- **Resolution:** Added `void _next;` inside `errorHandler` without disabling lint rules globally. Re-running `npm run lint` passed with 0 errors and 0 warnings.


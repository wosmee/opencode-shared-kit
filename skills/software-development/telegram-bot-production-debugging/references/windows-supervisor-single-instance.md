# Windows Supervisor Single-Instance Verification

Use this recipe when three Telegram bots appear to restart or fail intermittently.

## Evidence to collect

1. Enumerate every Python process command line, parent PID, and interpreter path. Group by logical bot module, not by interpreter path.
2. Check whether more than one supervisor exists. A canonical `venv` supervisor can coexist with a second copy started through `uv` or another wrapper.
3. Check the local proxy/listener separately from bot process health. A listening proxy port does not prove Telegram requests succeed; inspect fresh bot logs for `httpx.ConnectError` and polling conflicts.
4. Stop the complete old process tree before starting the canonical supervisor. On Windows, use `taskkill /PID <pid> /T /F` when the owning launcher is unknown.
5. Start one supervisor and wait through a polling interval. Confirm exactly one child per configured bot token.
6. Verify the supervisor's single-instance guard by attempting a second start and expecting a non-zero exit with a clear duplicate-instance message.

## Canonical supervisor properties

The launcher should resolve its project root from `__file__`, use the project virtual-environment interpreter, start each module with `python -m`, redirect each child to its own log, restart only its own exited child, and release/close its Windows mutex during shutdown.

## Important distinction

A successful process launch is not a successful Telegram connection. Report these separately: process topology, proxy/network reachability, polling health, and user-visible delivery.

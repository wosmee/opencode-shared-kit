---
name: python-beginner-environment-setup
description: Use for Windows Python setup for beginners.
---

# Python Beginner Environment Setup

Use this skill when a user with little or no programming experience asks to install Python and a convenient development environment on Windows.

## Workflow

1. Inspect before installing:
   - Check `python --version`, `py --version`, and `winget --version`.
   - Query installed packages with `winget list --name Python` and `winget list --name PyCharm`.
   - Do not reinstall a working Python installation without a reason. Prefer the existing interpreter unless the user requests an upgrade or it is incompatible with the lesson plan.
2. Choose a low-friction IDE:
   - Recommend and install PyCharm Community when the user asks for something like PyCharm.
   - Use the exact winget package ID and non-interactive agreement flags:
     `winget install --id JetBrains.PyCharm.Community --exact --source winget --accept-source-agreements --accept-package-agreements`
   - If the installer command does not return promptly, re-check `winget list` before retrying; successful package registration is evidence that installation completed.
3. Create a minimal starter project in a clearly named user folder, with a small runnable `main.py` using only standard Python.
4. Verify the actual path:
   - Locate the IDE executable if needed, rather than assuming it is on `PATH`.
   - Run the starter script with the selected interpreter and real sample input.
   - Launch the IDE with the starter project when possible.
5. Explain the next user action in beginner terms: open `main.py`, use the Run button, and observe the console. Avoid introducing virtual environments, packages, or advanced configuration before they are needed.

## Communication

- State what was already installed and what was added.
- Explain that Community Edition is sufficient for learning and ordinary Python projects.
- Keep the close-out short, include the project path, and report concrete verification results.
- Never claim that an IDE launched or a script worked unless it was actually exercised and verified.

## Beginner teaching workflow

- When the learner submits code, run or otherwise verify it before evaluating it; mention concrete test inputs and outputs.
- Explain the first failing condition in execution order. In chained `if`/`elif` logic, emphasize that Python stops at the first true branch; a broad condition such as `value >= 50` can make later branches unreachable.
- Prefer teaching progressively simpler mutually exclusive ranges, e.g. lower bound first, upper bound second, then `else` for the remaining case.
- If the learner explicitly asks for independent practice without hints, give only the task and constraints. Do not include a code skeleton, operator suggestion, or step-by-step hint unless they ask for help or clearly get stuck.
- Keep beginner explanations concrete and brief: distinguish syntax, meaning, and one practical example rather than introducing advanced alternatives prematurely.

## Pitfalls

- A Python launcher and the Python interpreter used by the agent may be different. Report the user-facing `py --version` separately from the interpreter used for verification when they differ.
- `winget` may remain attached to a GUI installer after download and hash verification. Re-check `winget list` before retrying installation.
- The PyCharm executable may not be on `PATH`; locate it under the JetBrains installation directory before launching.
- Do not make the learner troubleshoot PATH or package management unless it blocks the first lesson.

## Supporting detail

See [references/windows-setup-session.md](references/windows-setup-session.md) for validated setup and verification notes.

---
name: windows-laptop-optimization
description: "Optimize Windows laptops safely with verification."
version: 0.1.0
author: <USER>, Hermes Agent
license: MIT
platforms: [windows]
metadata:
  hermes:
    tags: [windows, laptop, performance, storage, ssd, maintenance]
    related_skills: []
---

# Windows Laptop Optimization Skill

Safely diagnose Windows laptop performance, reclaim low-risk storage, reduce unnecessary startup load, and verify SSD/filesystem health. Prefer measurement and reversible changes over generic optimizer utilities. Protect personal data and application state; do not delete user content or application databases without explicit scope.

## When to Use

- The user asks to speed up, optimize, clean, or diagnose a Windows laptop.
- The user reports slow startup, low disk space, high memory pressure, or suspected storage problems.
- The task includes checking SSD health, TRIM, filesystem status, or startup programs.

**Don't use for:** malware incident response, driver/BIOS flashing, registry tweaks, or deleting personal files without a separate explicit request.

## Prerequisites

- Use `terminal` with POSIX syntax because Hermes may run Windows commands through MSYS/bash.
- Native Windows tools should receive `C:/...` paths, not `/c/...` paths.
- PowerShell commands must be carefully quoted: MSYS can rewrite `$_.Property` into a filesystem-looking token inside double-quoted command strings. Prefer single-quoted outer shell arguments or avoid complex script blocks.
- Administrative access is required for some SMART/WMI queries and filesystem scans; report the limitation rather than inferring drive wear.

## Quick Reference

- Inventory: `terminal` → `uname -a`, `df -h`, Python/psutil process snapshot, `reg query` startup keys.
- Storage: inspect disks with `shutil.disk_usage`, then rank directories with a permission-tolerant Python walker.
- Low-risk cleanup: temporary files and package caches only after measuring before/after sizes.
- Startup: export the user Run key, remove only explicitly nonessential entries, then query it again.
- SSD: PowerShell `Get-PhysicalDisk`, `Get-Volume`, TRIM query, and event-log checks.
- Reversal: restore the saved `.reg` export with `reg import` if a startup change is unwanted.

## Procedure

1. **Establish a baseline.** Record OS/model, CPU cores, RAM usage and free space/utilization for relevant volumes, current startup entries, and largest obvious user directories. Completion criterion: a baseline exists before any mutation.

2. **Separate safe cleanup from personal data.** Mark Downloads, Videos, Telegram `tdata`, game data, Hermes data, and project folders as protected by default. Candidate cleanup should be limited to measured temporary files, package caches, browser caches, and obsolete installers only when the user owns the choice. Completion criterion: every planned deletion has a path, reason, and reversible/irreversible classification.

3. **Apply only low-risk cleanup first.** For each cache, measure size, remove files that are safe to regenerate while tolerating locked files, then measure again. Do not recursively delete broad `AppData` trees. For installers, create an explicit reviewed list and move only those files to the Recycle Bin; never bulk-delete the Downloads folder. Completion criterion: removed bytes and post-cleanup size are reported from actual filesystem measurements.

4. **Permanently clear only approved Recycle Bin items.** Moving files to the Recycle Bin does not necessarily increase free space. If permanent deletion is requested, target the exact files approved in the current task rather than clearing the whole Recycle Bin, which can contain unrelated recoverable items. Re-measure free space after the targeted purge. Completion criterion: report separately the bytes moved to the bin and the space actually reclaimed.

5. **Change startup reversibly.** Export `HKCU\Software\Microsoft\Windows\CurrentVersion\Run` to a dated backup before deleting entries. Disable only programs identified as nonessential; retain security, audio, sync, and hardware services unless the user says otherwise. Completion criterion: the export exists and a follow-up registry query confirms intended entries changed.

6. **Check SSD and filesystem health.** Query `Get-PhysicalDisk` health/operational status, `Get-Volume` health, and `fsutil behavior query DisableDeleteNotify`. Check recent System events from `disk`, `stornvme`, `storahci`, and `Ntfs` providers with a bounded result set. Completion criterion: distinguish Windows “Healthy/OK” from full SMART wear data.

7. **Handle incomplete diagnostics honestly.** If SMART/WMI is permission-denied, encoding-corrupted, or unavailable, state exactly which layer was verified and recommend an elevated CrystalDiskInfo or PowerShell run. Do not claim percentage life remaining. If a command fails because of quoting, retry with a simpler command and preserve only the working technique in future notes.

8. **Verify and stop at the safe boundary.** Re-measure disks, check startup state, confirm no protected paths were touched, and report remaining high-value options. Completion criterion: final state is backed by fresh command output and no unapproved personal-data deletion occurred.

## Pitfalls

- A disk can be `Healthy` in Storage Spaces/Windows while SMART attributes remain unread; these are different claims.
- A Storage Spaces virtual disk may hide physical-disk mapping; report both physical disks and logical volumes.
- `chkdsk /scan` may require elevation or produce localized output; do not treat a nonzero exit alone as proof of corruption.
- Do not delete Telegram `tdata`, Hermes working data, Minecraft, or broad browser/profile directories as “cache” without confirming consequences.
- Do not disable Windows Security, audio services, storage drivers, or hardware utilities merely to reduce startup count.
- On Windows through MSYS, PowerShell output may be localized or mojibake; rely on stable property names and bounded output, not translated prose.
- Avoid `du` over huge profile trees as the first measurement; it can time out. Use a permission-tolerant Python scanner with depth limits and targeted roots.

## Verification

Report baseline/final free space, exact caches cleaned and bytes removed, startup backup and changed entries, SSD model and Windows health/operational status, volume health, TRIM state, whether SMART wear data was available, and any pending user decisions.

For Windows/MSYS quoting and health-check details, see `references/windows-msys-storage-diagnostics.md`.

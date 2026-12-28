# Windows/MSYS Storage Diagnostics

## Proven checks

Use `powershell.exe -NoProfile -ExecutionPolicy Bypass -Command` to query Windows storage state.

```powershell
Get-PhysicalDisk |
  Select-Object FriendlyName, SerialNumber, MediaType, HealthStatus,
    OperationalStatus, Size, Usage |
  Format-List

Get-Volume |
  Where-Object DriveLetter |
  Select-Object DriveLetter, FileSystem, HealthStatus, Size, SizeRemaining |
  Format-Table -AutoSize
```

Use `fsutil behavior query DisableDeleteNotify` for TRIM. `NTFS DisableDeleteNotify = 0` means TRIM notifications are enabled.

## Interpretation

- `Get-PhysicalDisk` showing `HealthStatus: Healthy` and `OperationalStatus: OK` is a valid Windows storage-health result.
- It is not a full NVMe/SATA SMART report: it does not establish temperature, percentage life remaining, host writes, or spare capacity.
- If WMI `MSStorageDriver_FailurePredictStatus` returns access denied, elevated privileges are required. State the limitation and recommend an elevated CrystalDiskInfo or PowerShell session for SMART attributes.
- `chkdsk /scan` likewise can require elevation; a failed non-elevated run is not evidence of filesystem corruption.

## MSYS quoting pitfall

When bash/MSYS invokes PowerShell, `$_.Property` in a double-quoted shell argument can be expanded or path-rewritten before PowerShell receives it. Use a single-quoted outer shell string, escape dollars appropriately, or split the check into simple commands that avoid `Where-Object` script blocks. Keep event-log result sets small to avoid large terminal output.

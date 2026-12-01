# Daily price collection on the server emulator: boot, collect and apply, shut down.
# The emulator is started only for the run so it does not hold memory all day.
# No phone fallback: a failed boot or logged-out app is recorded in latest.json.
param([switch]$DryRun)
$ErrorActionPreference = 'Continue'
$adb = 'C:\services\Bit-O\tools\whisky-adb\platform-tools\adb.exe'
$serial = 'emulator-5580'
$env:ADB_PATH = $adb
$env:WHISKY_ENV_FILE = 'C:/services/Bit-O/whisky_app/config/runtime.env'
$env:ADB_SERIAL = $serial
$env:ADB_TIMEOUT_MS = '60000'
Set-Location -LiteralPath 'C:\services\Bit-O\tools\whisky-adb'

function Test-Emulator { [bool](Get-Process qemu-system-x86_64-headless -ErrorAction SilentlyContinue) }

if (-not (Test-Emulator)) { Start-ScheduledTask -TaskName 'Whisky-Android-Emulator' }
$booted = $false
for ($i = 0; $i -lt 60 -and -not $booted; $i++) {
  Start-Sleep -Seconds 5
  $booted = "$(& $adb -s $serial shell getprop sys.boot_completed 2>$null)".Trim() -eq '1'
}
if ($booted) {
  Start-Sleep -Seconds 90  # first minutes after boot are too busy to read screens
  & $adb -s $serial shell 'settings put global hide_error_dialogs 1; input keyevent 224' | Out-Null
  # Open the app once so the first product does not hit a cold start.
  & $adb -s $serial shell 'monkey -p com.emart.today -c android.intent.category.LAUNCHER 1' | Out-Null
  Start-Sleep -Seconds 45
}

$arguments = @('C:\services\Bit-O\tools\whisky-adb\scripts\adb\automate.mjs')
if (-not $DryRun) { $arguments += '--apply' }
& 'C:\Program Files\nodejs\node.exe' @arguments
$code = $LASTEXITCODE

# Clean power-off keeps the app login; kill only if it does not stop.
& $adb -s $serial shell reboot -p 2>$null | Out-Null
for ($i = 0; $i -lt 24 -and (Test-Emulator); $i++) { Start-Sleep -Seconds 5 }
if (Test-Emulator) {
  & $adb -s $serial emu kill 2>$null | Out-Null
  Start-Sleep -Seconds 15
}
Stop-ScheduledTask -TaskName 'Whisky-Android-Emulator' -ErrorAction SilentlyContinue
exit $code

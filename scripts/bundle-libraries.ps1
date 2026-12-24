<#
.SYNOPSIS
  Downloads the small Arduino/ESP32 libraries ProtoFlash templates & blocks
  need, into src-tauri/resources/libraries/ so the shipped app can compile
  fully offline on fresh student/mentor laptops (no missing-header errors).

.DESCRIPTION
  Repeatable and idempotent: run it locally before `npm run tauri build`, or
  let CI run it (see .github/workflows/release.yml). The staged libraries are
  gitignored (only a .gitkeep is committed); the Tauri app passes this folder
  to `arduino-cli compile --libraries` at runtime, on top of each student's
  own Arduino sketchbook libraries (which still take their normal place).

  Libraries (matched to `#include`s generated in src/generators):
    Adafruit GFX Library    -> <Adafruit_GFX.h>     (OLED blocks)
    Adafruit SSD1306        -> <Adafruit_SSD1306.h> (OLED blocks)
    DHT sensor library      -> <DHT.h>              (DHT22/DHT11 blocks)
    Adafruit Unified Sensor -> dependency of DHT sensor library
    ESP32Servo              -> <ESP32Servo.h>       (servo blocks on ESP32/XIAO)
  Core-provided headers (Arduino.h, Wire.h, WiFi.h, Servo.h on Nano,
  MicroBit.h) come with the board cores arduino-cli manages and need no bundle.
#>
[CmdletBinding()]
param(
  [string]$CliPath,
  [string]$TargetDir
)

$ErrorActionPreference = 'Stop'
$repoRoot = Split-Path -Parent $PSScriptRoot
if (-not $CliPath)   { $CliPath   = Join-Path $repoRoot 'src-tauri\binaries\arduino-cli.exe' }
if (-not $TargetDir) { $TargetDir = Join-Path $repoRoot 'src-tauri\resources\libraries' }
$resourcesDir = Split-Path -Parent $TargetDir

$libraries = @(
  'Adafruit GFX Library',
  'Adafruit SSD1306',
  'DHT sensor library',
  'Adafruit Unified Sensor',
  'ESP32Servo'
)
$expectedFolders = @(
  'Adafruit_GFX_Library',
  'Adafruit_SSD1306',
  'DHT_sensor_library',
  'Adafruit_Unified_Sensor',
  'ESP32Servo'
)

if (-not (Test-Path $CliPath)) { throw "arduino-cli not found at $CliPath (place it in src-tauri/binaries/ or pass -CliPath)" }
New-Item -ItemType Directory -Force -Path $TargetDir | Out-Null
if (-not (Test-Path (Join-Path $TargetDir '.gitkeep'))) {
  New-Item -ItemType File -Force -Path (Join-Path $TargetDir '.gitkeep') | Out-Null
}

# Temporary arduino-cli config whose sketchbook ("user") dir is our staging
# resources folder, so `lib install` lands in resources/libraries without
# touching the developer's/CI runner's own Arduino folder.
$userDirYaml = ($resourcesDir -replace '\\', '/')
$configPath = Join-Path $env:TEMP ("protoflash-lib-bundle-" + [guid]::NewGuid().ToString('N') + '.yaml')
@"
directories:
  user: "$userDirYaml"
"@ | Set-Content -Encoding ascii $configPath

try {
  Write-Host "Updating library index..."
  & $CliPath --config-file $configPath lib update-index
  if ($LASTEXITCODE -ne 0) { throw "arduino-cli lib update-index failed ($LASTEXITCODE)" }

  Write-Host "Installing bundled libraries into $TargetDir ..."
  & $CliPath --config-file $configPath lib install @libraries
  if ($LASTEXITCODE -ne 0) { throw "arduino-cli lib install failed ($LASTEXITCODE)" }
} finally {
  Remove-Item $configPath -Force -ErrorAction SilentlyContinue
}

$missing = @()
foreach ($folder in $expectedFolders) {
  if (-not (Test-Path (Join-Path $TargetDir $folder))) { $missing += $folder }
}
if ($missing.Count -gt 0) {
  throw ("Library install incomplete, missing folders: " + ($missing -join ', '))
}

$totalBytes = (Get-ChildItem $TargetDir -Recurse -File | Measure-Object -Property Length -Sum).Sum
Write-Host ("Bundled libraries ready in $TargetDir (" + [Math]::Round($totalBytes / 1MB, 2) + " MiB):")
Get-ChildItem $TargetDir -Directory | ForEach-Object { Write-Host ("  - " + $_.Name) }

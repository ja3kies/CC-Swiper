param(
  [Parameter(Mandatory=$true)][string]$ExePath,
  [Parameter(Mandatory=$true)][string]$ChromeExtensionId
)
$ErrorActionPreference = "Stop"
$ExePath = (Resolve-Path $ExePath).Path
$HostName = "com.janic.cc_swiper"
$InstallDir = Join-Path $env:LOCALAPPDATA "CC-Swiper\native-host"
New-Item -ItemType Directory -Force -Path $InstallDir | Out-Null
$ChromeManifest = @{
  name = $HostName
  description = "CC-Swiper native messaging bridge"
  path = $ExePath
  type = "stdio"
  allowed_origins = @("chrome-extension://$ChromeExtensionId/")
} | ConvertTo-Json -Depth 4
$FirefoxManifest = @{
  name = $HostName
  description = "CC-Swiper native messaging bridge"
  path = $ExePath
  type = "stdio"
  allowed_extensions = @("cc-swiper-companion@example.org")
} | ConvertTo-Json -Depth 4
$ChromePath = Join-Path $InstallDir "chrome-host.json"
$FirefoxPath = Join-Path $InstallDir "firefox-host.json"
[System.IO.File]::WriteAllText($ChromePath, $ChromeManifest, [System.Text.UTF8Encoding]::new($false))
[System.IO.File]::WriteAllText($FirefoxPath, $FirefoxManifest, [System.Text.UTF8Encoding]::new($false))
New-Item -Path "HKCU:\Software\Google\Chrome\NativeMessagingHosts\$HostName" -Force | Out-Null
Set-Item -Path "HKCU:\Software\Google\Chrome\NativeMessagingHosts\$HostName" -Value $ChromePath
New-Item -Path "HKCU:\Software\Mozilla\NativeMessagingHosts\$HostName" -Force | Out-Null
Set-Item -Path "HKCU:\Software\Mozilla\NativeMessagingHosts\$HostName" -Value $FirefoxPath
Write-Host "CC-Swiper native host registered for Chrome and Firefox."
Write-Host "Restart both browsers after installation."

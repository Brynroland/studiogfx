param(
  [Parameter(Mandatory = $true)]
  [ValidateSet('standard', 'studio', 'designer')]
  [string]$Variant,
  [string]$ReleaseNotesPath = 'release-notes.txt',
  [string]$BuildOutputDirectory
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$package = Get-Content -LiteralPath (Join-Path $root 'package.json') -Raw | ConvertFrom-Json

$config = switch ($Variant) {
  'standard' {
    @{
      AppId = 'com.brynetic.studiogfx'
      ProductName = 'Studio GFX'
      Output = 'release'
    }
  }
  'studio' {
    @{
      AppId = 'com.brynetic.studiogfx.studio'
      ProductName = 'Studio GFX Studio'
      Output = 'release-studio'
    }
  }
  'designer' {
    @{
      AppId = 'com.brynetic.studiogfx.designer'
      ProductName = 'Studio GFX Designer'
      Output = 'release-designer'
    }
  }
}

$buildOutput = if ($BuildOutputDirectory) { $BuildOutputDirectory } else { $config.Output }
$resources = Join-Path $root (Join-Path $buildOutput 'win-unpacked\resources')
$appArchive = Join-Path $resources 'app.asar'
if (-not (Test-Path -LiteralPath $appArchive -PathType Leaf)) {
  throw "Windows application archive not found at $appArchive. Build the matching Windows application first."
}

$outputDirectory = Join-Path $root 'release-updates'
[void][System.IO.Directory]::CreateDirectory($outputDirectory)
$stage = Join-Path $outputDirectory ('.staging-' + [guid]::NewGuid().ToString('N'))
[void][System.IO.Directory]::CreateDirectory($stage)
$notesPath = if ([System.IO.Path]::IsPathRooted($ReleaseNotesPath)) {
  $ReleaseNotesPath
} else {
  Join-Path $root $ReleaseNotesPath
}
if (-not (Test-Path -LiteralPath $notesPath -PathType Leaf)) {
  throw "Release notes file not found at $notesPath."
}
$releaseNotes = (Get-Content -LiteralPath $notesPath -Raw -Encoding UTF8).Trim()
if (-not $releaseNotes) {
  throw 'Release notes must not be empty.'
}
if ($releaseNotes.Length -gt 65536) {
  throw 'Release notes must be 64 KB or smaller.'
}
$updatePath = Join-Path $outputDirectory ("GraphicsStudio_Update_$($Variant)_$($package.version).zip")
$temporaryPackagePath = Join-Path $outputDirectory ('.package-' + [guid]::NewGuid().ToString('N') + '.zip')

try {
  Copy-Item -LiteralPath $appArchive -Destination (Join-Path $stage 'app.asar')
  $checksums = [ordered]@{
    'app.asar' = (Get-FileHash -LiteralPath (Join-Path $stage 'app.asar') -Algorithm SHA256).Hash.ToLowerInvariant()
  }

  $unpacked = Join-Path $resources 'app.asar.unpacked'
  if (Test-Path -LiteralPath $unpacked -PathType Container) {
    $stagedUnpacked = Join-Path $stage 'app.asar.unpacked'
    Copy-Item -LiteralPath $unpacked -Destination $stagedUnpacked -Recurse
    Get-ChildItem -LiteralPath $stagedUnpacked -File -Recurse | ForEach-Object {
      $relativePath = $_.FullName.Substring($stage.Length + 1).Replace('\', '/')
      $checksums[$relativePath] = (Get-FileHash -LiteralPath $_.FullName -Algorithm SHA256).Hash.ToLowerInvariant()
    }
  }

  $manifest = [ordered]@{
    format = 'studio-gfx-update'
    formatVersion = 1
    appId = $config.AppId
    variant = $Variant
    productName = $config.ProductName
    version = $package.version
    createdAt = [DateTime]::UtcNow.ToString('o')
    instructions = 'Close other Graphics Studio instances, verify this package in Settings > Software Updates, and install. User workspaces and settings are preserved.'
    releaseNotes = $releaseNotes
    sha256 = $checksums['app.asar']
    files = $checksums
  }
  $manifest | ConvertTo-Json -Depth 6 | Set-Content -LiteralPath (Join-Path $stage 'manifest.json') -Encoding utf8

  Compress-Archive -Path (Join-Path $stage '*') -DestinationPath $temporaryPackagePath -CompressionLevel Optimal
  Move-Item -LiteralPath $temporaryPackagePath -Destination $updatePath -Force
  Write-Output "Created update package: $updatePath"
} finally {
  if (Test-Path -LiteralPath $temporaryPackagePath) {
    Remove-Item -LiteralPath $temporaryPackagePath -Force
  }
  if (Test-Path -LiteralPath $stage) {
    Remove-Item -LiteralPath $stage -Recurse -Force
  }
}

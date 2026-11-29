param(
  [Parameter(Mandatory = $true)]
  [ValidateSet('Validate', 'Stage', 'Apply')]
  [string]$Mode,
  [Parameter(Mandatory = $true)]
  [AllowEmptyString()]
  [string]$PackagePath,
  [Parameter(Mandatory = $true)]
  [string]$ExpectedAppId,
  [Parameter(Mandatory = $true)]
  [string]$ExpectedVariant,
  [Parameter(Mandatory = $true)]
  [string]$CurrentVersion,
  [Parameter(Mandatory = $true)]
  [string]$ResourcesPath,
  [Parameter(Mandatory = $true)]
  [string]$ExecutablePath,
  [int]$ProcessId = 0,
  [string]$StagePath = ''
)

$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.UTF8Encoding]::new($false)
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem

function Write-ProgressEvent {
  param([int]$Percent, [string]$Message)
  [Console]::Out.WriteLine((@{ type = 'progress'; percent = $Percent; message = $Message } | ConvertTo-Json -Compress))
}

function Get-StreamSha256 {
  param(
    [System.IO.Stream]$Stream,
    [long]$Length,
    [int]$StartPercent,
    [int]$EndPercent,
    [string]$Message
  )

  $sha = [System.Security.Cryptography.SHA256]::Create()
  $buffer = New-Object byte[] (4MB)
  $processed = 0L
  try {
    while (($read = $Stream.Read($buffer, 0, $buffer.Length)) -gt 0) {
      [void]$sha.TransformBlock($buffer, 0, $read, $buffer, 0)
      $processed += $read
      if ($Length -gt 0) {
        $percent = $StartPercent + [int](($EndPercent - $StartPercent) * $processed / $Length)
        Write-ProgressEvent -Percent ([Math]::Min($EndPercent, $percent)) -Message $Message
      }
    }
    [void]$sha.TransformFinalBlock([byte[]]::new(0), 0, 0)
    return [BitConverter]::ToString($sha.Hash).Replace('-', '').ToLowerInvariant()
  } finally {
    $sha.Dispose()
  }
}

function Copy-StreamWithProgress {
  param(
    [System.IO.Stream]$InputStream,
    [System.IO.Stream]$OutputStream,
    [long]$Length,
    [int]$StartPercent,
    [int]$EndPercent,
    [string]$Message
  )

  $buffer = New-Object byte[] (4MB)
  $copied = 0L
  while (($read = $InputStream.Read($buffer, 0, $buffer.Length)) -gt 0) {
    $OutputStream.Write($buffer, 0, $read)
    $copied += $read
    if ($Length -gt 0) {
      $percent = $StartPercent + [int](($EndPercent - $StartPercent) * $copied / $Length)
      Write-ProgressEvent -Percent ([Math]::Min($EndPercent, $percent)) -Message $Message
    }
  }
}

function Read-UpdateArchive {
  param([string]$Path)

  if (-not (Test-Path -LiteralPath $Path -PathType Leaf)) {
    throw 'The selected update package could not be found.'
  }

  $archive = [System.IO.Compression.ZipFile]::OpenRead($Path)
  try {
    $entries = @($archive.Entries)
    if ($entries.Count -gt 10000) {
      throw 'The update package contains too many archive entries.'
    }
    $manifestEntries = @($entries | Where-Object { $_.FullName.Replace('\', '/') -ceq 'manifest.json' })
    $asarEntries = @($entries | Where-Object { $_.FullName.Replace('\', '/') -ceq 'app.asar' })
    if ($manifestEntries.Count -ne 1 -or $asarEntries.Count -ne 1) {
      throw 'The package must contain exactly one manifest.json and one app.asar at its root.'
    }
    $manifestEntry = $manifestEntries[0]
    $asarEntry = $asarEntries[0]
    if ($manifestEntry.Length -gt 1MB -or $asarEntry.Length -le 0 -or $asarEntry.Length -gt 2GB) {
      throw 'The update package contains files outside the supported size limits.'
    }
    $seenPaths = [System.Collections.Generic.HashSet[string]]::new([System.StringComparer]::Ordinal)
    $totalUnpackedBytes = 0L
    foreach ($entry in $entries) {
      $entryPath = $entry.FullName.Replace('\', '/')
      if (
        $entryPath -cne 'manifest.json' -and
        $entryPath -cne 'app.asar' -and
        -not $entryPath.StartsWith('app.asar.unpacked/', [System.StringComparison]::Ordinal)
      ) {
        throw "Unexpected or unsafe package entry: $entryPath"
      }
      if (
        $entryPath.StartsWith('/') -or
        $entryPath.Split('/') -contains '..' -or
        $entryPath.Split('/') -contains '.' -or
        $entryPath -match '[:*?"<>|]'
      ) {
        throw "Unsafe package entry: $entryPath"
      }
      if (-not $seenPaths.Add($entryPath)) {
        throw "Duplicate package entry: $entryPath"
      }
      if ($entryPath.StartsWith('app.asar.unpacked/', [System.StringComparison]::Ordinal) -and -not $entryPath.EndsWith('/')) {
        if ($entry.Length -gt 250MB) { throw "Unpacked package file exceeds the supported size limit: $entryPath" }
        $totalUnpackedBytes += $entry.Length
        if ($totalUnpackedBytes -gt 500MB) { throw 'The unpacked files exceed the supported total size limit.' }
      }
    }

    $reader = [System.IO.StreamReader]::new($manifestEntry.Open())
    try {
      $manifest = $reader.ReadToEnd() | ConvertFrom-Json
    } finally {
      $reader.Dispose()
    }

    if (
      $manifest.format -cne 'studio-gfx-update' -or
      $manifest.formatVersion -ne 1 -or
      $manifest.appId -cne $ExpectedAppId -or
      $manifest.variant -cne $ExpectedVariant -or
      -not $manifest.productName -or
      ([string]$manifest.releaseNotes).Length -gt 65536
    ) {
      throw 'This update package is not for this Graphics Studio edition.'
    }
    if ($manifest.version -notmatch '^\d+\.\d+\.\d+(\.\d+)?$') {
      throw 'The update package has an unsupported version format.'
    }
    if (-not $manifest.sha256 -or $manifest.sha256 -notmatch '^[A-Fa-f0-9]{64}$') {
      throw 'The update manifest is missing a valid app.asar checksum.'
    }
    if (-not $manifest.files -or $manifest.files.'app.asar' -cne $manifest.sha256) {
      throw 'The package manifest has an invalid file checksum list.'
    }

    Write-ProgressEvent -Percent 2 -Message 'Package structure validated. Checking file checksums...'
    $stream = $asarEntry.Open()
    try {
      $hash = Get-StreamSha256 -Stream $stream -Length $asarEntry.Length -StartPercent 2 -EndPercent 55 -Message 'Checking application archive checksum...'
    } finally {
      $stream.Dispose()
    }
    if ($hash -cne $manifest.sha256.ToLowerInvariant()) {
      throw 'The app.asar checksum does not match the update manifest.'
    }
    $unpackedFiles = @($entries | Where-Object {
      $path = $_.FullName.Replace('\', '/')
      $path.StartsWith('app.asar.unpacked/', [System.StringComparison]::Ordinal) -and -not $path.EndsWith('/')
    })
    $totalUnpackedBytes = [long](($unpackedFiles | Measure-Object -Property Length -Sum).Sum)
    $processedUnpackedBytes = 0L
    $unpackedIndex = 0
    foreach ($entry in $unpackedFiles) {
      $entryPath = $entry.FullName.Replace('\', '/')
      $expectedHash = $manifest.files.PSObject.Properties[$entryPath].Value
      if (-not $expectedHash -or $expectedHash -notmatch '^[A-Fa-f0-9]{64}$') {
        throw "Missing checksum for unpacked file: $entryPath"
      }
      $fileStream = $entry.Open()
      try {
        $startPercent = if ($totalUnpackedBytes -gt 0) { 55 + [int](15 * $processedUnpackedBytes / $totalUnpackedBytes) } else { 70 }
        $filePercentEnd = if ($totalUnpackedBytes -gt 0) { 55 + [int](15 * ($processedUnpackedBytes + $entry.Length) / $totalUnpackedBytes) } else { 70 }
        $fileHash = Get-StreamSha256 -Stream $fileStream -Length $entry.Length -StartPercent $startPercent -EndPercent $filePercentEnd -Message "Checking resource checksum ($($unpackedIndex + 1) of $($unpackedFiles.Count))..."
      } finally {
        $fileStream.Dispose()
      }
      if ($fileHash -cne $expectedHash.ToLowerInvariant()) {
        throw "Checksum mismatch for unpacked file: $entryPath"
      }
      $processedUnpackedBytes += $entry.Length
      $unpackedIndex++
    }
    $archiveFilePaths = @($entries | ForEach-Object {
      $entryPath = $_.FullName.Replace('\', '/')
      if (
        $entryPath -ceq 'app.asar' -or
        ($entryPath.StartsWith('app.asar.unpacked/', [System.StringComparison]::Ordinal) -and -not $entryPath.EndsWith('/'))
      ) { $entryPath }
    })
    $manifestFilePaths = @($manifest.files.PSObject.Properties | ForEach-Object { $_.Name })
    if (
      $archiveFilePaths.Count -ne $manifestFilePaths.Count -or
      @($archiveFilePaths | Where-Object { $_ -notin $manifestFilePaths }).Count -gt 0 -or
      @($manifestFilePaths | Where-Object { $_ -notin $archiveFilePaths }).Count -gt 0
    ) {
      throw 'The package manifest file list does not match the archive contents.'
    }

    return @{
      Archive = $archive
      Manifest = $manifest
      AsarEntry = $asarEntry
      UnpackedEntries = @($entries | ForEach-Object {
        $entryPath = $_.FullName.Replace('\', '/')
        if ($entryPath.StartsWith('app.asar.unpacked/', [System.StringComparison]::Ordinal)) {
          @{ Entry = $_; Path = $entryPath }
        }
      })
    }
  } catch {
    $archive.Dispose()
    throw
  }
}

function Get-ManifestInfo {
  param($Manifest)
  return @{
    productName = [string]$Manifest.productName
    version = [string]$Manifest.version
    variant = [string]$Manifest.variant
    releaseNotes = [string]$Manifest.releaseNotes
  }
}

try {
  $update = $null
  $applicationClosed = $false
  if ($Mode -ne 'Apply') {
    if ($Mode -eq 'Stage') {
      Write-ProgressEvent -Percent 1 -Message 'Opening update package...'
    }
    $update = Read-UpdateArchive -Path $PackagePath
  }
  if ($Mode -eq 'Validate') {
    Write-Output (Get-ManifestInfo -Manifest $update.Manifest | ConvertTo-Json -Compress)
    $update.Archive.Dispose()
    exit 0
  }

  if ($Mode -eq 'Stage') {
    $targetStage = Join-Path ([System.IO.Path]::GetTempPath()) ("StudioGFX-update-" + [guid]::NewGuid().ToString('N'))
    [void][System.IO.Directory]::CreateDirectory($targetStage)
    try {
      Write-ProgressEvent -Percent 70 -Message 'Package checks passed. Preparing application files...'
      $asarPath = Join-Path $targetStage 'app.asar'
      $inputStream = $update.AsarEntry.Open()
      $outputStream = [System.IO.File]::Create($asarPath)
      try {
        Copy-StreamWithProgress -InputStream $inputStream -OutputStream $outputStream -Length $update.AsarEntry.Length -StartPercent 70 -EndPercent 80 -Message 'Preparing application archive...'
      } finally {
        $inputStream.Dispose()
        $outputStream.Dispose()
      }

      $unpackedFiles = @($update.UnpackedEntries | Where-Object { -not $_.Path.EndsWith('/') })
      $totalUnpackedBytes = [long](($unpackedFiles | ForEach-Object { $_.Entry.Length } | Measure-Object -Sum).Sum)
      $stagedUnpackedBytes = 0L
      $fileIndex = 0
      foreach ($archiveItem in $update.UnpackedEntries) {
        $entry = $archiveItem.Entry
        $entryPath = $archiveItem.Path
        $relative = $entryPath.Substring('app.asar.unpacked/'.Length)
        if (-not $relative -or $relative.Split('/') -contains '..') {
          throw "Unsafe unpacked file path: $entryPath"
        }
        $destination = [System.IO.Path]::GetFullPath((Join-Path (Join-Path $targetStage 'app.asar.unpacked') ($relative -replace '/', [System.IO.Path]::DirectorySeparatorChar)))
        $unpackedRoot = [System.IO.Path]::GetFullPath((Join-Path $targetStage 'app.asar.unpacked'))
        if (-not $destination.StartsWith($unpackedRoot + [System.IO.Path]::DirectorySeparatorChar, [System.StringComparison]::OrdinalIgnoreCase)) {
          throw "Unsafe unpacked file path: $entryPath"
        }
        [void][System.IO.Directory]::CreateDirectory([System.IO.Path]::GetDirectoryName($destination))
        if (-not $entryPath.EndsWith('/')) {
          $inputStream = $entry.Open()
          $outputStream = [System.IO.File]::Create($destination)
          $copyStart = if ($totalUnpackedBytes -gt 0) { 80 + [int](12 * $stagedUnpackedBytes / $totalUnpackedBytes) } else { 92 }
          $copyEnd = if ($totalUnpackedBytes -gt 0) { 80 + [int](12 * ($stagedUnpackedBytes + $entry.Length) / $totalUnpackedBytes) } else { 92 }
          try {
            Copy-StreamWithProgress -InputStream $inputStream -OutputStream $outputStream -Length $entry.Length -StartPercent $copyStart -EndPercent $copyEnd -Message "Preparing resources ($fileIndex of $($unpackedFiles.Count))..."
          } finally {
            $inputStream.Dispose()
            $outputStream.Dispose()
          }
          $stagedUnpackedBytes += $entry.Length
          $fileIndex++
        }
      }

      Write-ProgressEvent -Percent 92 -Message 'Checking staged package integrity...'
      $stagedStream = [System.IO.File]::OpenRead($asarPath)
      try {
        $stagedHash = Get-StreamSha256 -Stream $stagedStream -Length $stagedStream.Length -StartPercent 92 -EndPercent 99 -Message 'Verifying prepared application archive...'
      } finally {
        $stagedStream.Dispose()
      }
      if ($stagedHash -cne $update.Manifest.sha256.ToLowerInvariant()) {
        throw 'The staged app.asar checksum does not match the update manifest.'
      }
      $update.Manifest | ConvertTo-Json -Depth 8 | Set-Content -LiteralPath (Join-Path $targetStage 'manifest.json') -Encoding utf8
    } catch {
      Remove-Item -LiteralPath $targetStage -Recurse -Force -ErrorAction SilentlyContinue
      throw
    } finally {
      $update.Archive.Dispose()
    }

    $info = Get-ManifestInfo -Manifest $update.Manifest
    $info.stagePath = $targetStage
    Write-ProgressEvent -Percent 100 -Message 'Update package is ready to install.'
    Write-Output ($info | ConvertTo-Json -Compress)
    exit 0
  }

  if (-not $StagePath -or -not (Test-Path -LiteralPath (Join-Path $StagePath 'app.asar') -PathType Leaf)) {
    throw 'The staged update files are missing. Select the update package again.'
  }
  $stagedManifestPath = Join-Path $StagePath 'manifest.json'
  if (-not (Test-Path -LiteralPath $stagedManifestPath -PathType Leaf)) {
    throw 'The staged update manifest is missing. Select the update package again.'
  }
  $stagedManifest = Get-Content -LiteralPath $stagedManifestPath -Raw | ConvertFrom-Json
  if (
    $stagedManifest.format -cne 'studio-gfx-update' -or
    $stagedManifest.appId -cne $ExpectedAppId -or
    $stagedManifest.variant -cne $ExpectedVariant -or
    $stagedManifest.version -notmatch '^\d+\.\d+\.\d+(\.\d+)?$' -or
    -not $stagedManifest.files -or
    $stagedManifest.files.'app.asar' -cne $stagedManifest.sha256 -or
    (Get-FileHash -LiteralPath (Join-Path $StagePath 'app.asar') -Algorithm SHA256).Hash.ToLowerInvariant() -cne $stagedManifest.sha256.ToLowerInvariant()
  ) {
    throw 'The staged update failed its final identity or integrity check.'
  }
  foreach ($file in $stagedManifest.files.PSObject.Properties) {
    $relativePath = [string]$file.Name
    if ($relativePath -ceq 'app.asar') { continue }
    if (
      -not $relativePath.StartsWith('app.asar.unpacked/', [System.StringComparison]::Ordinal) -or
      $relativePath.Contains('\') -or
      $relativePath.Split('/') -contains '..' -or
      $file.Value -notmatch '^[A-Fa-f0-9]{64}$'
    ) {
      throw "The staged update manifest contains an unsafe file entry: $relativePath"
    }
    $stagedFilePath = Join-Path $StagePath ($relativePath -replace '/', [System.IO.Path]::DirectorySeparatorChar)
    if (-not (Test-Path -LiteralPath $stagedFilePath -PathType Leaf)) {
      throw "A staged update file is missing: $relativePath"
    }
    if ((Get-FileHash -LiteralPath $stagedFilePath -Algorithm SHA256).Hash.ToLowerInvariant() -cne $file.Value.ToLowerInvariant()) {
      throw "A staged update file failed its integrity check: $relativePath"
    }
  }
  if ($ProcessId -le 0 -or -not (Test-Path -LiteralPath (Join-Path $ResourcesPath 'app.asar') -PathType Leaf)) {
    throw 'The installed application files could not be located.'
  }
  if (-not (Test-Path -LiteralPath $ExecutablePath -PathType Leaf)) {
    throw 'The installed application executable could not be located.'
  }

  try {
    Wait-Process -Id $ProcessId -Timeout 120 -ErrorAction Stop
  } catch {
    if (Get-Process -Id $ProcessId -ErrorAction SilentlyContinue) {
      throw 'Graphics Studio did not close in time. The update was not installed.'
    }
  }
  $applicationClosed = $true

  $liveAsar = Join-Path $ResourcesPath 'app.asar'
  $incomingAsar = Join-Path $ResourcesPath 'app.asar.update'
  $backupAsar = Join-Path $ResourcesPath 'app.asar.previous'
  $liveUnpacked = Join-Path $ResourcesPath 'app.asar.unpacked'
  $stagedUnpacked = Join-Path $StagePath 'app.asar.unpacked'
  $backupUnpacked = Join-Path $ResourcesPath 'app.asar.unpacked.previous'
  $incomingUnpacked = Join-Path $ResourcesPath 'app.asar.unpacked.update'
  $asarBackedUp = $false
  $unpackedBackedUp = $false
  $newAsarInstalled = $false
  $newUnpackedInstalled = $false

  Copy-Item -LiteralPath (Join-Path $StagePath 'app.asar') -Destination $incomingAsar -Force
  if (Test-Path -LiteralPath $stagedUnpacked -PathType Container) {
    if (Test-Path -LiteralPath $incomingUnpacked) {
      Remove-Item -LiteralPath $incomingUnpacked -Recurse -Force
    }
    Copy-Item -LiteralPath $stagedUnpacked -Destination $incomingUnpacked -Recurse -Force
  }

  try {
    if (Test-Path -LiteralPath $backupAsar) { Remove-Item -LiteralPath $backupAsar -Force }
    Move-Item -LiteralPath $liveAsar -Destination $backupAsar
    $asarBackedUp = $true

    if (Test-Path -LiteralPath $liveUnpacked) {
      if (Test-Path -LiteralPath $backupUnpacked) { Remove-Item -LiteralPath $backupUnpacked -Recurse -Force }
      Move-Item -LiteralPath $liveUnpacked -Destination $backupUnpacked
      $unpackedBackedUp = $true
    }

    Move-Item -LiteralPath $incomingAsar -Destination $liveAsar
    $newAsarInstalled = $true
    if (Test-Path -LiteralPath $incomingUnpacked) {
      Move-Item -LiteralPath $incomingUnpacked -Destination $liveUnpacked
      $newUnpackedInstalled = $true
    }
    if ((Get-FileHash -LiteralPath $liveAsar -Algorithm SHA256).Hash.ToLowerInvariant() -cne $stagedManifest.sha256.ToLowerInvariant()) {
      throw 'The installed app.asar failed its final integrity check.'
    }
    foreach ($file in $stagedManifest.files.PSObject.Properties) {
      $relativePath = [string]$file.Name
      if ($relativePath -ceq 'app.asar') { continue }
      $installedFilePath = Join-Path $ResourcesPath ($relativePath -replace '/', [System.IO.Path]::DirectorySeparatorChar)
      if (
        -not (Test-Path -LiteralPath $installedFilePath -PathType Leaf) -or
        (Get-FileHash -LiteralPath $installedFilePath -Algorithm SHA256).Hash.ToLowerInvariant() -cne $file.Value.ToLowerInvariant()
      ) {
        throw "The installed update file failed its final integrity check: $relativePath"
      }
    }
  } catch {
    if (Test-Path -LiteralPath $incomingAsar) { Remove-Item -LiteralPath $incomingAsar -Force -ErrorAction SilentlyContinue }
    if ($newAsarInstalled -and (Test-Path -LiteralPath $liveAsar)) {
      Remove-Item -LiteralPath $liveAsar -Force -ErrorAction SilentlyContinue
    }
    if ($asarBackedUp -and (Test-Path -LiteralPath $backupAsar)) {
      Move-Item -LiteralPath $backupAsar -Destination $liveAsar
    }
    if ($newUnpackedInstalled -and (Test-Path -LiteralPath $liveUnpacked)) {
      Remove-Item -LiteralPath $liveUnpacked -Recurse -Force -ErrorAction SilentlyContinue
    }
    if ($unpackedBackedUp -and (Test-Path -LiteralPath $backupUnpacked)) {
      Move-Item -LiteralPath $backupUnpacked -Destination $liveUnpacked
    }
    throw
  }

  if (Test-Path -LiteralPath $backupAsar) { Remove-Item -LiteralPath $backupAsar -Force }
  if (Test-Path -LiteralPath $backupUnpacked) { Remove-Item -LiteralPath $backupUnpacked -Recurse -Force }
  Remove-Item -LiteralPath $StagePath -Recurse -Force -ErrorAction SilentlyContinue
  Start-Process -FilePath $ExecutablePath
  exit 0
} catch {
  $message = $_.Exception.Message
  if ($Mode -eq 'Apply' -and -not $applicationClosed -and $ProcessId -gt 0) {
    for ($attempt = 0; $attempt -lt 50; $attempt++) {
      if (-not (Get-Process -Id $ProcessId -ErrorAction SilentlyContinue)) {
        $applicationClosed = $true
        break
      }
      Start-Sleep -Milliseconds 100
    }
  }
  if ($Mode -eq 'Apply' -and $applicationClosed -and (Test-Path -LiteralPath $ExecutablePath -PathType Leaf)) {
    try {
      if ($StagePath -and (Test-Path -LiteralPath $StagePath)) {
        Remove-Item -LiteralPath $StagePath -Recurse -Force -ErrorAction SilentlyContinue
      }
      Start-Process -FilePath $ExecutablePath
    } catch {
      $message += " Graphics Studio could not be restarted: $($_.Exception.Message)"
    }
  }
  [Console]::Error.WriteLine($message)
  exit 1
}

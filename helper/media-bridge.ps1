# Notch media bridge: Windows media sessions (SMTC) -> JSON lines on stdout.
# Reads commands from stdin: playpause, next, prev, "seek <ms>".
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
try { [Console]::OutputEncoding = New-Object System.Text.UTF8Encoding($false) } catch { }

Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager, Windows.Media.Control, ContentType=WindowsRuntime]
$null = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionMediaProperties, Windows.Media.Control, ContentType=WindowsRuntime]
$null = [Windows.Storage.Streams.IRandomAccessStreamWithContentType, Windows.Storage.Streams, ContentType=WindowsRuntime]

$script:OutLock = New-Object System.Object

function Emit($obj) {
  try {
    $json = $obj | ConvertTo-Json -Compress -Depth 5
    [System.Threading.Monitor]::Enter($script:OutLock)
    try {
      [Console]::Out.WriteLine($json)
      [Console]::Out.Flush()
    } finally {
      [System.Threading.Monitor]::Exit($script:OutLock)
    }
  } catch { }
}

$asTaskGeneric = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
  $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1'
})[0]

function Await($op, $type) {
  $m = $asTaskGeneric.MakeGenericMethod($type)
  $t = $m.Invoke($null, @($op))
  if (-not $t.Wait(6000)) { throw 'WinRT await timeout' }
  return $t.Result
}

function FriendlyAppName([string]$appId) {
  $s = ''
  if ($appId) { $s = $appId.ToLowerInvariant() }
  if ($s.Contains('spotify')) { return 'Spotify' }
  if ($s.Contains('msedge')) { return 'Edge' }
  if ($s.Contains('chrome')) { return 'Chrome' }
  if ($s.Contains('brave')) { return 'Brave' }
  if ($s.Contains('opera')) { return 'Opera' }
  if ($s.Contains('firefox')) { return 'Firefox' }
  if ($s.Contains('vlc')) { return 'VLC' }
  if ($s.Contains('foobar')) { return 'foobar2000' }
  if ($s.Contains('applemusic') -or $s.Contains('itunes')) { return 'Apple Music' }
  if ($s.Contains('tidal')) { return 'TIDAL' }
  if ($s.Contains('deezer')) { return 'Deezer' }
  if ($s.Contains('youtube')) { return 'YouTube' }
  if ($s.Contains('amazon')) { return 'Amazon Music' }
  if ($s.Contains('zune') -or $s.Contains('mediaplayer') -or $s.Contains('music')) { return 'Media Player' }
  if ([string]::IsNullOrWhiteSpace($appId)) { return 'Media' }
  try {
    $slash = $appId.LastIndexOf('\')
    $name = $appId
    if ($slash -ge 0) { $name = $appId.Substring($slash + 1) }
    if ($name.EndsWith('.exe', [System.StringComparison]::OrdinalIgnoreCase)) {
      $name = $name.Substring(0, $name.Length - 4)
    }
    if ([string]::IsNullOrWhiteSpace($name)) { return 'Media' }
    return $name
  } catch {
    return 'Media'
  }
}

function FetchArt($thumb) {
  if ($null -eq $thumb) { return $null }
  try {
    $stream = Await ($thumb.OpenReadAsync()) ([Windows.Storage.Streams.IRandomAccessStreamWithContentType])
    if ($null -eq $stream) { return $null }
    try {
      if ($stream.Size -le 0 -or $stream.Size -gt 12582912) { return $null }
      $net = [System.IO.WindowsRuntimeStreamExtensions]::AsStreamForRead($stream)
      $ms = New-Object System.IO.MemoryStream
      $net.CopyTo($ms)
      $bytes = $ms.ToArray()
      $ms.Dispose()
      if ($bytes.Length -eq 0) { return $null }

      $mime = 'image/png'
      if ($bytes.Length -ge 3 -and $bytes[0] -eq 255 -and $bytes[1] -eq 216 -and $bytes[2] -eq 255) {
        $mime = 'image/jpeg'
      } elseif ($bytes.Length -ge 12 -and $bytes[8] -eq 87 -and $bytes[9] -eq 69 -and $bytes[10] -eq 66 -and $bytes[11] -eq 80) {
        $mime = 'image/webp'
      } elseif ($bytes.Length -ge 2 -and $bytes[0] -eq 66 -and $bytes[1] -eq 77) {
        $mime = 'image/bmp'
      } elseif ($bytes.Length -ge 4 -and $bytes[0] -eq 71 -and $bytes[1] -eq 73 -and $bytes[2] -eq 70) {
        $mime = 'image/gif'
      }
      return 'data:' + $mime + ';base64,' + [Convert]::ToBase64String($bytes)
    } finally {
      try { $stream.Dispose() } catch { }
    }
  } catch {
    return $null
  }
}

function Get-Session($manager) {
  $current = $null
  try { $current = $manager.GetCurrentSession() } catch { }
  if ($null -ne $current) {
    try {
      if ($current.GetPlaybackInfo().PlaybackStatus.ToString() -eq 'Playing') { return $current }
    } catch { }
  }
  try {
    $all = $manager.GetSessions()
    foreach ($s in $all) {
      try {
        if ($s.GetPlaybackInfo().PlaybackStatus.ToString() -eq 'Playing') { return $s }
      } catch { }
    }
    if ($null -ne $current) { return $current }
    if ($null -ne $all -and $all.Count -gt 0) { return $all[0] }
  } catch { }
  return $current
}

$manager = $null
while ($null -eq $manager) {
  try {
    $manager = Await ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager]::RequestAsync()) ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager])
  } catch {
    Start-Sleep -Milliseconds 800
  }
}
Emit @{ type = 'ready' }

try {
  $reader = New-Object System.IO.StreamReader -ArgumentList ([Console]::OpenStandardInput()), ([System.Text.Encoding]::UTF8)
  $readTask = $reader.ReadLineAsync()
} catch {
  $readTask = $null
}

$lastArtKey = $null
$lastArtOk = $false
$artTries = 0
$lastArtAttempt = [DateTime]::MinValue
$hadSession = $false
$lastSession = $null
$lastPoll = [DateTime]::MinValue

while ($true) {
  if ($null -ne $readTask -and $readTask.IsCompleted) {
    $line = $null
    try { $line = $readTask.Result } catch { $line = $null }
    if ($null -eq $line) { break }
    $cmd = $line.Trim()
    $readTask = $reader.ReadLineAsync()
    if ($cmd.Length -gt 0) {
      try {
        $sess = $null
        try { $sess = $manager.GetCurrentSession() } catch { }
        if ($null -eq $sess) { $sess = $lastSession }
        if ($null -ne $sess) {
          if ($cmd -eq 'playpause') {
            $null = $sess.TryTogglePlayPauseAsync()
          } elseif ($cmd -eq 'next') {
            $null = $sess.TrySkipNextAsync()
          } elseif ($cmd -eq 'prev') {
            $null = $sess.TrySkipPreviousAsync()
          } elseif ($cmd.StartsWith('seek ')) {
            $ms = 0L
            if ([long]::TryParse($cmd.Substring(5), [ref]$ms)) {
              if ($ms -lt 0) { $ms = 0 }
              $null = $sess.TryChangePlaybackPositionAsync($ms * 10000L)
            }
          }
        }
      } catch { }
    }
  }

  $now = [DateTime]::UtcNow
  if (($now - $lastPoll).TotalMilliseconds -ge 350) {
    $lastPoll = $now
    try {
      $session = Get-Session $manager
      if ($null -eq $session) {
        if ($hadSession) {
          $hadSession = $false
          $lastArtKey = $null
          $lastArtOk = $false
          $artTries = 0
          $lastArtAttempt = [DateTime]::MinValue
          $lastSession = $null
          Emit @{ type = 'media'; hasSession = $false }
        }
      } else {
        $lastSession = $session
        $props = Await ($session.TryGetMediaPropertiesAsync()) ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionMediaProperties])
        $info = $session.GetPlaybackInfo()
        $timeline = $session.GetTimelineProperties()

        $status = 'Unknown'
        $playing = $false
        if ($null -ne $info) {
          $status = $info.PlaybackStatus.ToString()
          $playing = ($status -eq 'Playing')
        }

        $title = ''
        $artist = ''
        $album = ''
        if ($null -ne $props) {
          if ($null -ne $props.Title) { $title = [string]$props.Title }
          if ($null -ne $props.Artist) { $artist = [string]$props.Artist }
          if ($null -ne $props.AlbumTitle) { $album = [string]$props.AlbumTitle }
        }

        $durationMs = 0.0
        $positionMs = 0.0
        try {
          $durationMs = [Math]::Max(0.0, $timeline.EndTime.TotalMilliseconds - $timeline.StartTime.TotalMilliseconds)
          $positionMs = [Math]::Max(0.0, $timeline.Position.TotalMilliseconds - $timeline.StartTime.TotalMilliseconds)
        } catch { }

        $appId = ''
        try { if ($null -ne $session.SourceAppUserModelId) { $appId = [string]$session.SourceAppUserModelId } } catch { }

        $artKey = $appId + '|' + $title + '|' + $album
        $art = $null
        if ($artKey -ne $lastArtKey) {
          $lastArtKey = $artKey
          $lastArtOk = $false
          $artTries = 0
          $lastArtAttempt = [DateTime]::MinValue
        }
        if (-not $lastArtOk -and $artTries -lt 3 -and $null -ne $props -and $null -ne $props.Thumbnail -and ($now - $lastArtAttempt).TotalMilliseconds -ge 1500) {
          $artTries++
          $lastArtAttempt = $now
          $art = FetchArt $props.Thumbnail
          if ($null -ne $art) { $lastArtOk = $true }
        }

        $canPlayPause = $true
        $canNext = $false
        $canPrev = $false
        $canSeek = $false
        if ($null -ne $info -and $null -ne $info.Controls) {
          $c = $info.Controls
          if ($null -ne $c.IsPlayPauseToggleEnabled) { $canPlayPause = [bool]$c.IsPlayPauseToggleEnabled }
          if ($null -ne $c.IsNextEnabled) { $canNext = [bool]$c.IsNextEnabled }
          if ($null -ne $c.IsPreviousEnabled) { $canPrev = [bool]$c.IsPreviousEnabled }
          if ($null -ne $c.IsPlaybackPositionEnabled) { $canSeek = [bool]$c.IsPlaybackPositionEnabled }
        }

        $hadSession = $true
        Emit ([ordered]@{
          type = 'media'
          hasSession = $true
          title = $title
          artist = $artist
          album = $album
          app = (FriendlyAppName $appId)
          playing = $playing
          status = $status
          positionMs = [Math]::Round($positionMs)
          durationMs = [Math]::Round($durationMs)
          canPlayPause = $canPlayPause
          canNext = $canNext
          canPrev = $canPrev
          canSeek = $canSeek
          artKey = $artKey
          art = $art
        })
      }
    } catch {
      Emit @{ type = 'helper-error'; message = ([string]$_.Exception.Message) }
    }
  }

  Start-Sleep -Milliseconds 25
}

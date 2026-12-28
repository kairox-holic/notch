# Notch clipboard bridge: watches the Windows clipboard and emits JSON lines.
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
try { [Console]::OutputEncoding = New-Object System.Text.UTF8Encoding($false) } catch { }

Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing

function Emit($obj) {
  try {
    [Console]::Out.WriteLine(($obj | ConvertTo-Json -Compress -Depth 3))
    [Console]::Out.Flush()
  } catch { }
}

$lastSig = ''

while ($true) {
  try {
    $text = $null
    try { $text = [System.Windows.Forms.Clipboard]::GetText() } catch { $text = $null }

    if (-not [string]::IsNullOrEmpty($text) -and $text.Trim().Length -gt 0) {
      if ($text.Length -gt 20000) { $text = $text.Substring(0, 20000) }
      if ($text -ne $lastSig) {
        $lastSig = $text
        Emit @{ type = 'clipboard'; kind = 'text'; text = $text }
      }
    } else {
      $img = $null
      try { $img = [System.Windows.Forms.Clipboard]::GetImage() } catch { $img = $null }
      if ($null -ne $img) {
        try {
          $ms = New-Object System.IO.MemoryStream
          $img.Save($ms, [System.Drawing.Imaging.ImageFormat]::Png)
          $bytes = $ms.ToArray()
          $ms.Dispose()
          if ($bytes.Length -gt 0 -and $bytes.Length -lt 5000000) {
            $b64 = [Convert]::ToBase64String($bytes)
            $sig = 'i:' + $b64.Length + ':' + $b64.Substring(0, 40) + ':' + $b64.Substring($b64.Length - 40)
            if ($sig -ne $lastSig) {
              $lastSig = $sig
              Emit @{ type = 'clipboard'; kind = 'image'; dataUrl = ('data:image/png;base64,' + $b64); width = $img.Width; height = $img.Height }
            }
          }
        } catch {
        } finally {
          try { $img.Dispose() } catch { }
        }
      }
    }
  } catch { }
  Start-Sleep -Milliseconds 500
}

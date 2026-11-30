# Verwijdert "kruimels" uit uitgesneden iconen: losse stukjes van een buur-icoon die aan de rand
# van de afbeelding hangen. Een stuk wordt doorzichtig gemaakt als het
#   - niet verbonden is met het grootste stuk (het icoon zelf),
#   - de rand van de afbeelding raakt,
#   - en kleiner is dan MaxPart (deel van het grootste stuk, standaard 15%).
# Losse stukjes BINNEN het icoon (een vlammetje, een touw) blijven staan.
#
# Gebruik:
#   pwsh tools/clean-icons.ps1 -Files assets/objects/riet.png          (één of meer bestanden)
#   pwsh tools/clean-icons.ps1 -Folder assets/objects -DryRun          (alles nakijken, niets wijzigen)

param(
  [string[]] $Files,
  [string]   $Folder,
  [double]   $MaxPart = 0.15,
  [int]      $AlphaMin = 10,
  [switch]   $DryRun
)

Add-Type -AssemblyName PresentationCore
Add-Type -TypeDefinition @"
using System; using System.Collections.Generic;
public static class Cleaner {
  // geeft het aantal gewiste pixels terug (0 = niets veranderd)
  public static int Clean(byte[] px, int w, int h, int alphaMin, double maxPart) {
    var label = new int[w * h]; var sizes = new List<int>{0}; var edge = new List<bool>{false};
    var stack = new Stack<int>();
    for (int i = 0; i < w * h; i++) {
      if (label[i] != 0 || px[i*4+3] < alphaMin) continue;
      int id = sizes.Count; sizes.Add(0); edge.Add(false);
      stack.Push(i); label[i] = id;
      while (stack.Count > 0) {
        int p = stack.Pop(), x = p % w, y = p / w; sizes[id]++;
        if (x == 0 || y == 0 || x == w - 1 || y == h - 1) edge[id] = true;
        for (int dy = -1; dy <= 1; dy++) for (int dx = -1; dx <= 1; dx++) {
          int nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
          int q = ny * w + nx; if (label[q] != 0 || px[q*4+3] < alphaMin) continue;
          label[q] = id; stack.Push(q);
        }
      }
    }
    int big = 0; for (int k = 1; k < sizes.Count; k++) if (sizes[k] > sizes[big]) big = k;
    var drop = new bool[sizes.Count];
    for (int k = 1; k < sizes.Count; k++) drop[k] = k != big && edge[k] && sizes[k] < maxPart * sizes[big];
    int n = 0;
    for (int i = 0; i < w * h; i++) {
      // ook de zachte rand (alpha < alphaMin) rond een gewist stukje meenemen
      if (label[i] != 0 && drop[label[i]]) { px[i*4] = px[i*4+1] = px[i*4+2] = px[i*4+3] = 0; n++; }
    }
    return n;
  }
}
"@

$list = @()
if ($Files) { $list += $Files | ForEach-Object { Resolve-Path $_ } }
if ($Folder) { $list += Get-ChildItem $Folder -Filter *.png | ForEach-Object FullName }
foreach ($file in $list) {
  $s = [IO.File]::OpenRead($file)
  try { $f = [System.Windows.Media.Imaging.BitmapDecoder]::Create($s, "None", "OnLoad").Frames[0] } finally { $s.Close() }
  $c = New-Object System.Windows.Media.Imaging.FormatConvertedBitmap($f, [System.Windows.Media.PixelFormats]::Bgra32, $null, 0)
  $w = $c.PixelWidth; $h = $c.PixelHeight; $px = New-Object byte[] ($w * $h * 4); $c.CopyPixels($px, $w * 4, 0)
  $n = [Cleaner]::Clean($px, $w, $h, $AlphaMin, $MaxPart)
  if ($n -eq 0) { continue }
  "{0,-22} {1} pixels gewist{2}" -f [IO.Path]::GetFileNameWithoutExtension($file), $n, $(if ($DryRun) { " (dry-run)" } else { "" })
  if ($DryRun) { continue }
  $bmp = [System.Windows.Media.Imaging.BitmapSource]::Create($w, $h, 96, 96, [System.Windows.Media.PixelFormats]::Bgra32, $null, $px, $w * 4)
  $enc = New-Object System.Windows.Media.Imaging.PngBitmapEncoder; $enc.Frames.Add([System.Windows.Media.Imaging.BitmapFrame]::Create($bmp))
  $o = [IO.File]::Create($file); try { $enc.Save($o) } finally { $o.Close() }
}

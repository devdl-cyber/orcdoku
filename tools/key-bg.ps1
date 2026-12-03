# Maakt een egale (donkergrijze) achtergrond doorzichtig, zonder de zwarte omlijning van iconen te raken.
# Anders dan slice-objects -BlackBg (alles <= donker) kijkt dit naar de AFSTAND tot de achtergrondkleur:
# pixels die erop lijken en met de rand verbonden zijn, worden doorzichtig; donkerder (omlijning) of
# lichter (het icoon zelf) blijft staan. De achtergrondkleur = mediaan van de rand van het blad.
#
# Gebruik:
#   pwsh tools/key-bg.ps1 -Sheet assets/4.png -Out assets/cartoon/zitmoeras.png [-Tol 10] [-Shadow 12] [-Holes 150]
# Daarna gewoon snijden:  pwsh tools/slice-objects.ps1 -Sheet assets/cartoon/zitmoeras.png -OutDir ... -Names ...

param(
  [Parameter(Mandatory)] [string] $Sheet,
  [Parameter(Mandatory)] [string] $Out,
  [int] $Tol = 10,    # max. verschil per kanaal met de achtergrondkleur
  [int] $Shadow = 0,  # >0: ook grijze schaduw tussen deze helderheid en de achtergrond weghalen
                      # (bv. 12: schaduw 14-19 weg, zwarte omlijning 2-9 blijft)
  [int] $Holes = 0    # >0: ook ingesloten achtergrond (tussen takken, kettingen) van minstens zoveel pixels
)

Add-Type -AssemblyName PresentationCore
Add-Type -TypeDefinition @"
using System; using System.Collections.Generic;
public static class BgKeyer {
  public static int[] Key(byte[] px, int w, int h, int tol, int shadow, int holes) {
    // achtergrondkleur: mediaan per kanaal over de randpixels (BGRA)
    var edge = new List<int>();
    for (int x = 0; x < w; x++) { edge.Add(x); edge.Add((h - 1) * w + x); }
    for (int y = 0; y < h; y++) { edge.Add(y * w); edge.Add(y * w + w - 1); }
    int[] bg = new int[3];
    for (int k = 0; k < 3; k++) { var v = new List<int>(); foreach (var i in edge) v.Add(px[i*4+k]); v.Sort(); bg[k] = v[v.Count / 2]; }
    int bgMax = Math.Max(bg[0], Math.Max(bg[1], bg[2]));
    Func<int,bool> isStrict = i => Math.Abs(px[i*4] - bg[0]) <= tol && Math.Abs(px[i*4+1] - bg[1]) <= tol && Math.Abs(px[i*4+2] - bg[2]) <= tol;
    Func<int,bool> isBg = i => {
      int b = px[i*4], g = px[i*4+1], r = px[i*4+2];
      if (isStrict(i)) return true;
      // schaduw: grijs (weinig kleur), donkerder dan de achtergrond maar lichter dan de omlijning
      int mx = Math.Max(r, Math.Max(g, b)), mn = Math.Min(r, Math.Min(g, b));
      return shadow > 0 && mx >= shadow && mx <= bgMax + tol && mx - mn <= 12;
    };
    var seen = new bool[w * h]; var stack = new Stack<int>(edge); int n = 0;
    while (stack.Count > 0) {
      int p = stack.Pop(); if (seen[p] || !isBg(p)) continue;
      seen[p] = true; px[p*4+3] = 0; n++;
      int x = p % w, y = p / w;
      if (x > 0) stack.Push(p - 1); if (x < w - 1) stack.Push(p + 1);
      if (y > 0) stack.Push(p - w); if (y < h - 1) stack.Push(p + w);
    }
    // ingesloten stukken achtergrond: elk los gebied van precies de achtergrondkleur (geen schaduwband:
    // donkergrijs ijzer/steen binnenin een icoon moet blijven) dat groot genoeg is
    if (holes > 0) for (int s = 0; s < w * h; s++) {
      if (seen[s] || !isStrict(s)) continue;
      var part = new List<int>(); stack.Push(s);
      while (stack.Count > 0) {
        int p = stack.Pop(); if (seen[p] || !isStrict(p)) continue;
        seen[p] = true; part.Add(p);
        int x = p % w, y = p / w;
        if (x > 0) stack.Push(p - 1); if (x < w - 1) stack.Push(p + 1);
        if (y > 0) stack.Push(p - w); if (y < h - 1) stack.Push(p + w);
      }
      if (part.Count >= holes) foreach (var p in part) { px[p*4+3] = 0; n++; }
    }
    return new int[] { n, bg[2], bg[1], bg[0] };
  }
}
"@

$src = [System.Windows.Media.Imaging.BitmapFrame]::Create([Uri](Resolve-Path $Sheet).Path)
$bmp = New-Object System.Windows.Media.Imaging.FormatConvertedBitmap($src, [System.Windows.Media.PixelFormats]::Bgra32, $null, 0)
$w = $bmp.PixelWidth; $h = $bmp.PixelHeight
$px = New-Object byte[] ($w * $h * 4)
$bmp.CopyPixels($px, $w * 4, 0)
$r = [BgKeyer]::Key($px, $w, $h, $Tol, $Shadow, $Holes)
$outBmp = [System.Windows.Media.Imaging.BitmapSource]::Create($w, $h, 96, 96, [System.Windows.Media.PixelFormats]::Bgra32, $null, $px, $w * 4)
$enc = New-Object System.Windows.Media.Imaging.PngBitmapEncoder
$enc.Frames.Add([System.Windows.Media.Imaging.BitmapFrame]::Create($outBmp))
$fs = [System.IO.File]::Create((Join-Path (Get-Location) $Out)); $enc.Save($fs); $fs.Close()
"{0}: achtergrond rgb({1},{2},{3}), {4:N1}% doorzichtig -> {5}" -f $Sheet, $r[1], $r[2], $r[3], (100.0 * $r[0] / ($w * $h)), $Out

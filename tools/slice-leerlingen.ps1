param($Sheet, $OutDir)
# Snijdt de leerlingenportretten uit het blad (vaste kaders per portret) en maakt de achtergrond doorzichtig
# door enkel vanaf boven/links/rechts te vullen: de onderkant van een buste loopt open (shirt), daar niet.
Add-Type -AssemblyName PresentationCore,WindowsBase
Add-Type -TypeDefinition @"
using System; using System.Collections.Generic;
public static class Bust {
  public static void Key(byte[] px, int w, int h, int tol) {
    Func<int,bool> bg = i => { int b=px[i*4],g=px[i*4+1],r=px[i*4+2]; int mx=Math.Max(r,Math.Max(g,b)), mn=Math.Min(r,Math.Min(g,b)); return mn >= 255-tol*3 && mx-mn <= tol; };
    var seen = new bool[w*h]; var st = new Stack<int>();
    for (int x=0;x<w;x++) st.Push(x);
    for (int y=0;y<h;y++) { st.Push(y*w); st.Push(y*w+w-1); }
    while (st.Count>0) { int p=st.Pop(); if (seen[p]||!bg(p)) continue; seen[p]=true; px[p*4+3]=0;
      int x=p%w,y=p/w; if(x>0)st.Push(p-1); if(x<w-1)st.Push(p+1); if(y>0)st.Push(p-w); if(y<h-1)st.Push(p+w); }
  }
}
"@
$s = [IO.File]::OpenRead((Resolve-Path $Sheet)); $f = [System.Windows.Media.Imaging.BitmapDecoder]::Create($s, "None", "OnLoad").Frames[0]; $s.Close()
$src = [System.Windows.Media.Imaging.FormatConvertedBitmap]::new($f, [System.Windows.Media.PixelFormats]::Bgra32, $null, 0)
$boxes = @(@(48,30,238,244),@(317,18,260,255),@(607,7,252,267),@(892,15,262,259),@(1198,17,243,256),
 @(45,286,239,239,0,521),@(326,290,238,233),@(622,288,237,234),@(913,290,235,233),@(1206,275,242,247),
 @(45,525,239,259,522,9999),@(312,529,251,255),@(618,546,238,238),@(912,530,243,256,0,782),@(1197,545,251,238),
 @(44,796,243,228),@(319,790,242,234),@(620,788,233,236),@(912,786,243,238,783,9999),@(1209,787,226,237))
$i = 1
foreach ($b in $boxes) {
  $x = [Math]::Max(0, $b[0] - 6); $y = [Math]::Max(0, $b[1] - 6)
  $w = [Math]::Min($src.PixelWidth - $x, $b[2] + 12); $h = [Math]::Min($src.PixelHeight - $y, $b[3] + 12)
  $crop = [System.Windows.Media.Imaging.CroppedBitmap]::new($src, [System.Windows.Int32Rect]::new($x, $y, $w, $h))
  $px = New-Object byte[] ($w * $h * 4); $crop.CopyPixels($px, $w * 4, 0); [Bust]::Key($px, $w, $h, 6)
  if ($b.Count -gt 4) { for ($yy = 0; $yy -lt $h; $yy++) { $sy = $y + $yy; if ($sy -lt $b[4] -or $sy -gt $b[5]) { for ($xx = 0; $xx -lt $w; $xx++) { $px[($yy * $w + $xx) * 4 + 3] = 0 } } } }
  $bmp = [System.Windows.Media.Imaging.BitmapSource]::Create($w, $h, 96, 96, [System.Windows.Media.PixelFormats]::Bgra32, $null, $px, $w * 4)
  $e = [System.Windows.Media.Imaging.PngBitmapEncoder]::new(); $e.Frames.Add([System.Windows.Media.Imaging.BitmapFrame]::Create($bmp))
  $o = [IO.File]::Create((Join-Path (Resolve-Path $OutDir) ("leerling-{0:D2}.png" -f $i))); $e.Save($o); $o.Close(); $i++
}

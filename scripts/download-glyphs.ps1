$ErrorActionPreference = "Continue"
$fonts = @("Noto%20Sans%20Regular", "Noto%20Sans%20Bold", "Noto%20Sans%20Italic", "Noto%20Sans%20Medium")
$ranges = @("0-255", "256-511")
$fontDirs = @("Noto Sans Regular", "Noto Sans Bold", "Noto Sans Italic", "Noto Sans Medium")

for ($i = 0; $i -lt $fonts.Length; $i++) {
    $f = $fonts[$i]
    $dir = $fontDirs[$i]
    foreach ($r in $ranges) {
        $url = "https://demotiles.maplibre.org/font/" + $f + "/" + $r + ".pbf"
        $out = "public/map/glyphs/" + $dir + "/" + $r + ".pbf"
        New-Item -ItemType Directory -Force -Path ("public/map/glyphs/" + $dir) | Out-Null
        try {
            Invoke-WebRequest -Uri $url -OutFile $out -UseBasicParsing -TimeoutSec 30
            $size = (Get-Item $out).Length
            Write-Host ("OK  " + $dir + " " + $r + " (" + $size + " bytes)")
        } catch {
            $err = $_.Exception.Message
            Write-Host ("FAIL " + $dir + " " + $r + " : " + $err)
        }
    }
}
Write-Host "---"
Get-ChildItem -Recurse public/map/glyphs | Select-Object FullName, Length

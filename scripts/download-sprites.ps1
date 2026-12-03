$ErrorActionPreference = "Continue"

$urls = @(
    @{ url = "https://demotiles.maplibre.org/sprite.json"; out = "public/map/sprite.json" },
    @{ url = "https://demotiles.maplibre.org/sprite.png"; out = "public/map/sprite.png" }
)

foreach ($u in $urls) {
    try {
        Invoke-WebRequest -Uri $u.url -OutFile $u.out -UseBasicParsing -TimeoutSec 30
        $size = (Get-Item $u.out).Length
        Write-Host ("OK " + $u.out + " (" + $size + " bytes)")
    } catch {
        $err = $_.Exception.Message
        Write-Host ("FAIL " + $u.out + " : " + $err)
    }
}

Write-Host "---"
Get-ChildItem public/map/sprite.* | Select-Object Name, Length

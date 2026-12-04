# Optional design testing only. No real portfolio files are overwritten.
$demoFolder = Join-Path $PSScriptRoot 'images\demo'
New-Item -ItemType Directory -Force -Path $demoFolder | Out-Null
$photos = @{'hero.jpg'=36701597; 'dhaka-1.jpg'=34274524; 'denmark-1.jpg'=36232635; 'destination-1.jpg'=37907799; 'denmark-2.jpg'=36644413}
foreach ($entry in $photos.GetEnumerator()) {
  $id = $entry.Value
  $url = "https://images.pexels.com/photos/$id/pexels-photo-$id.jpeg?auto=compress&cs=tinysrgb&w=1600"
  $out = Join-Path $demoFolder $entry.Key
  try {
    Invoke-WebRequest -Uri $url -OutFile "$out.tmp" -UseBasicParsing -TimeoutSec 45 -ErrorAction Stop
    Move-Item -LiteralPath "$out.tmp" -Destination $out -Force
    Write-Host "Downloaded $($entry.Key)"
  } catch {
    Remove-Item -LiteralPath "$out.tmp" -ErrorAction SilentlyContinue
    Write-Warning "Could not download $($entry.Key): $($_.Exception.Message)"
  }
}
Write-Host 'Refresh the website. Demo photos are labeled; delete images/demo before publishing.'

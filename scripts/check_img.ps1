Add-Type -AssemblyName System.Drawing
$refImgPath = "C:\Users\user\.gemini\antigravity\brain\d27d4c4e-1061-4b69-a264-31ea038e9044\.user_uploaded\media_1793447922982_8fe8f3cf.jpg"
$img = [System.Drawing.Image]::FromFile($refImgPath)
Write-Host "Width: $($img.Width), Height: $($img.Height)"
$img.Dispose()

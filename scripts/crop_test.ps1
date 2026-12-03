Add-Type -AssemblyName System.Drawing

$srcPath = "C:\Users\user\.gemini\antigravity\brain\d27d4c4e-1061-4b69-a264-31ea038e9044\.user_uploaded\media_1793447922982_8fe8f3cf.jpg"
$img = [System.Drawing.Bitmap]::FromFile($srcPath)

# Let's crop just the 4 icons without text
# Card 1: Kurs ishi (Book)
# Card 2: Mustaqil ish (Doc + pen)
# Card 3: Referat (Stacked papers)
# Card 4: Presentation (Board with chart)

# Let's inspect the cards area first: X from 320 to 880, Y from 490 to 570
$cropArea = New-Object System.Drawing.Rectangle(320, 480, 560, 150)
$cardsBitmap = $img.Clone($cropArea, $img.PixelFormat)
$cardsBitmap.Save("c:\Users\user\Desktop\GoPay\public\images\test_cards_strip.png", [System.Drawing.Imaging.ImageFormat]::Png)
$cardsBitmap.Dispose()
$img.Dispose()
Write-Host "Saved strip"

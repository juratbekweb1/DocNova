Add-Type -AssemblyName System.Drawing

$srcPath = "C:\Users\user\.gemini\antigravity\brain\d27d4c4e-1061-4b69-a264-31ea038e9044\.user_uploaded\media_1793447922982_8fe8f3cf.jpg"
$img = [System.Drawing.Bitmap]::FromFile($srcPath)

# We can crop the 4 icons individually:
# Card 1 (Book):
# In original image 1024x682:
# Card 1 is roughly at X: 335 to 465. The icon itself is around X: 350 to 425, Y: 495 to 555
$icon1Rect = New-Object System.Drawing.Rectangle(350, 496, 75, 62)
$icon1 = $img.Clone($icon1Rect, $img.PixelFormat)
$icon1.Save("c:\Users\user\Desktop\GoPay\public\images\icon_coursework_raw.png", [System.Drawing.Imaging.ImageFormat]::Png)
$icon1.Dispose()

# Card 2 (Mustaqil ish - document with pen):
$icon2Rect = New-Object System.Drawing.Rectangle(485, 496, 75, 62)
$icon2 = $img.Clone($icon2Rect, $img.PixelFormat)
$icon2.Save("c:\Users\user\Desktop\GoPay\public\images\icon_independent_raw.png", [System.Drawing.Imaging.ImageFormat]::Png)
$icon2.Dispose()

# Card 3 (Referat - papers):
$icon3Rect = New-Object System.Drawing.Rectangle(625, 496, 75, 62)
$icon3 = $img.Clone($icon3Rect, $img.PixelFormat)
$icon3.Save("c:\Users\user\Desktop\GoPay\public\images\icon_referat_raw.png", [System.Drawing.Imaging.ImageFormat]::Png)
$icon3.Dispose()

# Card 4 (Presentation - board):
$icon4Rect = New-Object System.Drawing.Rectangle(760, 496, 75, 62)
$icon4 = $img.Clone($icon4Rect, $img.PixelFormat)
$icon4.Save("c:\Users\user\Desktop\GoPay\public\images\icon_presentation_raw.png", [System.Drawing.Imaging.ImageFormat]::Png)
$icon4.Dispose()

$img.Dispose()
Write-Host "Raw icons cropped"

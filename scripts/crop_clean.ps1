Add-Type -AssemblyName System.Drawing

$srcPath = "C:\Users\user\.gemini\antigravity\brain\d27d4c4e-1061-4b69-a264-31ea038e9044\.user_uploaded\media_1793447922982_8fe8f3cf.jpg"
$img = [System.Drawing.Bitmap]::FromFile($srcPath)

# Let's inspect the cards:
# Card 1: X center ~ 392
# Card 2: X center ~ 528
# Card 3: X center ~ 664
# Card 4: X center ~ 802
# Y center ~ 525
# Let's crop 80x70 around each center:

function Crop-Icon($name, $cx, $cy, $w, $h) {
    $x = [int]($cx - $w/2)
    $y = [int]($cy - $h/2)
    $rect = New-Object System.Drawing.Rectangle($x, $y, $w, $h)
    $crop = $img.Clone($rect, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    
    # We want to make a smooth transparent vignette or remove the dark background
    # The card background color is around R: 10..18, G: 20..32, B: 45..65
    # Let's create a high quality 2x scaled or clean bordered version:
    $targetPath = "c:\Users\user\Desktop\GoPay\public\images\$name.png"
    $crop.Save($targetPath, [System.Drawing.Imaging.ImageFormat]::Png)
    $crop.Dispose()
    Write-Host "Cropped $name at ($x, $y, $w, $h)"
}

Crop-Icon "icon_coursework_clean" 393 525 76 65
Crop-Icon "icon_independent_clean" 530 525 76 65
Crop-Icon "icon_referat_clean" 665 525 76 65
Crop-Icon "icon_presentation_clean" 800 525 76 65

$img.Dispose()

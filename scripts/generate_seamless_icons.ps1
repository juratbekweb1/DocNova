Add-Type -AssemblyName System.Drawing

$srcPath = "C:\Users\user\.gemini\antigravity\brain\d27d4c4e-1061-4b69-a264-31ea038e9044\.user_uploaded\media_1793447922982_8fe8f3cf.jpg"
$img = [System.Drawing.Bitmap]::FromFile($srcPath)

function Make-Seamless-Icon($name, $cx, $cy, $w, $h) {
    $x = [int]($cx - $w/2)
    $y = [int]($cy - $h/2)
    $rect = New-Object System.Drawing.Rectangle($x, $y, $w, $h)
    $crop = $img.Clone($rect, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    
    # We will create a new bitmap with alpha channel
    $out = New-Object System.Drawing.Bitmap($w, $h, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    
    # The card background color in original render is around (R: 9, G: 17, B: 38)
    for ($py = 0; $py -lt $h; $py++) {
        for ($px = 0; $px -lt $w; $px++) {
            $p = $crop.GetPixel($px, $py)
            
            # Distance from edge for feathering
            $dx = [Math]::Min($px, $w - 1 - $px)
            $dy = [Math]::Min($py, $h - 1 - $py)
            $distFromEdge = [Math]::Min($dx, $dy)
            
            # Calculate luminance
            $lum = 0.299 * $p.R + 0.587 * $p.G + 0.114 * $p.B
            
            # Base alpha based on distance from edge to prevent hard box edges
            $edgeFactor = 1.0
            if ($distFromEdge -lt 6) {
                $edgeFactor = $distFromEdge / 6.0
            }
            
            # If the pixel is dark background (lum < 28 and blue < 55)
            # We smoothly fade it out
            $alpha = 255.0
            if ($lum -lt 30) {
                $alpha = [Math]::Max(0.0, ($lum - 10) / 20.0 * 255.0)
            }
            $finalAlpha = [int]($alpha * $edgeFactor)
            if ($finalAlpha -gt 255) { $finalAlpha = 255 }
            if ($finalAlpha -lt 0) { $finalAlpha = 0 }
            
            $newColor = [System.Drawing.Color]::FromArgb($finalAlpha, $p.R, $p.G, $p.B)
            $out.SetPixel($px, $py, $newColor)
        }
    }
    
    $targetPath = "c:\Users\user\Desktop\GoPay\public\images\$name.png"
    $out.Save($targetPath, [System.Drawing.Imaging.ImageFormat]::Png)
    $out.Dispose()
    $crop.Dispose()
    Write-Host "Seamless icon created: $name"
}

# 1. Kurs ishi (Book)
Make-Seamless-Icon "student-coursework-3d" 393 525 76 65

# 2. Mustaqil ish (Doc + pen)
Make-Seamless-Icon "student-independent-3d" 530 525 76 65

# 3. Referat (Papers)
Make-Seamless-Icon "student-referat-3d" 665 525 76 65

# 4. Presentation (Board chart - center shifted slightly left to 797 to avoid right edge)
Make-Seamless-Icon "student-presentation-3d" 797 525 74 65

$img.Dispose()

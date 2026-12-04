Add-Type -AssemblyName System.Drawing

$srcPath = "C:\Users\user\.gemini\antigravity\brain\d27d4c4e-1061-4b69-a264-31ea038e9044\.user_uploaded\media_1793447922982_8fe8f3cf.jpg"
$img = [System.Drawing.Bitmap]::FromFile($srcPath)

# Exact bounding boxes from original 1024x682 image:
# In original reference image:
# Card 1 icon: X=354, Y=496, W=74, H=63 (Book)
# Card 2 icon: X=490, Y=496, W=74, H=63 (Document + pen)
# Card 3 icon: X=626, Y=496, W=74, H=63 (Papers)
# Card 4 icon: X=760, Y=496, W=78, H=63 (Presentation Board)

function Extract-Clean-Icon($name, $x, $y, $w, $h) {
    $rect = New-Object System.Drawing.Rectangle($x, $y, $w, $h)
    $crop = $img.Clone($rect, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    
    # We create a 2x upscaled smooth version (148x126) for retina clarity
    $scaled = New-Object System.Drawing.Bitmap($w * 2, $h * 2, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $g = [System.Drawing.Graphics]::FromImage($scaled)
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
    $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
    $g.DrawImage($crop, 0, 0, $w * 2, $h * 2)
    $g.Dispose()
    
    $savePath = "c:\Users\user\Desktop\GoPay\public\images\$name.png"
    $scaled.Save($savePath, [System.Drawing.Imaging.ImageFormat]::Png)
    $scaled.Dispose()
    $crop.Dispose()
    Write-Host "Created $savePath"
}

Extract-Clean-Icon "student-coursework-real-3d" 354 496 74 63
Extract-Clean-Icon "student-independent-real-3d" 490 496 74 63
Extract-Clean-Icon "student-referat-real-3d" 626 496 74 63
Extract-Clean-Icon "student-presentation-real-3d" 760 496 78 63

$img.Dispose()

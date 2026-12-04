Add-Type -AssemblyName System.Drawing

function Check-Bottom-Pixels($path) {
    $bmp = [System.Drawing.Bitmap]::FromFile($path)
    Write-Host "Analyzing $path ($($bmp.Width)x$($bmp.Height))"
    # check bottom 15 rows: if brightness is high (like white text), it has text
    for ($y = $bmp.Height - 15; $y -lt $bmp.Height; $y += 2) {
        $rowBright = 0
        for ($x = 0; $x -lt $bmp.Width; $x += 2) {
            $p = $bmp.GetPixel($x, $y)
            $lum = 0.299 * $p.R + 0.587 * $p.G + 0.114 * $p.B
            if ($lum -gt 150) { $rowBright++ }
        }
        Write-Host "Row $y: bright pixels = $rowBright"
    }
    $bmp.Dispose()
}

Check-Bottom-Pixels "c:\Users\user\Desktop\GoPay\public\images\icon_coursework_clean.png"
Check-Bottom-Pixels "c:\Users\user\Desktop\GoPay\public\images\icon_presentation_clean.png"

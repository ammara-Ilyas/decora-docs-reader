Add-Type -AssemblyName System.Drawing

$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent $PSScriptRoot
$Res = Join-Path $Root 'android\app\src\main\res'
$Assets = Join-Path $Root 'src\assets'
$PublicDir = Join-Path $Root 'public'
$SourceIconPath = Join-Path $Assets 'Glossy Blue File Conversion Icon.png'

if (!(Test-Path $SourceIconPath)) {
    throw "Source icon not found at $SourceIconPath"
}

function New-Color($hex, $alpha = 255) {
    $h = $hex.TrimStart('#')
    $r = [Convert]::ToInt32($h.Substring(0, 2), 16)
    $g = [Convert]::ToInt32($h.Substring(2, 2), 16)
    $b = [Convert]::ToInt32($h.Substring(4, 2), 16)
    return [System.Drawing.Color]::FromArgb($alpha, $r, $g, $b)
}

function New-RoundedRectPath([float]$x, [float]$y, [float]$w, [float]$h, [float]$r) {
    $path = New-Object System.Drawing.Drawing2D.GraphicsPath
    if ($r -le 0.5) {
        $path.AddRectangle([System.Drawing.RectangleF]::new($x, $y, $w, $h))
        return $path
    }
    $d = [Math]::Min($r * 2, [Math]::Min($w, $h))
    $path.AddArc($x, $y, $d, $d, 180, 90)
    $path.AddArc($x + $w - $d, $y, $d, $d, 270, 90)
    $path.AddArc($x + $w - $d, $y + $h - $d, $d, $d, 0, 90)
    $path.AddArc($x, $y + $h - $d, $d, $d, 90, 90)
    $path.CloseFigure()
    return $path
}

function New-TransparentMarkBitmap([string]$sourcePath) {
    $raw = [System.Drawing.Bitmap]::FromFile($sourcePath)
    $w = $raw.Width
    $h = $raw.Height
    $bmp = New-Object System.Drawing.Bitmap $w, $h, ([System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.DrawImage($raw, 0, 0, $w, $h)
    $g.Dispose()
    $raw.Dispose()

    $rect = [System.Drawing.Rectangle]::new(0, 0, $w, $h)
    $bmpData = $bmp.LockBits($rect, [System.Drawing.Imaging.ImageLockMode]::ReadWrite, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $byteCount = [Math]::Abs($bmpData.Stride) * $h
    $pixels = New-Object 'byte[]' $byteCount
    [System.Runtime.InteropServices.Marshal]::Copy($bmpData.Scan0, $pixels, 0, $byteCount)

    $total = $w * $h
    $visited = New-Object 'bool[]' $total
    $queue = New-Object 'int[]' $total
    $qHead = 0
    $qTail = 0

    for ($x = 0; $x -lt $w; $x++) {
        $i1 = $x
        $visited[$i1] = $true
        $queue[$qTail++] = $i1
        $i2 = ($h - 1) * $w + $x
        if (!$visited[$i2]) {
            $visited[$i2] = $true
            $queue[$qTail++] = $i2
        }
    }
    for ($y = 1; $y -lt ($h - 1); $y++) {
        $i1 = $y * $w
        if (!$visited[$i1]) {
            $visited[$i1] = $true
            $queue[$qTail++] = $i1
        }
        $i2 = $y * $w + ($w - 1)
        if (!$visited[$i2]) {
            $visited[$i2] = $true
            $queue[$qTail++] = $i2
        }
    }

    # Flood-fill outer near-white background to transparent while leaving enclosed white document interior untouched
    while ($qHead -lt $qTail) {
        $idx = $queue[$qHead++]
        $p = $idx * 4
        $b = $pixels[$p]
        $gr = $pixels[$p + 1]
        $r = $pixels[$p + 2]
        $a = $pixels[$p + 3]

        $minCh = [Math]::Min($r, [Math]::Min($gr, $b))
        $maxCh = [Math]::Max($r, [Math]::Max($gr, $b))
        $isNearWhite = ($a -lt 20) -or ($minCh -ge 235 -and ($maxCh - $minCh) -le 18)

        if ($isNearWhite) {
            $pixels[$p + 3] = 0
            $x = $idx % $w
            $y = [int](($idx - $x) / $w)

            if ($x -gt 0) {
                $n = $idx - 1
                if (!$visited[$n]) { $visited[$n] = $true; $queue[$qTail++] = $n }
            }
            if ($x -lt ($w - 1)) {
                $n = $idx + 1
                if (!$visited[$n]) { $visited[$n] = $true; $queue[$qTail++] = $n }
            }
            if ($y -gt 0) {
                $n = $idx - $w
                if (!$visited[$n]) { $visited[$n] = $true; $queue[$qTail++] = $n }
            }
            if ($y -lt ($h - 1)) {
                $n = $idx + $w
                if (!$visited[$n]) { $visited[$n] = $true; $queue[$qTail++] = $n }
            }
        }
    }

    # Soften 1px anti-aliased fringe next to cleared background and find tight bounding box
    $minX = $w; $minY = $h; $maxX = 0; $maxY = 0
    for ($y = 0; $y -lt $h; $y++) {
        $rowOff = $y * $w
        for ($x = 0; $x -lt $w; $x++) {
            $idx = $rowOff + $x
            $p = $idx * 4
            $alpha = $pixels[$p + 3]
            if ($alpha -gt 12) {
                if ($x -lt $minX) { $minX = $x }
                if ($y -lt $minY) { $minY = $y }
                if ($x -gt $maxX) { $maxX = $x }
                if ($y -gt $maxY) { $maxY = $y }
            }
        }
    }

    [System.Runtime.InteropServices.Marshal]::Copy($pixels, 0, $bmpData.Scan0, $byteCount)
    $bmp.UnlockBits($bmpData)

    $cw = [Math]::Max(1, $maxX - $minX + 1)
    $ch = [Math]::Max(1, $maxY - $minY + 1)
    $side = [Math]::Max($cw, $ch)
    $cropped = New-Object System.Drawing.Bitmap $side, $side, ([System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $cg = [System.Drawing.Graphics]::FromImage($cropped)
    $cg.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
    $cg.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $cg.Clear([System.Drawing.Color]::Transparent)
    $dx = [int](($side - $cw) / 2)
    $dy = [int](($side - $ch) / 2)
    $cg.DrawImage($bmp, [System.Drawing.Rectangle]::new($dx, $dy, $cw, $ch), [System.Drawing.Rectangle]::new($minX, $minY, $cw, $ch), [System.Drawing.GraphicsUnit]::Pixel)
    $cg.Dispose()
    $bmp.Dispose()
    return $cropped
}

$script:CleanMark = New-TransparentMarkBitmap $SourceIconPath

function Draw-MidnightBadge($g, [float]$x, [float]$y, [float]$size, [float]$radiusRatio, [bool]$isRound = $false) {
    $badgeBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
        [System.Drawing.PointF]::new($x, $y),
        [System.Drawing.PointF]::new($x + $size, $y + $size),
        (New-Color '#101B33'),
        (New-Color '#2563EB')
    )
    $blend = New-Object System.Drawing.Drawing2D.ColorBlend 3
    $blend.Colors = [System.Drawing.Color[]]@(
        (New-Color '#101B33'),
        (New-Color '#1E3A8A'),
        (New-Color '#2563EB')
    )
    $blend.Positions = [float[]]@(0.0, 0.55, 1.0)
    $badgeBrush.InterpolationColors = $blend

    if ($isRound) {
        $g.FillEllipse($badgeBrush, $x, $y, $size, $size)
        $rimPen = New-Object System.Drawing.Pen (New-Color '#93C5FD' 85), ([float][Math]::Max(1.0, $size * 0.012))
        $g.DrawEllipse($rimPen, $x, $y, $size, $size)
        $rimPen.Dispose()
    } else {
        $bp = New-RoundedRectPath $x $y $size $size ($size * $radiusRatio)
        $g.FillPath($badgeBrush, $bp)
        $rimPen = New-Object System.Drawing.Pen (New-Color '#93C5FD' 85), ([float][Math]::Max(1.0, $size * 0.012))
        $g.DrawPath($rimPen, $bp)
        $rimPen.Dispose()
        $bp.Dispose()
    }
    $badgeBrush.Dispose()
}

function Draw-CleanMark($g, [float]$x, [float]$y, [float]$size) {
    $g.DrawImage($script:CleanMark, $x, $y, $size, $size)
}

function Render-Asset([int]$width, [int]$height, [string]$kind) {
    $out = New-Object System.Drawing.Bitmap $width, $height, ([System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $g = [System.Drawing.Graphics]::FromImage($out)
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
    $g.Clear([System.Drawing.Color]::Transparent)

    if ($kind -eq 'splash') {
        # Midnight Pro soft launch gradient matching WelcomeScreen
        $bgBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
            [System.Drawing.PointF]::new(0, 0),
            [System.Drawing.PointF]::new($width, $height),
            (New-Color '#EFF6FF'),
            (New-Color '#E0EAFF')
        )
        $bgBlend = New-Object System.Drawing.Drawing2D.ColorBlend 3
        $bgBlend.Colors = [System.Drawing.Color[]]@(
            (New-Color '#EFF6FF'),
            (New-Color '#F8FAFC'),
            (New-Color '#E0EAFF')
        )
        $bgBlend.Positions = [float[]]@(0.0, 0.5, 1.0)
        $bgBrush.InterpolationColors = $bgBlend
        $g.FillRectangle($bgBrush, 0, 0, $width, $height)
        $bgBrush.Dispose()

        $minDim = [float][Math]::Min($width, $height)
        $badgeSize = $minDim * 0.28
        $bx = ($width - $badgeSize) / 2.0
        $by = ($height - $badgeSize) / 2.0

        # Subtle radial blue halo behind badge
        $haloSize = $badgeSize * 2.4
        $hx = ($width - $haloSize) / 2.0
        $hy = ($height - $haloSize) / 2.0
        $haloPath = New-Object System.Drawing.Drawing2D.GraphicsPath
        $haloPath.AddEllipse($hx, $hy, $haloSize, $haloSize)
        $haloBrush = New-Object System.Drawing.Drawing2D.PathGradientBrush $haloPath
        $haloBrush.CenterColor = (New-Color '#60A5FA' 75)
        $haloBrush.SurroundColors = [System.Drawing.Color[]]@((New-Color '#60A5FA' 0))
        $g.FillPath($haloBrush, $haloPath)
        $haloBrush.Dispose()
        $haloPath.Dispose()

        # Soft shadow under badge
        $shW = $badgeSize * 1.18
        $shH = $badgeSize * 0.30
        $shX = ($width - $shW) / 2.0
        $shY = $by + $badgeSize * 0.88
        $shPath = New-Object System.Drawing.Drawing2D.GraphicsPath
        $shPath.AddEllipse($shX, $shY, $shW, $shH)
        $shBrush = New-Object System.Drawing.Drawing2D.PathGradientBrush $shPath
        $shBrush.CenterColor = (New-Color '#101B33' 55)
        $shBrush.SurroundColors = [System.Drawing.Color[]]@((New-Color '#101B33' 0))
        $g.FillPath($shBrush, $shPath)
        $shBrush.Dispose()
        $shPath.Dispose()

        Draw-MidnightBadge $g $bx $by $badgeSize 0.25 $false
        $logoPad = $badgeSize * 0.16
        Draw-CleanMark $g ($bx + $logoPad) ($by + $logoPad) ($badgeSize - $logoPad * 2)
    }
    elseif ($kind -eq 'foreground') {
        # Safe zone for Android Adaptive Icon is central 66%
        $minDim = [float][Math]::Min($width, $height)
        $markSize = $minDim * 0.54
        $mx = ($width - $markSize) / 2.0
        $my = ($height - $markSize) / 2.0
        Draw-CleanMark $g $mx $my $markSize
    }
    elseif ($kind -eq 'round') {
        $minDim = [float][Math]::Min($width, $height)
        $pad = $minDim * 0.04
        $size = $minDim - $pad * 2
        Draw-MidnightBadge $g $pad $pad $size 0.5 $true
        $logoPad = $size * 0.17
        Draw-CleanMark $g ($pad + $logoPad) ($pad + $logoPad) ($size - $logoPad * 2)
    }
    elseif ($kind -eq 'legacy') {
        $minDim = [float][Math]::Min($width, $height)
        $pad = $minDim * 0.04
        $size = $minDim - $pad * 2
        Draw-MidnightBadge $g $pad $pad $size 0.24 $false
        $logoPad = $size * 0.16
        Draw-CleanMark $g ($pad + $logoPad) ($pad + $logoPad) ($size - $logoPad * 2)
    }
    else {
        # Master 1024x1024 app icon
        $minDim = [float][Math]::Min($width, $height)
        Draw-MidnightBadge $g 0 0 $minDim 0.25 $false
        $logoPad = $minDim * 0.16
        Draw-CleanMark $g $logoPad $logoPad ($minDim - $logoPad * 2)
    }

    $g.Dispose()
    return $out
}

function Save-Png($bitmap, [string]$path) {
    $dir = Split-Path -Parent $path
    if (!(Test-Path $dir)) { New-Item -ItemType Directory -Path $dir -Force | Out-Null }
    $bitmap.Save($path, [System.Drawing.Imaging.ImageFormat]::Png)
    $bitmap.Dispose()
}

# 1. Transparent cutout mark for React UI + master app icon + web favicon + master splash
$script:CleanMark.Save((Join-Path $Assets 'decora-brand-mark.png'), [System.Drawing.Imaging.ImageFormat]::Png)
Save-Png (Render-Asset 1024 1024 'icon') (Join-Path $Assets 'pdf-reader-app-icon.png')
Save-Png (Render-Asset 512 512 'icon') (Join-Path $PublicDir 'app-icon.png')
Save-Png (Render-Asset 1280 1920 'splash') (Join-Path $Assets 'pdf-reader-splash.png')

# 2. Android splash screens
$splashFiles = Get-ChildItem -Path $Res -Recurse -Filter 'splash.png'
foreach ($file in $splashFiles) {
    $orig = [System.Drawing.Image]::FromFile($file.FullName)
    $w = $orig.Width
    $h = $orig.Height
    $orig.Dispose()
    Save-Png (Render-Asset $w $h 'splash') $file.FullName
}

# 3. Android launcher mipmap icons
$mipmapDirs = Get-ChildItem -Path $Res -Directory -Filter 'mipmap-*'
foreach ($dir in $mipmapDirs) {
    $iconFiles = Get-ChildItem -Path $dir.FullName -Filter 'ic_launcher*.png'
    foreach ($file in $iconFiles) {
        $orig = [System.Drawing.Image]::FromFile($file.FullName)
        $w = $orig.Width
        $h = $orig.Height
        $orig.Dispose()
        $kind = switch ($file.Name) {
            'ic_launcher.png' { 'legacy' }
            'ic_launcher_round.png' { 'round' }
            'ic_launcher_foreground.png' { 'foreground' }
        }
        Save-Png (Render-Asset $w $h $kind) $file.FullName
    }
}

$script:CleanMark.Dispose()
Write-Host "Generated Midnight Pro app icons and splash screens from Glossy Blue File Conversion Icon.png."

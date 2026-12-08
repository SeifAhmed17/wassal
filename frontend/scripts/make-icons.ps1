# Draws Wassal's two app icons (a white W on the brand blue) into public\.
# Run: powershell -NoProfile -ExecutionPolicy Bypass -File frontend\scripts\make-icons.ps1
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

$public = Join-Path (Split-Path $PSScriptRoot) 'public'
foreach ($size in 192, 512) {
    $bitmap = New-Object System.Drawing.Bitmap $size, $size
    $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
    $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $graphics.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit
    # A full square: the phone cuts its own shape ("maskable"); the W stays inside the safe zone.
    $graphics.Clear([System.Drawing.ColorTranslator]::FromHtml('#1f6fba'))
    $font = New-Object System.Drawing.Font 'Segoe UI', ([single]($size * 0.42)), ([System.Drawing.FontStyle]::Bold), ([System.Drawing.GraphicsUnit]::Pixel)
    $format = New-Object System.Drawing.StringFormat
    $format.Alignment = [System.Drawing.StringAlignment]::Center
    $format.LineAlignment = [System.Drawing.StringAlignment]::Center
    $box = New-Object System.Drawing.RectangleF 0, 0, $size, $size
    $graphics.DrawString('W', $font, [System.Drawing.Brushes]::White, $box, $format)
    $path = Join-Path $public "icon-$size.png"
    $bitmap.Save($path, [System.Drawing.Imaging.ImageFormat]::Png)
    $font.Dispose(); $format.Dispose(); $graphics.Dispose(); $bitmap.Dispose()
    Write-Host "Wrote $path"
}

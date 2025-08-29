# PowerShell script to download hotel images
$imageUrls = @{
    "hotel1.jpg" = "https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800&h=600&fit=crop"
    "hotel2.jpg" = "https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?w=800&h=600&fit=crop"
    "hotel3.jpg" = "https://images.unsplash.com/photo-1571896349842-33c89424de2d?w=800&h=600&fit=crop"
    "hotel4.jpg" = "https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?w=800&h=600&fit=crop"
    "hotel5.jpg" = "https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?w=800&h=600&fit=crop"
    "default-hotel.jpg" = "https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800&h=600&fit=crop"
    "room-deluxe.jpg" = "https://images.unsplash.com/photo-1618773928121-c32242e63f39?w=800&h=600&fit=crop"
    "room-premium.jpg" = "https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=800&h=600&fit=crop"
    "room-luxury.jpg" = "https://images.unsplash.com/photo-1571896349842-33c89424de2d?w=800&h=600&fit=crop"
    "room-suite.jpg" = "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=800&h=600&fit=crop"
    "room-standard.jpg" = "https://images.unsplash.com/photo-1631049552057-403cdb8f0658?w=800&h=600&fit=crop"
    "room-sunlit.jpg" = "https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=800&h=600&fit=crop"
    "room-retroglow.jpg" = "https://images.unsplash.com/photo-1618773928121-c32242e63f39?w=800&h=600&fit=crop"
    "room-default.jpg" = "https://images.unsplash.com/photo-1618773928121-c32242e63f39?w=800&h=600&fit=crop"
}

# Create images directory if it doesn't exist
$imagesDir = "frontend/public/images"
if (!(Test-Path $imagesDir)) {
    New-Item -ItemType Directory -Path $imagesDir -Force
}

# Download each image
foreach ($image in $imageUrls.GetEnumerator()) {
    $filename = $image.Key
    $url = $image.Value
    $filepath = Join-Path $imagesDir $filename
    
    Write-Host "Downloading $filename..."
    try {
        Invoke-WebRequest -Uri $url -OutFile $filepath
        Write-Host "Downloaded $filename"
    }
    catch {
        Write-Host "Failed to download $filename"
    }
}

Write-Host "Download complete!"

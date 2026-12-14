<?php

namespace App\Models;

use Database\Factories\GalleryPhotoFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class GalleryPhoto extends Model
{
    /** @use HasFactory<GalleryPhotoFactory> */
    use HasFactory;

    protected $fillable = ['caption', 'image', 'preview', 'upload', 'position'];

    public function gallery(): BelongsTo
    {
        return $this->belongsTo(PortfolioGallery::class, 'portfolio_gallery_id');
    }
}

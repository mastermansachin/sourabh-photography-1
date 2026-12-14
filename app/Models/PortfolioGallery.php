<?php

namespace App\Models;

use Database\Factories\PortfolioGalleryFactory;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class PortfolioGallery extends Model
{
    /** @use HasFactory<PortfolioGalleryFactory> */
    use HasFactory;

    protected $fillable = ['title', 'published', 'introduction', 'mobile_introduction'];

    protected function casts(): array
    {
        return ['published' => 'boolean'];
    }

    public function photos(): HasMany
    {
        return $this->hasMany(GalleryPhoto::class)->orderBy('position')->orderBy('id');
    }

    public function studies(): HasMany
    {
        return $this->hasMany(CaseStudy::class);
    }

    public function cover(): HasOne
    {
        return $this->hasOne(GalleryPhoto::class)->ofMany(['position' => 'min', 'id' => 'min']);
    }

    public static function ordered(): Builder
    {
        return static::query()->orderByRaw('position IS NULL')->orderBy('position')->orderBy('id');
    }

    public static function live(): Builder
    {
        return static::ordered()->where('published', true)->has('photos');
    }
}

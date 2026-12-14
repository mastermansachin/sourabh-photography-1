<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class CaseStudy extends Model
{
    use HasFactory;

    protected $fillable = [
        'portfolio_gallery_id', 'next_gallery_id', 'title', 'slug', 'client', 'location',
        'deliverables', 'brief', 'approach', 'published', 'featured',
    ];

    protected function casts(): array
    {
        return ['published' => 'boolean', 'featured' => 'boolean'];
    }

    public function gallery(): BelongsTo
    {
        return $this->belongsTo(PortfolioGallery::class, 'portfolio_gallery_id');
    }

    public function photos(): BelongsToMany
    {
        return $this->belongsToMany(GalleryPhoto::class)->withPivot('wide_image')->orderByPivot('position');
    }

    public static function live(): Builder
    {
        return static::query()->where('published', true)->has('photos')
            ->whereHas('gallery', fn (Builder $query) => $query->where('published', true));
    }

    public function nextProject(): ?PortfolioGallery
    {
        return $this->next_gallery_id ? PortfolioGallery::live()->with('cover')->find($this->next_gallery_id) : null;
    }

    public function publicUrl(): string
    {
        return route('case-study.show', $this->slug);
    }
}

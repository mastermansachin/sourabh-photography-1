<?php

namespace App\Http\Resources;

use App\Models\PortfolioGallery;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin PortfolioGallery */
class GalleryResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'title' => $this->title,
            'introduction' => $this->introduction,
            'mobile_introduction' => $this->mobile_introduction,
            'photo_count' => $this->photos_count,
            'cover' => new PhotoResource($this->cover),
            'url' => route('gallery', ['category' => $this->title]),
            'photos_url' => route('api.v1.galleries.photos', $this->id),
        ];
    }
}

<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\GalleryResource;
use App\Http\Resources\PhotoResource;
use App\Models\PortfolioGallery;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class PortfolioController extends Controller
{
    public function galleries(): AnonymousResourceCollection
    {
        return GalleryResource::collection(PortfolioGallery::live()->with('cover')->withCount('photos')->get());
    }

    public function gallery(string $id): GalleryResource
    {
        return new GalleryResource(PortfolioGallery::live()->with('cover')->withCount('photos')->findOrFail($id));
    }

    public function photos(Request $request, string $id): AnonymousResourceCollection
    {
        $gallery = PortfolioGallery::live()->findOrFail($id);
        $options = $request->validate([
            'page' => ['sometimes', 'integer', 'between:1,1000000'],
            'per_page' => ['sometimes', 'integer', 'between:1,60'],
        ]);

        return PhotoResource::collection($gallery->photos()->paginate($options['per_page'] ?? 24))
            ->withQuery($options);
    }
}

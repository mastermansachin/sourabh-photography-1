<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\CaseStudyResource;
use App\Http\Resources\GalleryResource;
use App\Http\Resources\PhotoResource;
use App\Models\CaseStudy;
use App\Models\PortfolioGallery;
use Illuminate\Http\JsonResponse;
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

    public function studies(): AnonymousResourceCollection
    {
        return CaseStudyResource::collection(CaseStudy::live()->with('gallery')
            ->orderByDesc('featured')->orderByDesc('id')->get());
    }

    public function study(string $slug): CaseStudyResource
    {
        return new CaseStudyResource(CaseStudy::live()->whereSlug($slug)->with(['gallery', 'photos'])->firstOrFail());
    }

    public function studio(): JsonResponse
    {
        return response()->json(['data' => [
            'name' => config('portfolio.name'),
            'tagline' => config('portfolio.tagline'),
            'email' => config('portfolio.email'),
            'phone' => config('portfolio.phone'),
            'address' => config('portfolio.location'),
            'directions' => config('portfolio.directions'),
            'clients' => config('portfolio.clients'),
        ]]);
    }

    public function services(): JsonResponse
    {
        return response()->json(['data' => config('portfolio.services')]);
    }
}

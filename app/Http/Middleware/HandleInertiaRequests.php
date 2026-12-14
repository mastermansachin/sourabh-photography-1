<?php

namespace App\Http\Middleware;

use App\Models\CaseStudy;
use App\Models\PortfolioGallery;
use App\Services\SiteContent;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     *
     * @see https://inertiajs.com/server-side-setup#root-template
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determines the current asset version.
     *
     * @see https://inertiajs.com/asset-versioning
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @see https://inertiajs.com/shared-data
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        if ($request->routeIs('admin.*')) {
            Inertia::encryptHistory();

            return [
                ...parent::share($request),
                'adminUrl' => route('admin.index'),
                'status' => $request->session()->get('status'),
            ];
        }

        if ($request->routeIs('gallery.media', 'site.media')) {
            return [];
        }

        $albums = PortfolioGallery::live()->with(['studies' => fn ($query) => $query->where('published', true)
            ->has('photos')->select('id', 'portfolio_gallery_id', 'title', 'slug', 'featured')]);
        if ($request->routeIs('home')) {
            $albums->with('cover')->withCount('photos');
        }

        return [
            ...parent::share($request),
            'collections' => $albums->get()->map(fn (PortfolioGallery $collection): array => [
                'title' => $collection->title,
                ...($request->routeIs('home') ? [
                    'photosUrl' => route('api.v1.galleries.photos', $collection->id, false),
                    'count' => $collection->photos_count,
                    'cover' => $collection->cover->image,
                    'thumbnail' => $collection->cover->preview,
                ] : []),
                'project' => $collection->studies->firstWhere('featured', true)?->publicUrl(),
                'studies' => $collection->studies->map(fn (CaseStudy $study): array => [
                    'title' => $study->title, 'url' => $study->publicUrl(),
                ]),
                'url' => route('gallery', ['category' => $collection->title]),
            ]),
            ...app(SiteContent::class)->get('contact'),
            'contact' => route('contact'),
            'about' => route('about'),
        ];
    }
}

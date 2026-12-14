<?php

namespace App\Http\Controllers;

use App\Models\CaseStudy;
use App\Models\GalleryPhoto;
use App\Models\PortfolioGallery;
use App\Services\HeroSlides;
use App\Services\SiteContent;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class PageController extends Controller
{
    public function home(SiteContent $site, HeroSlides $slides): Response
    {
        $home = $site->get('home');

        return Inertia::render('Home', ['home' => $home + ['slides' => $slides->resolve($home)]]);
    }

    public function notFound(Request $request): \Symfony\Component\HttpFoundation\Response
    {
        abort_if($request->expectsJson() || $request->is('api/*', 'ops/*'), 404);

        return Inertia::render('NotFound')->toResponse($request)->setStatusCode(404);
    }

    public function gallery(Request $request): Response
    {
        $category = $request->query('category');
        $albums = PortfolioGallery::live()->get();
        $selected = $albums->firstWhere('title', '===', $category);
        $active = $selected?->title;
        $items = $albums->when($active !== null, fn ($list) => $list->whereStrict('title', $active))
            ->load('photos')->flatMap(fn (PortfolioGallery $album) => $album->photos->map(
                fn (GalleryPhoto $photo): array => [
                    'image' => $photo->image, 'preview' => $photo->preview, 'title' => $photo->caption,
                ]
            ));

        return Inertia::render('Gallery', [
            'active' => $active,
            'introduction' => $selected?->introduction,
            'mobileIntroduction' => $selected?->mobile_introduction,
            'items' => $items,
            'gallery' => route('gallery'),
        ]);
    }

    public function study(Request $request, string $slug): Response|\Symfony\Component\HttpFoundation\Response
    {
        $study = CaseStudy::live()->whereSlug($slug)->with(['gallery', 'photos'])->first();
        if (! $study || $study->photos->isEmpty()) {
            return $this->notFound($request);
        }

        $next = $study->nextProject();
        $hero = $study->photos->first();

        return Inertia::render('Apex', [
            'study' => $study->only('title', 'client', 'location', 'deliverables', 'brief', 'approach'),
            'category' => $study->gallery->title,
            'hero' => [
                'image' => $hero->pivot->wide_image ?? $hero->image,
                'preview' => $hero->preview,
                'title' => $hero->caption,
            ],
            'photos' => $study->photos->slice(1)->values()->map(fn (GalleryPhoto $photo): array => [
                'image' => $photo->image, 'preview' => $photo->preview, 'title' => $photo->caption,
            ]),
            'nextProject' => $next ? [
                'image' => $next->cover->preview,
                'url' => route('gallery', ['category' => $next->title]),
                'title' => $next->title,
            ] : null,
        ]);
    }
}

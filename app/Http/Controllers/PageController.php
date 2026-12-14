<?php

namespace App\Http\Controllers;

use App\Models\GalleryPhoto;
use App\Models\PortfolioGallery;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class PageController extends Controller
{
    public function home(): Response
    {
        return Inertia::render('Home');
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
        $active = $albums->firstWhere('title', '===', $category)?->title;
        $items = $albums->when($active !== null, fn ($list) => $list->whereStrict('title', $active))
            ->load('photos')->flatMap(fn (PortfolioGallery $album) => $album->photos->map(
                fn (GalleryPhoto $photo): array => [
                    'image' => $photo->image, 'preview' => $photo->preview, 'title' => $photo->caption,
                ]
            ));

        return Inertia::render('Gallery', [
            'active' => $active,
            'items' => $items,
            'gallery' => route('gallery'),
        ]);
    }

    public function apex(): Response
    {
        $next = PortfolioGallery::live()->with('cover')->where('source', 'Interiors')->first();
        $collections = collect(config('portfolio.collections'))->keyBy('title');
        $industrial = $collections['Industrial'];
        $captions = config('portfolio.captions.Industrial');

        return Inertia::render('Apex', [
            'hero' => [
                'image' => '/images/portfolio/apex-hero.webp',
                'preview' => $industrial['previews'][0],
                'title' => $captions[0],
            ],
            'photos' => collect([2, 1, 3, 4, 5])->map(fn (int $index): array => [
                'image' => $industrial['images'][$index],
                'preview' => $industrial['previews'][$index],
                'title' => $captions[$index],
            ]),
            'nextProject' => $next ? [
                'image' => $next->cover->preview,
                'url' => route('gallery', ['category' => $next->title]),
                'title' => $next->title,
            ] : null,
        ]);
    }
}

<?php

namespace App\Http\Controllers;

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
        $active = in_array($category, config('portfolio.categories'), true) ? $category : null;
        $items = collect(config('portfolio.collections'))
            ->when($active, fn ($collections) => $collections->where('title', $active))
            ->flatMap(fn (array $collection) => collect($collection['images'])->map(
                fn (string $image, int $index): array => [
                    'image' => $image,
                    'preview' => $collection['previews'][$index],
                    'title' => config('portfolio.captions.'.$collection['title'].'.'.$index)
                        ?? $collection['title'].' — '.($index + 1),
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
            'nextProject' => [
                'image' => $collections['Interiors']['thumbnail'],
                'url' => route('gallery', ['category' => 'Interiors']),
            ],
        ]);
    }
}

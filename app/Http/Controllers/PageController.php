<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\View\View;
use Inertia\Inertia;
use Inertia\Response;

class PageController extends Controller
{
    private function portfolioProps(bool $includeCovers = false): array
    {
        return [
            'collections' => collect(config('portfolio.collections'))->map(fn (array $collection): array => [
                'title' => $collection['title'],
                ...($includeCovers ? [
                    'count' => count($collection['images']),
                    'cover' => $collection['images'][0],
                    'thumbnail' => $collection['thumbnail'],
                ] : []),
                'url' => route('gallery', ['category' => $collection['title']]),
            ]),
            'email' => config('portfolio.email'),
            'contact' => route('contact'),
            'about' => route('about'),
        ];
    }

    public function home(): Response
    {
        return Inertia::render('Home', $this->portfolioProps(includeCovers: true));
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
            ...$this->portfolioProps(),
            'active' => $active,
            'items' => $items,
            'gallery' => route('gallery'),
        ]);
    }

    public function about(): View
    {
        return view('pages.about', ['services' => config('portfolio.services')]);
    }
}

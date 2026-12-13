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

    public function about(): Response
    {
        return Inertia::render('About', ['services' => config('portfolio.services')]);
    }
}

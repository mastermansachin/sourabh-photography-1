<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\View\View;
use Inertia\Inertia;
use Inertia\Response;

class PageController extends Controller
{
    public function home(): Response
    {
        return Inertia::render('Home', [
            'collections' => collect(config('portfolio.collections'))->map(fn (array $collection): array => [
                'title' => $collection['title'],
                'count' => count($collection['images']),
                'cover' => $collection['images'][0],
                'thumbnail' => $collection['thumbnail'],
                'url' => route('gallery', ['category' => $collection['title']]),
            ]),
            'email' => config('portfolio.email'),
            'contact' => route('contact'),
            'about' => route('about'),
        ]);
    }

    public function gallery(Request $request): View
    {
        $categories = config('portfolio.categories');
        $active = in_array($request->query('category'), $categories, true) ? $request->query('category') : null;

        $items = collect(config('portfolio.collections'))
            ->when($active, fn ($collections) => $collections->where('title', $active))
            ->flatMap(fn (array $collection) => collect($collection['images'])->map(
                fn (string $image, int $index): array => [
                    'image' => $image,
                    'category' => $collection['title'],
                    'title' => $collection['title'].' — '.($index + 1),
                ]
            ));

        return view('pages.gallery', compact('categories', 'active', 'items'));
    }

    public function about(): View
    {
        return view('pages.about', ['services' => config('portfolio.services')]);
    }
}

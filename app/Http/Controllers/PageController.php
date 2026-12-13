<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\View\View;

class PageController extends Controller
{
    public function home(): View
    {
        return view('pages.home', [
            'featured' => array_slice(config('portfolio.gallery'), 0, 6),
            'services' => config('portfolio.services'),
        ]);
    }

    public function gallery(Request $request): View
    {
        $categories = config('portfolio.categories');
        $active = in_array($request->query('category'), $categories, true) ? $request->query('category') : null;

        $items = collect(config('portfolio.gallery'))
            ->when($active, fn ($c) => $c->where('category', $active))
            ->values();

        return view('pages.gallery', compact('categories', 'active', 'items'));
    }

    public function about(): View
    {
        return view('pages.about', ['services' => config('portfolio.services')]);
    }
}

<?php

namespace App\Http\Middleware;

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

        return [
            ...parent::share($request),
            'collections' => collect(config('portfolio.collections'))->map(fn (array $collection): array => [
                'title' => $collection['title'],
                ...($request->routeIs('home') ? [
                    'count' => count($collection['images']),
                    'cover' => $collection['images'][0],
                    'thumbnail' => $collection['thumbnail'],
                ] : []),
                'project' => $collection['title'] === 'Industrial' ? route('case-study.apex') : null,
                'url' => route('gallery', ['category' => $collection['title']]),
            ]),
            'phone' => config('portfolio.phone'),
            'address' => config('portfolio.location'),
            'directions' => config('portfolio.directions'),
            'contact' => route('contact'),
            'about' => route('about'),
        ];
    }
}

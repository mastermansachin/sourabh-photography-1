<?php

namespace App\Http\Controllers;

use App\Services\HeroSlides;
use App\Services\SiteContent;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class SiteContentController extends Controller
{
    public function edit(string $section, SiteContent $site, HeroSlides $slides): Response
    {
        return Inertia::render('Admin/Content', [
            'section' => $section,
            'content' => $site->get($section),
            'slideshow' => $section === 'home' ? $slides->resolve($site->get('home'), true) : null,
            'originals' => SiteContent::IMAGES[$section] ?? [],
        ]);
    }

    public function media(Request $request, HeroSlides $slides, SiteContent $site, string $section, string $slot, string $upload): StreamedResponse
    {
        if ($section === 'home_slides') {
            abort_unless($slides->permits($slot, $upload, (bool) $request->user()?->is_admin), 404);

            return Storage::disk('local')->response("gallery/$upload/full.jpg", null, ['Content-Type' => 'image/jpeg', 'Cache-Control' => 'private, no-cache']);
        }
        abort_unless(isset(SiteContent::IMAGES[$section][$slot]), 404);
        $current = $site->get($section)['images'][$slot];
        abort_unless($current === route('site.media', [$section, $slot, $upload], false), 404);

        return Storage::disk('local')->response("gallery/$upload/full.jpg", null, [
            'Content-Type' => 'image/jpeg', 'Cache-Control' => 'public, max-age=3600',
        ]);
    }

    public function slides(Request $request, HeroSlides $slides): RedirectResponse
    {
        $slides->save($request->all());

        return back()->with('status', 'Hero slides saved.');
    }

    public function update(Request $request, string $section, SiteContent $site): RedirectResponse
    {
        $rules = match ($section) {
            'home' => [
                'heading' => 'required|string|max:120',
                'description' => 'required|string|max:500',
                'mobile_description' => 'nullable|string|max:240',
                'stats' => 'required|array|list|size:4',
                'stats.*' => 'required|array:value,label',
                'stats.*.value' => 'required|string|max:40',
                'stats.*.label' => 'required|string|max:60',
            ],
            'about' => [
                'heading' => 'required|string|max:120',
                'bio' => 'required|string|max:3000',
                'extra' => 'nullable|string|max:2000',
                'clients' => 'sometimes|array|list|max:40',
                'clients.*' => 'required|string|max:80|distinct:ignore_case',
            ],
            'services' => [
                'groups' => 'required|array|list|max:12',
                'groups.*' => 'required|array:title,categories',
                'groups.*.title' => 'required|string|max:60|distinct:ignore_case',
                'groups.*.categories' => 'required|array|list|max:30',
                'groups.*.categories.*' => 'required|string|max:80|distinct:ignore_case',
            ],
            'contact' => [
                'phone' => ['required', 'string', 'max:40', 'regex:/^\+?(?:[ ()-]*[0-9]){7,15}$/'],
                'email' => ['required', 'string', 'email', 'max:190', 'not_regex:/[\r\n]/'],
                'address' => 'required|string|max:400',
                'directions' => 'required|string|url:https|max:2048',
                'hours' => 'required|string|max:200',
                'footer' => 'required|string|max:400',
            ],
        };
        foreach (SiteContent::IMAGES[$section] ?? [] as $slot => $default) {
            $rules['image_alt'] = 'sometimes|required|string|max:180';
            $rules[$slot] = ['sometimes', 'file', 'mimes:jpg,jpeg,png', 'max:2048', 'dimensions:max_width=3200,max_height=3200'];
            $rules['reset_'.$slot] = 'sometimes|boolean';
        }
        $validated = $request->validate($rules);
        if ($section === 'about') {
            // Multipart requests omit empty arrays.
            $validated['clients'] ??= [];
        }
        $site->save($section, $validated);

        return back()->with('status', 'Website content saved.');
    }
}

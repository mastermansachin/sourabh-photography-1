<?php

namespace App\Http\Controllers;

use App\Services\SiteContent;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class SiteContentController extends Controller
{
    public function edit(string $section, SiteContent $site): Response
    {
        return Inertia::render('Admin/Content', [
            'section' => $section,
            'content' => $site->get($section),
        ]);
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
                'clients' => 'present|array|list|max:40',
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
        $site->save($section, $request->validate($rules));

        return back()->with('status', 'Website content saved.');
    }
}

<?php

namespace App\Services;

use Illuminate\Support\Facades\DB;

class SiteContent
{
    /** @return array<string, mixed> */
    public function get(string $section): array
    {
        $saved = DB::table('site_content')->where('section', $section)->value('content');

        return ($saved ? json_decode($saved, true, flags: JSON_THROW_ON_ERROR) : []) + $this->defaults($section);
    }

    /** @param array<string, mixed> $content */
    public function save(string $section, array $content): void
    {
        DB::table('site_content')->upsert([
            'section' => $section, 'content' => json_encode($content, JSON_THROW_ON_ERROR),
        ], ['section'], ['content']);
    }

    /** @return array<string, mixed> */
    private function defaults(string $section): array
    {
        return match ($section) {
            'home' => [
                'heading' => 'Visuals Built for Brands, Leaders & Spaces.',
                'description' => 'Gallery-grade commercial, editorial, and institutional photography crafted with architectural precision, controlled studio lighting, and quiet confidence.',
                'mobile_description' => 'Gallery-grade commercial & editorial photography.',
                'stats' => [
                    ['value' => '10+ Years', 'label' => 'Commercial Experience'],
                    ['value' => '{count} Specialized', 'label' => 'Photography Verticals'],
                    ['value' => 'End-to-End', 'label' => 'Studio & On-Location'],
                    ['value' => '48-Hour', 'label' => 'Fast Editorial Delivery'],
                ],
            ],
            'about' => [
                'heading' => 'Crafting Intentional Commercial Imagery',
                'bio' => 'Over the past decade, Saurabh has built a commercial practice around sculptural light, calm direction, and architectural precision. His work spans executive portraits, industrial facilities, fine art still lifes, and institutional campuses.',
                'extra' => 'Saurabh oversees each commission from the first lighting setup through tethered capture, colour correction, and final retouching.',
                'clients' => config('portfolio.clients'),
            ],
            'services' => ['groups' => config('portfolio.services')],
            'contact' => [
                'phone' => config('portfolio.phone'),
                'email' => config('portfolio.email'),
                'address' => config('portfolio.location'),
                'directions' => config('portfolio.directions'),
                'hours' => 'Mon – Sat, 09:00 – 19:00 IST',
                'footer' => 'Studio & on-location visual production for brands, executives, architecture, and institutions.',
            ],
        };
    }
}

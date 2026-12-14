<?php

namespace App\Services;

use Illuminate\Support\Facades\DB;
use Throwable;

class SiteContent
{
    public const IMAGES = [
        'home' => ['desktop' => '/images/portfolio/hero.webp', 'mobile' => '/images/portfolio/hero-mobile.webp'],
        'about' => ['portrait' => '/images/portfolio/fashion-2.webp'],
    ];

    public function __construct(private GalleryImages $images) {}

    /** @return array<string, mixed> */
    public function get(string $section): array
    {
        $saved = DB::table('site_content')->where('section', $section)->value('content');

        $content = ($saved ? json_decode($saved, true, flags: JSON_THROW_ON_ERROR) : []) + $this->defaults($section);
        foreach (self::IMAGES[$section] ?? [] as $slot => $default) {
            $id = $content['uploads'][$slot] ?? null;
            $content['images'][$slot] = $id ? route('site.media', [$section, $slot, $id], false) : $default;
        }
        unset($content['uploads']);

        return $content;
    }

    /** @param array<string, mixed> $content */
    public function save(string $section, array $content): void
    {
        $new = [];
        try {
            foreach (self::IMAGES[$section] ?? [] as $slot => $default) {
                if (isset($content[$slot])) {
                    $new[$slot] = $this->images->store($content[$slot])['upload'];
                } elseif ($content['reset_'.$slot] ?? false) {
                    $new[$slot] = null;
                }
                unset($content[$slot], $content['reset_'.$slot]);
            }

            $replaced = DB::transaction(function () use ($section, $content, $new): array {
                DB::table('site_content')->insertOrIgnore(['section' => $section, 'content' => '{}']);
                $row = DB::table('site_content')->where('section', $section);
                $previous = json_decode($row->lockForUpdate()->value('content'), true, flags: JSON_THROW_ON_ERROR);
                $old = $previous['uploads'] ?? [];
                $content['uploads'] = array_filter($new + $old);
                $row->update(['content' => json_encode($content, JSON_THROW_ON_ERROR)]);

                return array_intersect_key($old, $new);
            });
        } catch (Throwable $exception) {
            foreach (array_filter($new) as $id) {
                $this->images->remove($id);
            }
            throw $exception;
        }

        foreach ($replaced as $id) {
            $this->images->remove($id);
        }
    }

    /** @return array<string, mixed> */
    private function defaults(string $section): array
    {
        return match ($section) {
            'home' => [
                'image_alt' => 'Executive portrait in a sunlit office',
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
                'image_alt' => 'Monochrome editorial portrait in directional light',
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

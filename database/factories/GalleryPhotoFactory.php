<?php

namespace Database\Factories;

use App\Models\GalleryPhoto;
use App\Models\PortfolioGallery;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<GalleryPhoto>
 */
class GalleryPhotoFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'portfolio_gallery_id' => PortfolioGallery::factory(),
            'caption' => fake()->sentence(),
            'image' => '/images/portfolio/fashion-1.webp',
            'preview' => '/images/portfolio/fashion-small.webp',
            'position' => 0,
        ];
    }
}

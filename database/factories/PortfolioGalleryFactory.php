<?php

namespace Database\Factories;

use App\Models\PortfolioGallery;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<PortfolioGallery>
 */
class PortfolioGalleryFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'title' => fake()->unique()->words(3, true),
        ];
    }
}

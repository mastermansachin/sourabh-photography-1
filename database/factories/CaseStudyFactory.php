<?php

namespace Database\Factories;

use App\Models\CaseStudy;
use App\Models\PortfolioGallery;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<CaseStudy>
 */
class CaseStudyFactory extends Factory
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
            'title' => fake()->company(),
            'slug' => fake()->unique()->slug(),
            'brief' => fake()->paragraph(),
            'approach' => fake()->paragraph(),
        ];
    }
}

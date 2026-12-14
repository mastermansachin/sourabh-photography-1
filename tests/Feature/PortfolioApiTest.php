<?php

namespace Tests\Feature;

use App\Models\GalleryPhoto;
use App\Models\PortfolioGallery;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PortfolioApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_galleries_follow_admin_order_and_expose_only_public_cover_fields(): void
    {
        $gallery = PortfolioGallery::factory()->create(['published' => true, 'position' => 0]);
        GalleryPhoto::factory()->for($gallery, 'gallery')->create(['position' => 8]);
        $cover = GalleryPhoto::factory()->for($gallery, 'gallery')->create(['position' => 1]);

        $expected = [
            'id' => $gallery->id,
            'title' => $gallery->title,
            'photo_count' => 2,
            'cover' => [
                'id' => $cover->id, 'caption' => $cover->caption,
                'image' => url($cover->image), 'preview' => url($cover->preview),
            ],
            'url' => route('gallery', ['category' => $gallery->title]),
            'photos_url' => url("/api/v1/galleries/$gallery->id/photos"),
        ];
        $this->getJson('/api/v1/galleries')->assertOk()->assertJsonPath('data.0', $expected);
        $this->getJson("/api/v1/galleries/$gallery->id")->assertExactJson(['data' => $expected]);
    }

    public function test_unpublished_and_empty_galleries_are_omitted_and_return_404(): void
    {
        $draft = PortfolioGallery::factory()->has(GalleryPhoto::factory(), 'photos')->create();
        $empty = PortfolioGallery::factory()->create(['published' => true]);

        $list = $this->getJson('/api/v1/galleries')->assertOk();
        foreach ([$draft, $empty] as $gallery) {
            $list->assertJsonMissing(['title' => $gallery->title]);
            $this->get("/api/v1/galleries/$gallery->id")->assertNotFound()->assertJsonStructure(['message']);
            $this->getJson("/api/v1/galleries/$gallery->id/photos")->assertNotFound();
        }
    }

    public function test_photo_pages_preserve_order_and_stay_within_the_category(): void
    {
        $gallery = PortfolioGallery::whereTitle('Business Portraits')->firstOrFail();
        $url = "/api/v1/galleries/$gallery->id/photos";
        $first = $this->getJson($url.'?per_page=2')->assertOk()->assertJsonCount(2, 'data')
            ->assertJsonPath('meta.total', 10);
        $this->getJson($first->json('links.next'))->assertOk()->assertJsonCount(2, 'data')
            ->assertJsonPath('data.0.caption', 'Reviewing the brief');
    }

    public function test_invalid_pagination_returns_422_even_without_an_accept_header(): void
    {
        $id = PortfolioGallery::live()->firstOrFail()->id;
        $this->get("/api/v1/galleries/$id/photos?page=0&per_page=61")
            ->assertUnprocessable()->assertJsonValidationErrors(['page', 'per_page']);
    }
}

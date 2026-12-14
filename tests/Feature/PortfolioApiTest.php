<?php

namespace Tests\Feature;

use App\Models\CaseStudy;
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
            'introduction' => null, 'mobile_introduction' => null,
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

    public function test_case_study_details_keep_the_wide_hero_and_editorial_order_and_hide_withdrawn_next_projects(): void
    {
        $this->getJson('/api/v1/case-studies')->assertOk()
            ->assertJsonPath('data.0.slug', 'apex-manufacturing')
            ->assertJsonPath('data.0.featured', true)->assertJsonMissingPath('data.0.brief');
        $url = '/api/v1/case-studies/apex-manufacturing';
        $this->getJson($url)->assertOk()->assertJsonPath('data.category', 'Industrial')
            ->assertJsonPath('data.hero.image', url('/images/portfolio/apex-hero.webp'))
            ->assertJsonCount(5, 'data.photos')
            ->assertJsonPath('data.photos.0.image', url('/images/portfolio/industrial-3.webp'))
            ->assertJsonPath('data.next_project.title', 'Interiors');
        PortfolioGallery::whereTitle('Interiors')->update(['published' => false]);
        $this->getJson($url)->assertOk()->assertJsonPath('data.next_project', null);
    }

    public function test_drafts_empty_studies_and_studies_in_hidden_galleries_are_omitted_and_return_404(): void
    {
        $gallery = PortfolioGallery::whereTitle('Fashion')->firstOrFail();
        $draft = CaseStudy::factory()->for($gallery, 'gallery')->create();
        $draft->photos()->attach($gallery->photos->first(), ['position' => 0]);
        $empty = CaseStudy::factory()->for($gallery, 'gallery')->create(['published' => true]);
        PortfolioGallery::whereTitle('Industrial')->update(['published' => false]);

        $this->getJson('/api/v1/case-studies')->assertExactJson(['data' => []]);
        foreach ([$draft->slug, $empty->slug, 'apex-manufacturing'] as $slug) {
            $this->getJson('/api/v1/case-studies/'.$slug)->assertNotFound();
        }
    }

    public function test_studio_and_service_directory_follow_public_configuration(): void
    {
        config(['portfolio.phone' => '011 12345678']);
        $this->getJson('/api/v1/studio')->assertOk()->assertJsonPath('data.phone', '011 12345678')
            ->assertJsonPath('data.address', config('portfolio.location'))
            ->assertJsonMissingPath('data.collections');
        $this->getJson('/api/v1/services')->assertExactJson(['data' => config('portfolio.services')]);
    }
}

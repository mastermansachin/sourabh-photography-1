<?php

namespace Tests\Feature;

use App\Models\CaseStudy;
use App\Models\PortfolioGallery;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia;
use Tests\TestCase;

class CaseStudyTest extends TestCase
{
    use RefreshDatabase;

    private const ROOT = '/fffzzz/administration/case-studies';

    protected function setUp(): void
    {
        parent::setUp();
        $this->withoutVite();
    }

    public function test_studies_require_publication_and_a_live_category(): void
    {
        $gallery = PortfolioGallery::whereTitle('Fashion')->firstOrFail();
        $study = CaseStudy::factory()->create(['portfolio_gallery_id' => $gallery->id, 'featured' => true]);
        $study->photos()->attach($gallery->photos->first(), ['position' => 0]);
        $this->get($study->publicUrl())->assertNotFound();
        $this->get('/')->assertDontSee($study->slug);
        $study->update(['published' => true]);
        $this->get('/')->assertInertia(fn (AssertableInertia $page) => $page->where('collections.2.project', $study->publicUrl()));
        $this->get($study->publicUrl())->assertOk()->assertInertia(fn (AssertableInertia $page) => $page
            ->where('study.title', $study->title)->has('photos', 0));
        $gallery->update(['published' => false]);
        $this->get($study->publicUrl())->assertNotFound();
        $this->get('/case-study/unknown')->assertNotFound();
    }

    public function test_linked_photographs_are_protected_and_editorial_order_is_independent(): void
    {
        $study = CaseStudy::whereSlug('apex-manufacturing')->firstOrFail();
        $base = route('admin.galleries.edit', $study->portfolio_gallery_id);
        $photo = $study->photos->last();
        $this->actingAs(User::factory()->create(['is_admin' => true]));
        $this->patch($base.'/photos/'.$photo->id, ['action' => 'cover'])->assertSessionHasNoErrors();
        $this->get($study->publicUrl())->assertInertia(fn (AssertableInertia $page) => $page
            ->where('hero.image', '/images/portfolio/apex-hero.webp')
            ->where('photos.0.image', '/images/portfolio/industrial-3.webp'));
        $this->patch($base.'/photos/'.$photo->id, ['action' => 'remove'])->assertSessionHasErrors('photo');
        $this->delete($base)->assertSessionHasErrors('gallery');
        $this->assertModelExists($photo);
    }
}

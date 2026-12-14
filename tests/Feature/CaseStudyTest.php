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

    public function test_study_editor_is_restricted_and_validates_selected_photos(): void
    {
        $this->get(self::ROOT)->assertRedirect(route('admin.index'));
        $this->actingAs(User::factory()->create());
        $this->post(self::ROOT, [])->assertForbidden();
        $study = CaseStudy::firstOrFail();
        $this->delete(self::ROOT.'/'.$study->id)->assertForbidden();
        $this->actingAs(User::factory()->create(['is_admin' => true]));
        $gallery = PortfolioGallery::whereTitle('Fashion')->firstOrFail();
        $payload = [
            'title' => 'Test shoot', 'slug' => 'test-shoot', 'portfolio_gallery_id' => $gallery->id,
            'photos' => [], 'published' => false, 'featured' => false,
        ];
        $this->post(self::ROOT, ['slug' => '../bad'] + $payload)->assertSessionHasErrors('slug');
        $this->post(self::ROOT, ['slug' => $study->slug] + $payload)->assertSessionHasErrors('slug');
        $this->post(self::ROOT, ['published' => true] + $payload)->assertSessionHasErrors(['client', 'photos', 'brief']);
        $this->post(self::ROOT, ['photos' => [$study->photos->first()->id]] + $payload)->assertSessionHasErrors('photos');
        $this->assertDatabaseCount('case_studies', 1);
    }

    public function test_admin_can_create_publish_reorder_unpublish_and_delete_without_removing_photos(): void
    {
        $this->actingAs(User::factory()->create(['is_admin' => true]));
        $existing = CaseStudy::whereSlug('apex-manufacturing')->firstOrFail();
        $photos = $existing->photos->take(3)->pluck('id')->all();
        $payload = [
            'title' => 'Factory tour', 'slug' => 'factory-tour', 'portfolio_gallery_id' => $existing->portfolio_gallery_id,
            'photos' => [], 'published' => false, 'featured' => false,
        ];
        $this->post(self::ROOT, $payload)->assertSessionHasNoErrors();
        $study = CaseStudy::whereSlug('factory-tour')->firstOrFail();
        $url = self::ROOT.'/'.$study->id;
        $this->get($study->publicUrl())->assertNotFound();
        $payload = [
            'published' => true, 'featured' => true, 'client' => 'Test studio', 'location' => 'Delhi',
            'deliverables' => 'Prints', 'brief' => 'A new production line', 'approach' => 'Natural light',
            'photos' => array_reverse($photos),
        ] + $payload;
        $this->patch($url, $payload)->assertSessionHasNoErrors();
        $this->assertFalse($existing->refresh()->featured);
        $this->get($study->publicUrl())->assertInertia(fn (AssertableInertia $page) => $page
            ->where('hero.image', $existing->photos[2]->image)->has('photos', 2));
        $this->patch($url, $payload)->assertSessionHasNoErrors();
        $this->assertTrue($study->fresh()->featured);
        $this->patch($url, ['published' => false] + $payload)->assertSessionHasNoErrors();
        $this->get($study->publicUrl())->assertNotFound();
        $this->delete($url)->assertRedirect(self::ROOT);
        $this->assertModelMissing($study);
        $this->assertCount(6, $existing->fresh()->photos);
    }
}

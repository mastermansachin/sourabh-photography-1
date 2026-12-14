<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Inertia;
use Inertia\Testing\AssertableInertia;
use Tests\TestCase;

class PortfolioTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->withoutVite();
    }

    public function test_missing_pages_preserve_http_status_and_json_requests(): void
    {
        $this->get('/missing/page')->assertNotFound()->assertSee('NotFound');
        $this->get('/missing/page', ['X-Inertia' => 'true', 'X-Inertia-Version' => Inertia::getVersion()])->assertNotFound()
            ->assertJsonPath('component', 'NotFound');
        $this->getJson('/missing/page')->assertNotFound()->assertJsonStructure(['message']);
        $this->get('/api/missing')->assertNotFound()->assertJsonStructure(['message']);
    }

    public function test_public_pages_load(): void
    {
        foreach (['/gallery', '/gallery?category=Unknown', '/about', '/contact'] as $url) {
            $this->get($url)->assertOk()->assertSee(config('portfolio.name'));
        }
    }

    public function test_home_serves_nine_collections_with_optimized_photos(): void
    {
        $this->get('/')->assertOk()
            ->assertDontSee('/sample/')
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('Home')
                ->has('collections', 9)
                ->where('collections.0.title', 'Business Portraits')
                ->where('collections.0.count', 10)
                ->where('contact', route('contact'))
            );

        foreach (config('portfolio.collections') as $collection) {
            $this->assertCount(count($collection['images']), $collection['previews']);
            foreach ([...$collection['previews'], ...$collection['images']] as $image) {
                $this->assertStringStartsWith('/images/portfolio/', $image);
                $this->assertSame(IMAGETYPE_WEBP, getimagesize(public_path($image))[2]);
            }
        }
    }

    public function test_portraits_gallery_contains_only_the_selected_photos(): void
    {
        $this->get('/gallery?category=Business%20Portraits')
            ->assertOk()
            ->assertDontSee('public/sample')
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('Gallery')
                ->where('active', 'Business Portraits')
                ->has('items', 10)
                ->where('items.0.preview', '/images/portfolio/business-portraits-small.webp')
                ->where('items.9.image', '/images/portfolio/business-portraits-10.webp')
            );
    }

    public function test_gallery_filters_by_category(): void
    {
        $this->get('/gallery?category=Industrial')
            ->assertSee('industrial-1.webp')
            ->assertDontSee('fashion-1.webp');
    }

    public function test_unknown_category_returns_the_full_gallery(): void
    {
        $this->get('/gallery?category=Unknown')
            ->assertSee('industrial-1.webp')
            ->assertSee('fashion-1.webp');
    }

    public function test_industrial_case_study_serves_five_photos_and_links_to_interiors(): void
    {
        $this->get('/case-study/apex-manufacturing')
            ->assertOk()
            ->assertDontSee('/sample/')
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('Apex')
                ->where('collections.3.project', route('case-study.apex'))
                ->where('hero.image', '/images/portfolio/apex-hero.webp')
                ->has('photos', 5)
                ->where('nextProject.url', route('gallery', ['category' => 'Interiors']))
            );
    }

    public function test_contact_form_stores_message(): void
    {
        $this->post('/contact', [
            'name' => 'Asha',
            'email' => 'asha@example.com',
            'project_type' => 'Product',
            'message' => 'Need a product shoot.',
        ])->assertRedirect('/contact')->assertSessionHas('status');

        $this->assertDatabaseHas('contact_messages', ['email' => 'asha@example.com']);
    }

    public function test_phone_only_enquiry_saves_requested_shoot_date(): void
    {
        $date = now('Asia/Kolkata')->addWeek()->toDateString();
        $this->post('/contact', [
            'name' => 'Meera',
            'phone' => '+91 98765 43210',
            'email' => null,
            'project_type' => 'Interiors',
            'shoot_date' => $date,
            'message' => 'Photograph our new office.',
        ])->assertRedirect('/contact')->assertSessionHas('status');

        $this->assertDatabaseHas('contact_messages', [
            'phone' => '+91 98765 43210',
            'email' => null,
            'project_type' => 'Interiors',
            'shoot_date' => $date,
        ]);
    }

    public function test_invalid_contact_and_past_date_do_not_create_an_enquiry(): void
    {
        $this->post('/contact', [
            'name' => 'Asha',
            'phone' => 'call me',
            'email' => 'incomplete@',
            'message' => 'Please send a quote.',
            'shoot_date' => now('Asia/Kolkata')->subDay()->toDateString(),
        ])->assertSessionHasErrors(['email', 'phone', 'shoot_date']);

        $this->assertDatabaseCount('contact_messages', 0);
    }

    public function test_contact_form_validates(): void
    {
        $this->post('/contact', [])->assertSessionHasErrors(['name', 'email', 'message']);
    }
}

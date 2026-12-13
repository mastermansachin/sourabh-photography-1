<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PortfolioTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->withoutVite();
    }

    public function test_public_pages_load(): void
    {
        foreach (['/', '/gallery', '/gallery?category=Food', '/about', '/contact'] as $url) {
            $this->get($url)->assertOk()->assertSee(config('portfolio.name'));
        }
    }

    public function test_gallery_filters_by_category(): void
    {
        $this->get('/gallery?category=Food')
            ->assertSee("Chef&#039;s Table", false)
            ->assertDontSee('Studio Watch');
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

    public function test_contact_form_validates(): void
    {
        $this->post('/contact', [])->assertSessionHasErrors(['name', 'email', 'message']);
    }
}

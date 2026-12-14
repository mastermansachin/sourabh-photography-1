<?php

namespace Tests\Feature;

use App\Services\PhpMail;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Exceptions;
use Illuminate\Support\Facades\Mail;
use Inertia\Inertia;
use Inertia\Testing\AssertableInertia;
use RuntimeException;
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
                ->where('collections.0.photosUrl', fn (string $url): bool => preg_match('~^/api/v1/galleries/[0-9]+/photos$~', $url) === 1)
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
                ->where('collections.3.project', route('case-study.show', 'apex-manufacturing'))
                ->where('hero.image', '/images/portfolio/apex-hero.webp')
                ->has('photos', 5)
                ->where('nextProject.url', route('gallery', ['category' => 'Interiors']))
            );
    }

    public function test_contact_form_stores_message_and_sends_via_configured_smtp(): void
    {
        config([
            'mail.default' => 'smtp',
            'mail.mailers.smtp.host' => 'smtp.example.test',
            'mail.mailers.smtp.transport' => 'array',
        ]);
        $this->mock(PhpMail::class)->shouldNotReceive('send');

        $this->post('/contact', [
            'name' => 'Asha',
            'email' => 'asha@example.com',
            'project_type' => 'Product',
            'message' => 'Need a product shoot.',
        ])->assertRedirect('/contact')->assertSessionHas('status');

        $this->assertDatabaseHas('contact_messages', ['email' => 'asha@example.com']);
        $mail = Mail::mailer('smtp')->getSymfonyTransport()->messages()->sole()->getOriginalMessage();
        $this->assertSame(config('portfolio.email'), $mail->getTo()[0]->getAddress());
        $this->assertSame('asha@example.com', $mail->getReplyTo()[0]->getAddress());
        $this->assertStringContainsString('Need a product shoot.', $mail->getTextBody());
    }

    public function test_missing_smtp_uses_php_mail_with_the_studio_as_recipient(): void
    {
        config([
            'mail.default' => 'smtp',
            'mail.mailers.smtp.host' => '',
            'mail.mailers.smtp.url' => null,
            'mail.from.address' => 'studio@example.test',
        ]);
        $this->mock(PhpMail::class)->shouldReceive('send')->once()->with(
            config('portfolio.email'),
            \Mockery::pattern('/^New studio enquiry #[0-9]+$/'),
            \Mockery::on(fn (string $body): bool => str_contains($body, 'Podcast Shoots') && str_contains($body, 'Record our show.')),
            'studio@example.test',
            'asha@example.com',
        );
        $this->post('/contact', [
            'name' => 'Asha',
            'email' => 'asha@example.com',
            'project_type' => 'Podcast Shoots',
            'message' => 'Record our show.',
        ])->assertSessionHas('status');
    }

    public function test_notification_failure_is_reported_without_losing_the_enquiry(): void
    {
        Exceptions::fake();
        config(['mail.default' => 'log', 'mail.mailers.smtp.url' => null]);
        $this->mock(PhpMail::class)->shouldReceive('send')->once()->andThrow(new RuntimeException('Mail unavailable'));
        $this->post('/contact', [
            'name' => 'Meera',
            'phone' => '9876543210',
            'message' => 'Please call.',
        ])->assertSessionHas('status');
        Exceptions::assertReported(RuntimeException::class);
        $this->assertDatabaseHas('contact_messages', ['phone' => '9876543210']);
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

        $mail = Mail::mailer('array')->getSymfonyTransport()->messages()->sole()->getOriginalMessage();
        $this->assertSame([], $mail->getReplyTo());
        $this->assertStringContainsString($date, $mail->getTextBody());
        $this->assertStringContainsString('+91 98765 43210', $mail->getTextBody());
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
        $this->assertCount(0, Mail::mailer('array')->getSymfonyTransport()->messages());
    }

    public function test_contact_form_validates(): void
    {
        $this->post('/contact', [])->assertSessionHasErrors(['name', 'email', 'message']);
    }
}

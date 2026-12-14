<?php

namespace Tests\Feature;

use App\Models\GalleryPhoto;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia;
use Tests\TestCase;

class SiteContentTest extends TestCase
{
    use RefreshDatabase;

    private const ROOT = '/fffzzz/administration/content/';

    protected function setUp(): void
    {
        parent::setUp();
        $this->withoutVite();
    }

    private function signIn(): void
    {
        $this->actingAs(User::factory()->create(['is_admin' => true]));
    }

    public function test_content_is_restricted_to_admins_and_known_sections(): void
    {
        $this->get(self::ROOT.'home')->assertRedirect(route('admin.index'));
        $this->patch(self::ROOT.'contact')->assertRedirect(route('admin.index'));
        $this->actingAs(User::factory()->create());
        $this->get(self::ROOT.'about')->assertForbidden();
        $this->patch(self::ROOT.'services')->assertForbidden();
        $this->signIn();
        $this->getJson(self::ROOT.'internal')->assertNotFound();
        $this->assertDatabaseCount('site_content', 0);
    }

    public function test_homepage_and_about_edits_are_independent_and_survive_a_new_visit(): void
    {
        $this->signIn();
        $home = $this->get(self::ROOT.'home')->assertOk()->inertiaProps('content');
        $home['heading'] = 'Delhi studio';
        $home['stats'][0]['value'] = '18 years';
        $this->patch(self::ROOT.'home', $home)->assertSessionHasNoErrors();
        $about = ['heading' => 'Our team', 'bio' => 'From Delhi.', 'extra' => null, 'clients' => ['Atlas']];
        $this->patch(self::ROOT.'about', $about)->assertSessionHasNoErrors();
        $this->get('/')->assertInertia(fn (AssertableInertia $page) => $page
            ->where('home.heading', 'Delhi studio')->where('home.stats.0.value', '18 years'));
        $this->get('/about')->assertInertia(fn (AssertableInertia $page) => $page
            ->where('biography.bio', 'From Delhi.')->where('clients', ['Atlas']));
        $this->getJson('/api/v1/studio')->assertJsonPath('data.clients', ['Atlas']);
    }

    public function test_service_groups_reach_the_contact_page_and_api_and_reject_duplicate_service_names(): void
    {
        $this->signIn();
        $group = ['title' => 'Film', 'categories' => ['Portrait film']];
        $this->patch(self::ROOT.'services', ['groups' => [$group]])->assertSessionHasNoErrors();
        $this->patch(self::ROOT.'services', ['groups' => []])->assertSessionHasErrors('groups');
        $this->patch(self::ROOT.'services', ['groups' => [$group, ['title' => 'Other', 'categories' => ['portrait film']]]])
            ->assertSessionHasErrors('groups.1.categories.0');
        $this->get('/contact')->assertInertia(fn (AssertableInertia $page) => $page->where('services.0.title', 'Film'));
        $this->getJson('/api/v1/services')->assertExactJson(['data' => [$group]]);
    }

    public function test_hero_replacements_are_compressed_isolated_and_restorable(): void
    {
        $disk = Storage::fake('local');
        $this->signIn();
        $url = self::ROOT.'home';
        $home = $this->get($url)->inertiaProps('content');
        $this->post($url, $home + [
            '_method' => 'patch', 'desktop' => UploadedFile::fake()->image('office.jpg', 2600, 1300),
            'mobile' => UploadedFile::fake()->image('phone.png', 400, 800),
        ])->assertSessionHasNoErrors();
        $images = $this->get('/')->inertiaProps('home.images');
        $this->assertNotSame($images['desktop'], $images['mobile']);
        $response = $this->get($images['desktop'])->assertOk()->assertHeader('Content-Type', 'image/jpeg');
        $this->assertSame(1920, getimagesizefromstring($response->streamedContent())[0]);
        $this->get(str_replace('/desktop/', '/mobile/', $images['desktop']))->assertNotFound();
        $this->patch($url, $home + ['mobile' => UploadedFile::fake()->create('bad.pdf')])->assertSessionHasErrors('mobile');
        $this->assertSame($images, $this->get('/')->inertiaProps('home.images'));
        $this->patch($url, $home + ['reset_desktop' => true])->assertSessionHasNoErrors();
        $this->get($images['desktop'])->assertNotFound();
        $this->get($images['mobile'])->assertOk();
        $this->assertSame('/images/portfolio/hero.webp', $this->get('/')->inertiaProps('home.images.desktop'));
        $this->assertCount(2, $disk->allFiles('gallery'));
    }

    public function test_contact_fields_are_shared_with_the_api_footer_and_enquiry_recipient(): void
    {
        $this->signIn();
        config(['mail.default' => 'array']);
        $contact = [
            'phone' => '+91 98765 43210', 'email' => 'bookings@example.test', 'address' => 'New Delhi',
            'directions' => 'https://maps.google.com/?q=Delhi', 'hours' => 'Weekdays', 'footer' => 'Delhi studio',
        ];
        $this->patch(self::ROOT.'contact', $contact + ['secret' => 'ignore'])->assertSessionHasNoErrors();
        $this->patch(self::ROOT.'contact', ['directions' => 'javascript:alert(1)', 'email' => 'bad', 'phone' => '123'] + $contact)
            ->assertSessionHasErrors(['directions', 'email', 'phone']);
        $this->get('/gallery')->assertInertia(fn (AssertableInertia $page) => $page
            ->where('footer', 'Delhi studio')->where('address', 'New Delhi')->missing('secret'));
        $this->getJson('/api/v1/studio')->assertJson(['data' => $contact]);
        $this->postJson('/api/v1/enquiries', ['name' => 'Asha', 'message' => 'Hello', 'phone' => '9876543210'])->assertCreated();
        $mail = Mail::mailer('array')->getSymfonyTransport()->messages()->sole()->getOriginalMessage();
        $this->assertSame($contact['email'], $mail->getTo()[0]->getAddress());
    }

    public function test_slides_follow_publication_order_and_preserve_the_original_hero(): void
    {
        $url = self::ROOT.'home/slides';
        $this->patch($url)->assertRedirect(route('admin.index'));
        $this->actingAs(User::factory()->create())->patch($url)->assertForbidden();
        $this->signIn();
        $slides = $this->get(self::ROOT.'home')->inertiaProps('slideshow.slides');
        $this->assertSame(['Business Portraits', 'Industrial', 'Fashion', 'Interiors', 'Corporate Events'], array_column($slides, 'label'));
        $payload = ['automatic' => 0, 'slides' => [$slides[2], $slides[0]]];
        $payload['slides'][1]['enabled'] = false;
        $this->patch($url, $payload)->assertSessionHasNoErrors();
        $this->assertSame(['Fashion'], array_column($this->get('/')->inertiaProps('home.slides'), 'label'));
        $payload['slides'][0]['destination'] = 'https://example.com';
        $this->patch($url, $payload)->assertSessionHasErrors('slides.0.destination');
        $photo = GalleryPhoto::findOrFail(explode(':', $slides[2]['source'])[1]);
        $photo->gallery->update(['published' => false]);
        $this->assertSame('fallback', $this->get('/')->inertiaProps('home.slides.0.id'));
        $photo->delete();
        $this->assertSame('fallback', $this->get('/')->inertiaProps('home.slides.0.id'));
        $this->patch($url, ['automatic' => 1])->assertSessionHasNoErrors();
        $this->assertSame('lead', $this->get('/')->inertiaProps('home.slides.0.id'));
    }

    public function test_custom_slide_media_is_replaced_and_cleaned_up_independently(): void
    {
        $disk = Storage::fake('local');
        $this->signIn();
        $url = self::ROOT.'home/slides';
        $slide = $this->get(self::ROOT.'home')->inertiaProps('slideshow.slides.0');
        $slide['source'] = 'upload';
        $slide['desktopFile'] = UploadedFile::fake()->image('new.jpg');
        $slide['mobileFile'] = UploadedFile::fake()->image('mobile.jpg');
        $this->patch($url, ['automatic' => 0, 'slides' => [$slide]])->assertSessionHasNoErrors();
        $original = $this->get('/')->inertiaProps('home.slides.0');
        $this->get($original['desktop'])->assertOk();
        unset($slide['mobileFile']);
        $slide['desktopFile'] = UploadedFile::fake()->image('changed.jpg');
        $this->patch($url, ['automatic' => 0, 'slides' => [$slide]])->assertSessionHasNoErrors();
        $this->get($original['desktop'])->assertNotFound();
        $this->get($original['mobile'])->assertOk();
        $this->assertCount(4, $disk->allFiles('gallery'));
        $this->patch($url, ['automatic' => 1])->assertSessionHasNoErrors();
        $this->assertEmpty($disk->allFiles('gallery'));
    }
}

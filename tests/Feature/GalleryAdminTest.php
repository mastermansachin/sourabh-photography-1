<?php

namespace Tests\Feature;

use App\Models\GalleryPhoto;
use App\Models\PortfolioGallery;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia;
use Tests\TestCase;

class GalleryAdminTest extends TestCase
{
    use RefreshDatabase;

    private const URL = '/fffzzz/administration/galleries';

    protected function setUp(): void
    {
        parent::setUp();
        $this->withoutVite();
        Storage::fake('local');
    }

    public function test_gallery_introductions_follow_a_renamed_collection_and_can_be_cleared(): void
    {
        $gallery = PortfolioGallery::whereTitle('Business Portraits')->firstOrFail();
        $this->actingAs(User::factory()->create(['is_admin' => true]));
        $url = self::URL.'/'.$gallery->id;
        $details = ['title' => 'Portraits', 'published' => true];
        $this->patch($url, $details + ['introduction' => 'Long copy', 'mobile_introduction' => 'Short copy'])->assertSessionHasNoErrors();
        $this->get('/gallery?category=Portraits')->assertInertia(fn (AssertableInertia $page) => $page
            ->where('introduction', 'Long copy')->where('mobileIntroduction', 'Short copy'));
        $this->getJson('/api/v1/galleries/'.$gallery->id)->assertJsonPath('data.introduction', 'Long copy');
        $this->patch($url, $details + ['introduction' => '', 'mobile_introduction' => ''])->assertSessionHasNoErrors();
        $this->get('/gallery?category=Portraits')->assertInertia(fn (AssertableInertia $page) => $page->where('introduction', null));
    }

    public function test_guests_and_non_admins_cannot_edit_collections(): void
    {
        $album = PortfolioGallery::firstOrFail();
        $url = self::URL.'/'.$album->id;
        $this->get($url)->assertRedirect(route('admin.index'));
        $this->post(self::URL, ['title' => 'Private'])->assertRedirect(route('admin.index'));
        $this->actingAs(User::factory()->create());
        $this->delete($url)->assertForbidden();
        $this->patch($url)->assertForbidden();
        $this->post($url.'/photos')->assertForbidden();
        $this->patch($url.'/photos/1')->assertForbidden();
        $this->assertDatabaseCount('portfolio_galleries', 9);
    }

    public function test_draft_upload_publish_and_remove_control_the_public_gallery(): void
    {
        $admin = User::factory()->create(['is_admin' => true]);
        $this->actingAs($admin)->post(self::URL, ['title' => 'Landscapes'])->assertRedirect();
        $album = PortfolioGallery::whereTitle('Landscapes')->firstOrFail();
        $url = self::URL.'/'.$album->id;
        $data = ['title' => 'Landscapes', 'published' => true];
        $this->patch($url, $data)->assertSessionHasErrors('published');
        $this->post($url.'/photos', ['photos' => [UploadedFile::fake()->image('dusk.jpg', 2400, 1600)]])->assertSessionHasNoErrors();
        $photo = $album->photos()->sole();
        $disk = Storage::disk('local');
        $this->assertSame(1920, getimagesizefromstring($disk->get("gallery/$photo->upload/full.jpg"))[0]);
        $this->assertSame(720, getimagesizefromstring($disk->get("gallery/$photo->upload/preview.jpg"))[0]);
        $this->get($photo->preview)->assertOk();
        auth()->logout();
        $this->get($photo->preview)->assertNotFound();
        $this->get('/')->assertDontSee('Landscapes');
        $this->actingAs($admin)->patch($url, $data)->assertSessionHasNoErrors();
        auth()->logout();
        $this->get($photo->image)->assertOk()->assertHeader('Content-Type', 'image/jpeg');
        $this->get('/')->assertInertia(fn (AssertableInertia $page) => $page->where('collections.9.count', 1)->where('collections.9.cover', $photo->image));
        $this->get('/gallery?category=Landscapes')->assertInertia(fn (AssertableInertia $page) => $page->has('items', 1));
        $this->actingAs($admin)->patch($url.'/photos/'.$photo->id, ['action' => 'remove'])->assertSessionHasNoErrors();
        $this->assertFalse($album->refresh()->published);
        $disk->assertMissing("gallery/$photo->upload/full.jpg");
        $this->delete($url)->assertRedirect(route('admin.index'));
        $this->assertModelMissing($album);
    }

    public function test_order_caption_and_cover_follow_the_photo_and_changes_stay_scoped(): void
    {
        $this->actingAs(User::factory()->create(['is_admin' => true]));
        $album = PortfolioGallery::whereTitle('Fashion')->firstOrFail();
        $photo = $album->photos[2];
        $url = self::URL.'/'.$album->id.'/photos/';
        $this->patch($url.GalleryPhoto::factory()->create()->id, ['action' => 'remove'])->assertNotFound();
        $this->patch($url.$photo->id, ['action' => 'caption', 'caption' => 'Editorial portrait']);
        $this->patch($url.$photo->id, ['action' => 'earlier']);
        $this->assertSame(1, $photo->refresh()->position);
        $this->patch($url.$photo->id, ['action' => 'cover']);
        $this->get('/')->assertInertia(fn (AssertableInertia $page) => $page->where('collections.2.cover', $photo->image));
        $this->get('/gallery?category=Fashion')->assertInertia(fn (AssertableInertia $page) => $page->where('items.0.title', 'Editorial portrait'));
    }

    public function test_category_order_is_shared_by_the_homepage_and_admin(): void
    {
        $album = PortfolioGallery::whereTitle('Fashion')->firstOrFail();
        $url = self::URL.'/'.$album->id.'/position';
        $this->patch($url, ['direction' => 'up'])->assertRedirect(route('admin.index'));
        $this->actingAs(User::factory()->create(['is_admin' => true]));
        $this->patch($url, ['direction' => 'left'])->assertSessionHasErrors('direction');
        $this->patch($url, ['direction' => 'up'])->assertSessionHasNoErrors();
        $this->get('/')->assertInertia(fn (AssertableInertia $page) => $page->where('collections.1.title', 'Fashion'));
        $this->get(route('admin.categories'))->assertInertia(fn (AssertableInertia $page) => $page->where('galleries.1.title', 'Fashion'));
        $this->patch($url, ['direction' => 'down']);
        $this->get('/gallery')->assertInertia(fn (AssertableInertia $page) => $page->where('collections.2.title', 'Fashion'));
    }

    public function test_invalid_images_and_duplicate_or_reserved_titles_are_rejected(): void
    {
        $this->actingAs(User::factory()->create(['is_admin' => true]));
        foreach (['Fashion', 'All', 'all', ''] as $title) {
            $this->post(self::URL, compact('title'))->assertSessionHasErrors('title');
        }
        $album = PortfolioGallery::factory()->create();
        $this->post(self::URL.'/'.$album->id.'/photos', [
            'photos' => [UploadedFile::fake()->create('unsafe.svg', 10, 'image/svg+xml')],
        ])->assertSessionHasErrors('photos.0');
        $this->assertSame(0, $album->photos()->count());
    }
}

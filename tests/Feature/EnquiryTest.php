<?php

namespace Tests\Feature;

use App\Models\ContactMessage;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia;
use Tests\TestCase;

class EnquiryTest extends TestCase
{
    use RefreshDatabase;

    private const URL = '/fffzzz/administration/enquiries';

    protected function setUp(): void
    {
        parent::setUp();
        $this->withoutVite();
    }

    public function test_only_admins_can_view_and_change_enquiries(): void
    {
        $item = ContactMessage::factory()->create();
        $url = self::URL.'/'.$item->id;
        $this->get(self::URL)->assertRedirect(route('admin.index'));
        $this->patch($url, ['action' => 'archive'])->assertRedirect(route('admin.index'));
        $this->actingAs(User::factory()->create());
        $this->get(self::URL.'?view='.$item->id)->assertForbidden();
        $this->patch($url, ['action' => 'read'])->assertForbidden();
        $this->assertNull($item->refresh()->read_at);
        $this->assertNull($item->archived_at);
    }

    public function test_inbox_is_paginated_and_only_exposes_the_selected_brief(): void
    {
        $this->actingAs(User::factory()->create(['is_admin' => true]));
        $phone = ContactMessage::factory()->create(['email' => null, 'phone' => '9650939399']);
        ContactMessage::factory()->count(10)->create();
        ContactMessage::factory()->create(['archived_at' => now()]);
        $this->get(self::URL)->assertInertia(fn (AssertableInertia $page) => $page
            ->component('Admin/Enquiries')->has('rows', 10)->missing('rows.0.message')
            ->where('counts.unread', 11)->where('counts.archived', 1)->where('last', 2));
        $this->get(self::URL.'?page=2')->assertInertia(fn (AssertableInertia $page) => $page
            ->where('selected.phone', $phone->phone)->where('selected.message', $phone->message));
        $this->assertNull($phone->refresh()->read_at);
        $this->get(route('admin.index'))->assertInertia(fn (AssertableInertia $page) => $page
            ->where('unread', 11)->where('enquiries', 12)->has('recent', 5));
    }

    public function test_read_reply_archive_and_restore_preserve_status_and_content(): void
    {
        $this->actingAs(User::factory()->create(['is_admin' => true]));
        $item = ContactMessage::factory()->create();
        $url = self::URL.'/'.$item->id;
        $this->patch($url, ['action' => 'read'])->assertSessionHasNoErrors();
        $read = $item->refresh()->read_at;
        $this->assertNotNull($read);
        $this->travel(5)->minutes();
        $this->patch($url, ['action' => 'replied']);
        $this->assertTrue($item->refresh()->read_at->equalTo($read));
        $this->assertNotNull($item->replied_at);
        $this->patch($url, ['action' => 'archive']);
        $this->get(self::URL)->assertInertia(fn (AssertableInertia $page) => $page
            ->where('counts.inbox', 0)->where('counts.replied', 0)->where('selected', null));
        $this->get(self::URL.'?folder=archived')->assertInertia(fn (AssertableInertia $page) => $page
            ->where('selected.message', $item->message));
        $this->patch($url, ['action' => 'restore']);
        $this->get(self::URL.'?folder=replied')->assertInertia(fn (AssertableInertia $page) => $page
            ->where('selected.id', $item->id)->where('counts.unread', 0)->where('counts.archived', 0));
    }

    public function test_reply_also_marks_read_and_invalid_actions_cannot_edit_content(): void
    {
        $this->actingAs(User::factory()->create(['is_admin' => true]));
        $item = ContactMessage::factory()->create();
        $url = self::URL.'/'.$item->id;
        $this->patch($url, ['action' => 'delete'])->assertSessionHasErrors('action');
        $this->patch($url, ['action' => 'replied', 'message' => 'replacement']);
        $this->assertNotNull($item->fresh()->read_at);
        $this->assertSame($item->message, $item->fresh()->message);
        $this->patch(self::URL.'/999999', ['action' => 'read'])->assertNotFound();
    }
}

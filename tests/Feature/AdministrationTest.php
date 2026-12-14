<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia;
use Tests\TestCase;

class AdministrationTest extends TestCase
{
    use RefreshDatabase;

    private const URL = '/fffzzz/administration';

    protected function setUp(): void
    {
        parent::setUp();
        $this->withoutVite();
        config(['auth.admin_setup_token' => null]);
    }

    public function test_login_requires_admin_credentials_and_logout_ends_access(): void
    {
        $admin = User::factory()->create(['is_admin' => true]);
        $user = User::factory()->create();
        $this->get(self::URL)->assertInertia(fn (AssertableInertia $page) => $page->component('Admin/Login')->where('setup', false)->missing('recent'));
        $this->post(self::URL.'/login', ['email' => $user->email, 'password' => 'password'])->assertSessionHasErrors('email');
        $this->assertGuest();
        $this->post(self::URL.'/login', ['email' => $admin->email, 'password' => 'password'])->assertRedirect(self::URL);
        $this->assertAuthenticatedAs($admin);
        $this->get(self::URL)->assertInertia(fn (AssertableInertia $page) => $page->component('Admin/Dashboard')->has('galleries', 9));
        $this->post(self::URL.'/logout')->assertRedirect(self::URL);
        $this->assertGuest();
    }

    public function test_first_account_requires_secret_and_cannot_be_repeated(): void
    {
        $token = bin2hex(random_bytes(32));
        config(['auth.admin_setup_token' => $token]);
        $this->get(self::URL)->assertDontSee($token)->assertInertia(fn (AssertableInertia $page) => $page->where('setup', true));
        $data = ['email' => 'owner@example.test', 'password' => 'correct horse battery', 'password_confirmation' => 'correct horse battery'];
        $this->post(self::URL.'/login', $data + ['setup_token' => 'wrong'])->assertSessionHasErrors('setup_token');
        $this->assertDatabaseCount('users', 0);
        $this->post(self::URL.'/login', $data + ['setup_token' => $token])->assertRedirect(self::URL);
        $this->assertTrue((bool) auth()->user()->is_admin);
        $this->post(self::URL.'/logout');
        $this->post(self::URL.'/login', ['email' => 'another@example.test', 'setup_token' => $token] + $data)->assertSessionHasErrors('email');
        $this->assertDatabaseCount('users', 1);
    }

    public function test_login_attempts_are_limited(): void
    {
        for ($i = 0; $i < 5; $i++) {
            $this->post(self::URL.'/login')->assertSessionHasErrors();
        }
        $this->post(self::URL.'/login')->assertTooManyRequests();
    }
}

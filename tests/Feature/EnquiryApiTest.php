<?php

namespace Tests\Feature;

use App\Services\InquiryNotifier;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Exceptions;
use Illuminate\Support\Facades\Mail;
use RuntimeException;
use Tests\TestCase;

class EnquiryApiTest extends TestCase
{
    use RefreshDatabase;

    private const URL = '/api/v1/enquiries';

    private const PAYLOAD = [
        'name' => 'Asha', 'email' => 'asha@example.test',
        'project_type' => 'Corporate Films', 'message' => 'Please send availability.',
    ];

    public function test_json_submission_saves_an_unread_enquiry_and_notifies_only_the_studio(): void
    {
        config(['mail.default' => 'array']);
        $this->postJson(self::URL, self::PAYLOAD + ['read_at' => '2025-01-01', 'archived_at' => '2025-01-01'])
            ->assertCreated()->assertExactJson(['message' => 'Inquiry received — Saurabh will respond within 24 hours.']);

        $this->assertDatabaseHas('contact_messages', self::PAYLOAD + ['read_at' => null, 'archived_at' => null]);
        $mail = Mail::mailer('array')->getSymfonyTransport()->messages()->sole()->getOriginalMessage();
        $this->assertSame([config('portfolio.email')], array_map(fn ($to) => $to->getAddress(), $mail->getTo()));
        $this->assertSame(self::PAYLOAD['email'], $mail->getReplyTo()[0]->getAddress());
        $this->getJson(self::URL)->assertNotFound()->assertDontSee(self::PAYLOAD['email']);
        $this->getJson(self::URL.'/1')->assertNotFound()->assertDontSee(self::PAYLOAD['message']);
    }

    public function test_phone_only_enquiry_is_retained_even_if_mail_fails(): void
    {
        Exceptions::fake();
        $this->mock(InquiryNotifier::class)->shouldReceive('send')->once()->andThrow(new RuntimeException('Mail offline'));
        $payload = ['name' => 'Asha', 'phone' => '+91 98765 43210', 'message' => 'Please call.'];
        $this->postJson(self::URL, $payload)->assertCreated()->assertDontSee('Mail offline');
        $this->assertDatabaseHas('contact_messages', $payload);
        Exceptions::assertReported(RuntimeException::class);
    }

    public function test_invalid_enquiries_return_422_without_saving_or_sending(): void
    {
        $this->mock(InquiryNotifier::class)->shouldNotReceive('send');
        $this->postJson(self::URL, [])->assertUnprocessable()->assertJsonValidationErrors(['name', 'email', 'phone', 'message']);
        $this->postJson(self::URL, [
            'email' => "test@example.test\nBcc: another@example.test",
            'phone' => '123', 'shoot_date' => '2000-01-01',
            'message' => str_repeat('x', 5001),
        ] + self::PAYLOAD)->assertUnprocessable()->assertJsonValidationErrors(['email', 'phone', 'shoot_date', 'message']);
        $this->assertDatabaseCount('contact_messages', 0);
    }

    public function test_non_json_requests_return_415_and_query_parameters_cannot_supply_contact_details(): void
    {
        $this->mock(InquiryNotifier::class)->shouldNotReceive('send');
        $this->post(self::URL, self::PAYLOAD)->assertStatus(415)->assertJsonStructure(['message']);
        $this->postJson(self::URL.'?'.http_build_query(self::PAYLOAD), [])->assertUnprocessable();
        $this->assertDatabaseCount('contact_messages', 0);
    }

    public function test_sixth_attempt_across_the_website_and_api_returns_429_without_blocking_portfolio_reads(): void
    {
        $this->mock(InquiryNotifier::class)->shouldNotReceive('send');
        $this->postJson('/contact', [])->assertUnprocessable();
        for ($i = 0; $i < 4; $i++) {
            $this->postJson(self::URL, [])->assertUnprocessable();
        }
        $this->postJson(self::URL, self::PAYLOAD)->assertTooManyRequests()->assertHeader('Retry-After');
        $this->assertDatabaseCount('contact_messages', 0);
        $this->getJson('/api/v1/galleries')->assertOk();
    }
}

<?php

namespace Tests\Feature;

use App\Services\Deploy\DeployCaptcha;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Testing\TestResponse;
use Tests\TestCase;

class DeployOpsTest extends TestCase
{
    use RefreshDatabase;

    private const TOKEN = 'test-deploy-token-0123456789abcdef0123456789';

    protected function setUp(): void
    {
        parent::setUp();

        config([
            'cache.stores.file' => ['driver' => 'array'],
            'deploy.token' => self::TOKEN,
            'deploy.allowed_ips' => [],
            'deploy.max_failures' => 5,
            'deploy.require_turnstile' => true,
            'services.turnstile.secret' => null,
        ]);
        Cache::forgetDriver('file');
    }

    public function test_ops_is_hidden_without_a_long_token(): void
    {
        foreach ([null, '', 'too-short'] as $token) {
            config(['deploy.token' => $token]);

            $this->get('/ops/deploy')->assertNotFound();
            $this->postJson('/ops/api/challenge')->assertNotFound();
            $this->postJson('/ops/api/run')->assertNotFound();
        }
    }

    public function test_ops_is_limited_to_allowed_ips(): void
    {
        config(['deploy.allowed_ips' => ['203.0.113.9']]);
        $this->get('/ops/deploy')->assertNotFound();

        config(['deploy.allowed_ips' => ['127.0.0.1']]);
        $this->get('/ops/deploy')->assertOk()
            ->assertSee('Deploy operations')
            ->assertHeader('X-Robots-Tag', 'noindex, nofollow');
    }

    public function test_challenge_returns_both_image_captchas(): void
    {
        $response = $this->postJson('/ops/api/challenge')->assertOk();

        $this->assertSame(['math', 'code'], $response->json('captchas.*.kind'));
        $this->assertStringStartsWith('data:image/', $response->json('captchas.0.image'));
    }

    public function test_failures_lock_out_even_valid_credentials(): void
    {
        $this->runAction('status', token: 'wrong')->assertStatus(422)->assertJsonPath('attempts_left', 4);
        $this->runAction('status', captchas: ['math' => $this->solved('math')])->assertStatus(422);
        $this->runAction('status', captchas: [
            'math' => [...$this->solved('math'), 'answer' => 'nope'],
            'code' => $this->solved('code'),
        ])->assertStatus(422);
        $this->runAction('status', token: 'wrong')->assertStatus(422);
        $this->runAction('status', token: 'wrong')->assertStatus(422);

        $this->runAction('status')->assertStatus(429);
    }

    public function test_captchas_are_single_use(): void
    {
        $captchas = ['math' => $this->solved('math'), 'code' => $this->solved('code')];

        $this->runAction('status', captchas: $captchas)->assertOk();
        $this->runAction('status', captchas: $captchas)->assertStatus(422);
    }

    public function test_turnstile_is_checked_when_configured(): void
    {
        config(['services.turnstile.secret' => 'secret']);
        Http::fake(['challenges.cloudflare.com/*' => Http::sequence()->push(['success' => false])->push(['success' => true])]);

        $this->runAction('status')->assertStatus(422);
        $this->runAction('status')->assertOk();
    }

    public function test_production_refuses_to_run_without_turnstile(): void
    {
        $this->app['env'] = 'production';

        $this->runAction('status')->assertStatus(503);
    }

    public function test_production_can_run_without_turnstile_when_it_is_not_required(): void
    {
        $this->app['env'] = 'production';
        config(['deploy.require_turnstile' => false]);

        $this->runAction('status', token: 'wrong')->assertStatus(422);
        $this->runAction('status')->assertOk();
    }

    public function test_configured_turnstile_is_checked_even_when_not_required(): void
    {
        $this->app['env'] = 'production';
        config(['deploy.require_turnstile' => false, 'services.turnstile.secret' => 'secret']);
        Http::fake(['challenges.cloudflare.com/*' => Http::response(['success' => false])]);

        $this->runAction('status')->assertStatus(422);
    }

    public function test_unknown_action_is_rejected(): void
    {
        $this->runAction('migrate:fresh')->assertStatus(422)->assertJsonPath('message', 'Unknown action.');
    }

    public function test_migrate_reports_and_runs_only_pending_migrations(): void
    {
        $this->runAction('status')->assertOk()->assertJsonPath('migrations.pending', []);

        $migration = $this->addMigration('');
        $this->runAction('status')->assertOk()->assertJsonPath('migrations.pending', [$migration]);

        Log::spy();
        $this->runAction('migrate')->assertOk()
            ->assertJsonPath('log.0.step', 'migrate')
            ->assertJsonPath('migrations.pending', []);
        $this->assertDatabaseHas('migrations', ['migration' => $migration]);
        Log::shouldHaveReceived('warning')->with('ops.deploy run', ['ip' => '127.0.0.1', 'action' => 'migrate']);
    }

    public function test_failed_migration_is_reported_and_stays_pending(): void
    {
        $migration = $this->addMigration('throw new RuntimeException("boom");');

        $this->runAction('migrate')->assertStatus(500)
            ->assertJsonPath('ok', false)
            ->assertJsonPath('log.0.output', 'boom')
            ->assertJsonPath('migrations.pending', [$migration]);
    }

    /**
     * Register a temporary migration without schema changes, which MySQL could not roll back.
     */
    private function addMigration(string $body): string
    {
        $directory = sys_get_temp_dir().'/'.uniqid('deploy-ops-');
        $name = '2099_01_01_000000_temporary';
        File::makeDirectory($directory);
        File::put("{$directory}/{$name}.php", '<?php return new class extends Illuminate\Database\Migrations\Migration { public function up(): void { '.$body.' } };');
        $this->beforeApplicationDestroyed(fn () => File::deleteDirectory($directory));
        app('migrator')->path($directory);

        return $name;
    }

    /**
     * @param  array<string, array{id: string, answer: string}>|null  $captchas
     */
    private function runAction(string $action, string $token = self::TOKEN, ?array $captchas = null): TestResponse
    {
        return $this->withHeader('X-Deploy-Token', $token)->postJson('/ops/api/run', [
            'action' => $action,
            'captchas' => $captchas ?? ['math' => $this->solved('math'), 'code' => $this->solved('code')],
            'turnstile' => 'browser-token',
        ]);
    }

    /**
     * @return array{id: string, answer: string}
     */
    private function solved(string $kind): array
    {
        return ['id' => app(DeployCaptcha::class)->seal($kind, 'ABC 12'), 'answer' => 'abc12'];
    }
}

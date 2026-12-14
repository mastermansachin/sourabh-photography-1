<?php

namespace App\Http\Controllers\Ops;

use App\Http\Controllers\Controller;
use App\Services\Deploy\DeployCaptcha;
use Illuminate\Cache\RateLimiter;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
use RuntimeException;
use Symfony\Component\HttpFoundation\BinaryFileResponse;
use Throwable;

class DeployController extends Controller
{
    private const ACTIONS = ['status', 'migrate', 'optimize', 'all'];

    public function page(): Response
    {
        return response()->view('ops.deploy', ['siteKey' => config('services.turnstile.site_key')]);
    }

    public function script(): BinaryFileResponse
    {
        return response()->file(resource_path('views/ops/deploy.js'), ['Content-Type' => 'application/javascript; charset=utf-8']);
    }

    public function challenge(Request $request, DeployCaptcha $captcha): JsonResponse
    {
        $limiter = new RateLimiter(Cache::store('file'));
        $key = 'ops-challenge:'.$request->ip();
        if ($limiter->tooManyAttempts($key, 20)) {
            return response()->json(['message' => 'Too many captcha requests. Wait a minute.'], 429);
        }
        $limiter->hit($key);

        return response()->json(['captchas' => array_map($captcha->issue(...), DeployCaptcha::KINDS)]);
    }

    public function run(Request $request): JsonResponse
    {
        $action = $request->input('action');
        if (! in_array($action, self::ACTIONS, true)) {
            return response()->json(['message' => 'Unknown action.'], 422);
        }

        if ($action === 'status') {
            return $this->result($action, []);
        }

        $lock = Cache::store('file')->lock('ops-deploy-run', 900);
        if (! $lock->get()) {
            return response()->json(['message' => 'Another deploy run is in progress.'], 409);
        }

        if (function_exists('set_time_limit')) {
            set_time_limit(600);
        }
        Log::warning('ops.deploy run', ['ip' => $request->ip(), 'action' => $action]);

        $log = [];
        $succeeded = true;
        try {
            if ($action !== 'optimize') {
                $log[] = $this->artisan('migrate', ['--force' => true]);
            }
            if ($action !== 'migrate') {
                $log[] = $this->artisan('optimize:clear');
                $log[] = $this->artisan('optimize');
            }
        } catch (Throwable $exception) {
            $succeeded = false;
            $log[] = ['step' => 'error', 'output' => $exception->getMessage()];
            Log::error('ops.deploy failed', ['action' => $action, 'exception' => $exception]);
        } finally {
            $this->resetOpcache();
            $lock->release();
        }

        return $this->result($action, $log, $succeeded);
    }

    /**
     * Without this, PHP can keep serving the previous route and config caches after a deploy.
     * Hosts may restrict the function, which only raises a warning.
     */
    private function resetOpcache(): void
    {
        if (function_exists('opcache_reset')) {
            @opcache_reset();
        }
    }

    /**
     * @param  array<string, mixed>  $parameters
     * @return array{step: string, output: string}
     */
    private function artisan(string $command, array $parameters = []): array
    {
        $exitCode = Artisan::call($command, $parameters);
        $output = trim(Artisan::output());
        if ($exitCode !== 0) {
            throw new RuntimeException("{$command} exited with code {$exitCode}: {$output}");
        }

        return ['step' => $command, 'output' => $output];
    }

    /**
     * @param  list<array{step: string, output: string}>  $log
     */
    private function result(string $action, array $log, bool $succeeded = true): JsonResponse
    {
        $body = ['action' => $action, 'ok' => $succeeded, 'log' => $log];

        try {
            $body['migrations'] = $this->migrationStatus();
        } catch (Throwable $exception) {
            $body['ok'] = false;
            $body['message'] = 'Could not read the database: '.$exception->getMessage();
        }

        return response()->json($body, $body['ok'] ? 200 : 500);
    }

    /**
     * @return array{ran: int, pending: list<string>}
     */
    private function migrationStatus(): array
    {
        $migrator = app('migrator');
        $files = array_keys($migrator->getMigrationFiles([...$migrator->paths(), database_path('migrations')]));
        $ran = $migrator->repositoryExists() ? $migrator->getRepository()->getRan() : [];

        return [
            'ran' => count(array_intersect($files, $ran)),
            'pending' => array_values(array_diff($files, $ran)),
        ];
    }
}

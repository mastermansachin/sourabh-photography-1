<?php

namespace App\Http\Middleware;

use App\Services\Deploy\DeployCaptcha;
use App\Services\Turnstile;
use Closure;
use Illuminate\Cache\RateLimiter;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
use Symfony\Component\HttpFoundation\Response;

/**
 * Checks the per-IP lockout, both captchas, the deploy token and, when configured, Turnstile.
 * Uses the file cache store so it works before the database is migrated.
 */
class VerifyDeployRequest
{
    public function __construct(private DeployCaptcha $captcha, private Turnstile $turnstile) {}

    public function handle(Request $request, Closure $next): Response
    {
        $limiter = new RateLimiter(Cache::store('file'));
        $key = 'ops-deploy-fail:'.$request->ip();
        $maxFailures = max(1, (int) config('deploy.max_failures'));

        if ($limiter->tooManyAttempts($key, $maxFailures)) {
            return response()->json([
                'message' => 'Too many failed attempts. Try again later.',
                'retry_after' => $limiter->availableIn($key),
            ], 429);
        }

        if (app()->isProduction() && config('deploy.require_turnstile') && ! $this->turnstile->enabled()) {
            return response()->json([
                'message' => 'Set TURNSTILE_SITE_KEY and TURNSTILE_SECRET_KEY: production deploys require Turnstile.',
            ], 503);
        }

        $reason = match (true) {
            ! $this->captchaPasses($request, 'math'), ! $this->captchaPasses($request, 'code') => 'captcha',
            ! hash_equals((string) config('deploy.token'), (string) $request->header('X-Deploy-Token')) => 'token',
            ! $this->turnstile->passes($request->string('turnstile')->toString(), $request->ip()) => 'turnstile',
            default => null,
        };

        if ($reason) {
            $limiter->hit($key, (int) config('deploy.lockout_seconds'));
            Log::warning('ops.deploy rejected', ['ip' => $request->ip(), 'reason' => $reason]);

            return response()->json([
                'message' => $reason === 'captcha'
                    ? 'Captcha answer wrong or expired. Try again with the new captchas.'
                    : 'Verification failed.',
                'attempts_left' => $limiter->remaining($key, $maxFailures),
            ], 422);
        }

        $limiter->clear($key);

        return $next($request);
    }

    private function captchaPasses(Request $request, string $kind): bool
    {
        $id = $request->input("captchas.{$kind}.id");
        $answer = $request->input("captchas.{$kind}.answer");

        return is_string($id) && is_string($answer) && $this->captcha->verify($id, $answer, $kind);
    }
}

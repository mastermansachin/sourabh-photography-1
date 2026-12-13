<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class OpsGate
{
    /**
     * Hide /ops unless DEPLOY_TOKEN is set (32+ characters) and the caller's IP is allowed.
     */
    public function handle(Request $request, Closure $next): Response
    {
        abort_if(strlen((string) config('deploy.token')) < 32, 404);

        $allowedIps = config('deploy.allowed_ips', []);
        abort_if($allowedIps && ! in_array($request->ip(), $allowedIps, true), 404);

        $response = $next($request);
        $response->headers->set('Cache-Control', 'no-store');
        $response->headers->set('X-Robots-Tag', 'noindex, nofollow');

        return $response;
    }
}

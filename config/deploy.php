<?php

return [

    /*
    | Browser-run migrations for hosting without SSH (/ops/deploy, see AGENTS.md).
    | An empty token, or one shorter than 32 characters, turns the whole /ops area into a 404.
    */

    'token' => env('DEPLOY_TOKEN'),

    /*
    | Optional comma-separated IP allowlist. Empty allows any IP.
    */

    'allowed_ips' => array_values(array_filter(array_map('trim', explode(',', (string) env('DEPLOY_ALLOWED_IPS', ''))))),

    /*
    | Production refuses to run /ops without Turnstile keys unless this is false.
    | When the keys are set, Turnstile is always checked, whatever this says.
    */

    'require_turnstile' => filter_var(env('DEPLOY_REQUIRE_TURNSTILE', true), FILTER_VALIDATE_BOOL),

    /*
    | Failed attempts per IP before a lockout, and the lockout length in seconds.
    */

    'max_failures' => (int) env('DEPLOY_MAX_FAILURES', 5),
    'lockout_seconds' => (int) env('DEPLOY_LOCKOUT_SECONDS', 900),

];

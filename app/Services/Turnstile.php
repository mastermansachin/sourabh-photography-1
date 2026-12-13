<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use Throwable;

class Turnstile
{
    public function enabled(): bool
    {
        return filled(config('services.turnstile.secret'));
    }

    public function passes(string $token, ?string $ip): bool
    {
        if (! $this->enabled()) {
            return true;
        }

        if ($token === '') {
            return false;
        }

        try {
            return (bool) Http::asForm()->timeout(8)->post('https://challenges.cloudflare.com/turnstile/v0/siteverify', [
                'secret' => config('services.turnstile.secret'),
                'response' => $token,
                'remoteip' => $ip,
            ])->json('success', false);
        } catch (Throwable) {
            return false;
        }
    }
}

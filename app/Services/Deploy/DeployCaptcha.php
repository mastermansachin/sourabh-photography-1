<?php

namespace App\Services\Deploy;

use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Str;
use Throwable;

/**
 * Image captchas that need no session or database. The challenge id is an encrypted blob
 * holding a keyed hash of the answer and an expiry; the file cache makes each id single-use.
 */
class DeployCaptcha
{
    public const KINDS = ['math', 'code'];

    private const TTL = 300;

    private const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

    /**
     * @return array{id: string, kind: string, image: string, prompt: string}
     */
    public function issue(string $kind): array
    {
        [$text, $answer] = $kind === 'math' ? $this->math() : $this->code();

        return [
            'id' => $this->seal($kind, $answer),
            'kind' => $kind,
            'image' => $this->render($text),
            'prompt' => $kind === 'math' ? 'Captcha 1: type the result of the sum' : 'Captcha 2: type the characters you see',
        ];
    }

    public function seal(string $kind, string $answer): string
    {
        $nonce = Str::random(40);

        return Crypt::encryptString(json_encode([
            'kind' => $kind,
            'nonce' => $nonce,
            'expires' => time() + self::TTL,
            'hash' => $this->hash($answer, $nonce),
        ]));
    }

    /**
     * Right or wrong, an id can be checked only once.
     */
    public function verify(string $id, string $answer, string $kind): bool
    {
        try {
            $payload = json_decode(Crypt::decryptString($id), true, 4, JSON_THROW_ON_ERROR);
        } catch (Throwable) {
            return false;
        }

        if (($payload['kind'] ?? null) !== $kind || $payload['expires'] < time()) {
            return false;
        }

        if (! Cache::store('file')->add('ops-captcha:'.$payload['nonce'], 1, self::TTL + 60)) {
            return false;
        }

        return hash_equals($payload['hash'], $this->hash($answer, $payload['nonce']));
    }

    private function hash(string $answer, string $nonce): string
    {
        return hash_hmac('sha256', strtoupper(preg_replace('/\s+/', '', $answer)), $nonce);
    }

    /**
     * @return array{0: string, 1: string}
     */
    private function math(): array
    {
        $left = random_int(20, 49);
        $right = random_int(2, 19);

        return random_int(0, 1)
            ? ["{$left} + {$right} =", (string) ($left + $right)]
            : ["{$left} - {$right} =", (string) ($left - $right)];
    }

    /**
     * @return array{0: string, 1: string}
     */
    private function code(): array
    {
        $code = '';
        for ($i = 0; $i < 5; $i++) {
            $code .= self::ALPHABET[random_int(0, strlen(self::ALPHABET) - 1)];
        }

        return [$code, $code];
    }

    /**
     * PNG data URI, or SVG on hosts without GD.
     */
    private function render(string $text): string
    {
        if (! function_exists('imagecreatetruecolor')) {
            return $this->renderSvg($text);
        }

        [$width, $height] = [240, 80];
        $image = imagecreatetruecolor($width, $height);
        $shade = fn (int $min, int $max): int => imagecolorallocate($image, random_int($min, $max), random_int($min, $max), random_int($min, $max));

        imagefill($image, 0, 0, $shade(232, 250));
        for ($i = 0; $i < 6; $i++) {
            imageline($image, random_int(0, $width), random_int(0, $height), random_int(0, $width), random_int(0, $height), $shade(150, 210));
        }

        $characters = str_split($text);
        $slot = intdiv($width - 20, count($characters));
        foreach ($characters as $index => $character) {
            $this->drawCharacter($image, $character, 4 + $index * $slot, $shade(10, 90));
        }

        for ($i = 0; $i < 2; $i++) {
            imageline($image, 0, random_int(10, $height - 10), $width, random_int(10, $height - 10), $shade(60, 140));
        }
        for ($i = 0; $i < 500; $i++) {
            imagesetpixel($image, random_int(0, $width - 1), random_int(0, $height - 1), $shade(80, 200));
        }

        ob_start();
        imagepng($image);

        return 'data:image/png;base64,'.base64_encode(ob_get_clean());
    }

    private function drawCharacter(\GdImage $image, string $character, int $left, int $ink): void
    {
        $font = 5;
        $glyph = imagecreatetruecolor(imagefontwidth($font) + 4, imagefontheight($font) + 4);
        $white = imagecolorallocate($glyph, 255, 255, 255);
        imagefill($glyph, 0, 0, $white);
        imagestring($glyph, $font, 2, 2, $character, imagecolorallocate($glyph, 0, 0, 0));
        $glyph = imagerotate($glyph, random_int(-22, 22), $white);

        $width = (int) round(imagesx($glyph) * 2.6);
        $height = (int) round(imagesy($glyph) * 2.6);
        $scaled = imagecreatetruecolor($width, $height);
        imagecopyresized($scaled, $glyph, 0, 0, 0, 0, $width, $height, imagesx($glyph), imagesy($glyph));

        $top = intdiv(imagesy($image) - $height, 2);
        for ($x = 0; $x < $width; $x++) {
            for ($y = 0; $y < $height; $y++) {
                if ((imagecolorat($scaled, $x, $y) & 0xFF) < 128) {
                    imagesetpixel($image, $left + $x, $top + $y + random_int(-1, 1), $ink);
                }
            }
        }
    }

    private function renderSvg(string $text): string
    {
        $svg = '<svg xmlns="http://www.w3.org/2000/svg" width="240" height="80"><rect width="240" height="80" fill="#eef0f2"/>';
        foreach (str_split($text) as $index => $character) {
            $x = 16 + $index * 30;
            $y = 52 + random_int(-6, 6);
            $svg .= sprintf(
                '<text x="%d" y="%d" font-family="monospace" font-size="34" fill="#234" transform="rotate(%d %d %d)">%s</text>',
                $x, $y, random_int(-20, 20), $x, $y, e($character)
            );
        }

        return 'data:image/svg+xml;base64,'.base64_encode($svg.'</svg>');
    }
}

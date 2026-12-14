<?php

namespace App\Services;

use RuntimeException;

class PhpMail
{
    public function send(string $to, string $subject, string $body, string $from, ?string $replyTo): void
    {
        $headers = [
            'From' => $from,
            'MIME-Version' => '1.0',
            'Content-Type' => 'text/plain; charset=UTF-8',
            'Content-Transfer-Encoding' => 'base64',
        ];

        if ($replyTo !== null) {
            $headers['Reply-To'] = $replyTo;
        }

        if (! mail($to, $subject, chunk_split(base64_encode($body)), $headers)) {
            throw new RuntimeException('PHP mail did not accept the enquiry notification.');
        }
    }
}

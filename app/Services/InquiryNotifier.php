<?php

namespace App\Services;

use App\Models\ContactMessage;
use Illuminate\Mail\Message;
use Illuminate\Support\Facades\Mail;

class InquiryNotifier
{
    public function __construct(private PhpMail $phpMail, private SiteContent $site) {}

    public function send(ContactMessage $inquiry): void
    {
        $to = $this->site->get('contact')['email'];
        $from = config('mail.from.address');
        if (blank($from) || $from === 'hello@example.com') {
            $from = $to;
        }
        $subject = 'New studio enquiry #'.$inquiry->getKey();
        $body = implode("\n", [
            'Name: '.$inquiry->name,
            'Email: '.($inquiry->email ?: 'Not provided'),
            'Phone: '.($inquiry->phone ?: 'Not provided'),
            'Service: '.($inquiry->project_type ?: 'Not specified'),
            'Shoot date: '.($inquiry->shoot_date ?: 'Not specified'),
            '',
            $inquiry->message,
        ]);

        $mailer = config('mail.default');
        if (in_array($mailer, ['smtp', 'log'], true)) {
            $smtpConfigured = filled(config('mail.mailers.smtp.url'))
                || ($mailer === 'smtp' && filled(config('mail.mailers.smtp.host')));
            $mailer = $smtpConfigured ? 'smtp' : 'php';
        }

        if ($mailer === 'php') {
            $this->phpMail->send($to, $subject, $body, $from, $inquiry->email);

            return;
        }

        Mail::mailer($mailer)->raw($body, function (Message $message) use ($to, $subject, $from, $inquiry): void {
            $message->from($from, config('portfolio.name'))->to($to)->subject($subject);
            if ($inquiry->email) {
                $message->replyTo($inquiry->email);
            }
        });
    }
}

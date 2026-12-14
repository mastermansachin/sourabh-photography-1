<?php

namespace App\Http\Controllers;

use App\Models\ContactMessage;
use App\Services\InquiryNotifier;
use App\Services\SiteContent;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

class ContactController extends Controller
{
    public function show(Request $request, SiteContent $site): Response
    {
        $about = $site->get('about');

        return Inertia::render('About', [
            'biography' => $about,
            'startAtInquiry' => $request->routeIs('contact'),
            'services' => $site->get('services')['groups'],
            'clients' => $about['clients'],
            'today' => now('Asia/Kolkata')->toDateString(),
            'status' => $request->session()->get('status'),
        ]);
    }

    public function store(Request $request, InquiryNotifier $notifier): RedirectResponse|JsonResponse
    {
        $api = $request->routeIs('api.v1.enquiries.store');
        abort_if($api && ! $request->isJson(), 415, 'Send a JSON request body.');

        $data = validator($api ? $request->json()->all() : $request->all(), [
            'name' => ['required', 'string', 'max:120'],
            'email' => ['nullable', 'required_without:phone', 'email', 'not_regex:/[\r\n]/', 'max:190'],
            'phone' => ['nullable', 'required_without:email', 'string', 'max:40', 'regex:/^\+?(?:[ ()-]*[0-9]){7,15}$/'],
            'project_type' => ['nullable', 'string', 'max:80'],
            'shoot_date' => ['nullable', 'date_format:Y-m-d', 'after_or_equal:'.now('Asia/Kolkata')->toDateString()],
            'message' => ['required', 'string', 'max:5000'],
        ], [
            'email.required_without' => 'Enter an email address or phone number.',
            'phone.required_without' => 'Enter an email address or phone number.',
            'phone.regex' => 'Enter a phone number with 7 to 15 digits.',
            'shoot_date.after_or_equal' => 'Choose today or a future shoot date.',
        ])->validate();

        $inquiry = ContactMessage::create($data);

        try {
            $notifier->send($inquiry);
        } catch (Throwable $exception) {
            report($exception);
        }

        $message = 'Inquiry received — Saurabh will respond within 24 hours.';

        return $api
            ? response()->json(['message' => $message], 201)
            : redirect()->route('contact')->with('status', $message);
    }
}

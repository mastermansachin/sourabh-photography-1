<?php

namespace App\Http\Controllers;

use App\Models\ContactMessage;
use App\Services\InquiryNotifier;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

class ContactController extends Controller
{
    public function show(Request $request): Response
    {
        return Inertia::render('About', [
            'startAtInquiry' => $request->routeIs('contact'),
            'services' => config('portfolio.services'),
            'clients' => config('portfolio.clients'),
            'today' => now('Asia/Kolkata')->toDateString(),
            'phone' => config('portfolio.phone'),
            'address' => config('portfolio.location'),
            'directions' => config('portfolio.directions'),
            'status' => $request->session()->get('status'),
        ]);
    }

    public function store(Request $request, InquiryNotifier $notifier): RedirectResponse
    {
        $data = $request->validate([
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
        ]);

        $inquiry = ContactMessage::create($data);

        try {
            $notifier->send($inquiry);
        } catch (Throwable $exception) {
            report($exception);
        }

        return redirect()->route('contact')->with('status', 'Inquiry received — Saurabh will respond within 24 hours.');
    }
}

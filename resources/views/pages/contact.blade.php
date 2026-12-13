@extends('layouts.app', ['title' => 'Contact'])

@section('content')
    <section class="mx-auto grid max-w-6xl gap-12 px-6 py-16 md:grid-cols-5">
        <div class="md:col-span-2">
            <h1 class="mb-4 text-3xl font-semibold">Let's work together</h1>
            <p class="mb-8 text-stone-600">Tell me about your project and I'll reply with availability and a quote.</p>
            <dl class="space-y-3 text-sm">
                <div><dt class="text-stone-500">Email</dt><dd><a href="mailto:{{ config('portfolio.email') }}" class="underline">{{ config('portfolio.email') }}</a></dd></div>
                @if (config('portfolio.phone'))
                    <div><dt class="text-stone-500">Phone</dt><dd>{{ config('portfolio.phone') }}</dd></div>
                @endif
                <div><dt class="text-stone-500">Based in</dt><dd>{{ config('portfolio.location') }}</dd></div>
            </dl>
        </div>

        <div class="md:col-span-3">
            @if (session('status'))
                <div class="mb-6 border border-green-300 bg-green-50 p-4 text-green-800" role="status">{{ session('status') }}</div>
            @endif

            <form method="POST" action="{{ route('contact.store') }}" class="space-y-5">
                @csrf
                @foreach ([
                    ['name', 'Name', 'text', true],
                    ['email', 'Email', 'email', true],
                    ['phone', 'Phone (optional)', 'tel', false],
                ] as [$field, $label, $type, $required])
                    <div>
                        <label for="{{ $field }}" class="mb-1 block text-sm font-medium">{{ $label }}</label>
                        <input id="{{ $field }}" name="{{ $field }}" type="{{ $type }}" value="{{ old($field) }}" @required($required)
                               class="w-full border border-stone-300 bg-white px-3 py-2 focus:border-stone-900 focus:outline-none">
                        @error($field)<p class="mt-1 text-sm text-red-600">{{ $message }}</p>@enderror
                    </div>
                @endforeach

                <div>
                    <label for="project_type" class="mb-1 block text-sm font-medium">Type of shoot</label>
                    <select id="project_type" name="project_type" class="w-full border border-stone-300 bg-white px-3 py-2">
                        <option value="">Choose one</option>
                        @foreach (config('portfolio.categories') as $category)
                            <option value="{{ $category }}" @selected(old('project_type') === $category)>{{ $category }}</option>
                        @endforeach
                        <option value="Other" @selected(old('project_type') === 'Other')>Other</option>
                    </select>
                </div>

                <div>
                    <label for="message" class="mb-1 block text-sm font-medium">Message</label>
                    <textarea id="message" name="message" rows="6" required
                              class="w-full border border-stone-300 bg-white px-3 py-2 focus:border-stone-900 focus:outline-none">{{ old('message') }}</textarea>
                    @error('message')<p class="mt-1 text-sm text-red-600">{{ $message }}</p>@enderror
                </div>

                <button type="submit" class="bg-stone-900 px-6 py-3 text-sm font-medium text-white hover:bg-stone-700">Send message</button>
            </form>
        </div>
    </section>
@endsection

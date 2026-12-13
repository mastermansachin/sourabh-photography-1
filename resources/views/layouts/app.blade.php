<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>{{ isset($title) ? $title.' · ' : '' }}{{ config('portfolio.name') }}</title>
    <meta name="description" content="{{ config('portfolio.tagline') }}">
    @vite(['resources/css/app.css', 'resources/js/app.js'])
</head>
<body class="bg-stone-50 text-stone-900 antialiased">
    <header class="sticky top-0 z-30 border-b border-stone-200 bg-stone-50/90 backdrop-blur">
        <nav class="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
            <a href="{{ route('home') }}" class="text-lg font-semibold tracking-wide uppercase">{{ config('portfolio.name') }}</a>
            <ul class="flex gap-6 text-sm">
                @foreach (['home' => 'Home', 'gallery' => 'Work', 'about' => 'About', 'contact' => 'Contact'] as $route => $label)
                    <li>
                        <a href="{{ route($route) }}"
                           @class(['hover:text-stone-500', 'font-semibold underline underline-offset-8' => request()->routeIs($route)])>{{ $label }}</a>
                    </li>
                @endforeach
            </ul>
        </nav>
    </header>

    <main>
        @yield('content')
    </main>

    <footer class="mt-24 border-t border-stone-200">
        <div class="mx-auto flex max-w-6xl flex-col gap-2 px-6 py-8 text-sm text-stone-500 sm:flex-row sm:justify-between">
            <p>&copy; {{ date('Y') }} {{ config('portfolio.name') }}. All rights reserved.</p>
            <p><a href="mailto:{{ config('portfolio.email') }}" class="hover:text-stone-900">{{ config('portfolio.email') }}</a></p>
        </div>
    </footer>
</body>
</html>

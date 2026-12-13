@extends('layouts.app', ['title' => 'About'])

@section('content')
    <section class="mx-auto grid max-w-6xl gap-12 px-6 py-16 md:grid-cols-2 md:items-center">
        <img src="https://picsum.photos/seed/sp-portrait/800/1000" alt="Portrait of Saurabh" class="w-full object-cover">
        <div>
            <p class="mb-3 text-sm tracking-[0.3em] text-stone-500 uppercase">About</p>
            <h1 class="mb-6 text-3xl font-semibold">Hi, I'm Saurabh.</h1>
            <div class="space-y-4 text-stone-600">
                <p>I'm a commercial photographer helping brands, restaurants and businesses tell their story through honest, carefully crafted images.</p>
                <p>From studio product shoots to on-location campaigns, I handle the full process: planning, lighting, shooting and retouching, so you get images that are ready to use.</p>
                <p class="text-sm text-stone-400">(Placeholder bio: replace with Saurabh's own words.)</p>
            </div>
            <a href="{{ route('contact') }}" class="mt-8 inline-block bg-stone-900 px-6 py-3 text-sm font-medium text-white hover:bg-stone-700">Work with me</a>
        </div>
    </section>

    <section id="services" class="mx-auto max-w-6xl px-6">
        <h2 class="mb-8 text-2xl font-semibold">Services</h2>
        <div class="grid gap-8 md:grid-cols-3">
            @foreach ($services as $service)
                <div class="border border-stone-200 p-6">
                    <h3 class="mb-2 font-semibold">{{ $service['title'] }}</h3>
                    <p class="text-stone-600">{{ $service['text'] }}</p>
                </div>
            @endforeach
        </div>
    </section>
@endsection

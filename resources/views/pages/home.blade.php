@extends('layouts.app')

@section('content')
    <section class="relative isolate flex min-h-[80vh] items-end overflow-hidden">
        <img src="https://picsum.photos/seed/sp-hero/1920/1080" alt="" class="absolute inset-0 -z-10 h-full w-full object-cover">
        <div class="absolute inset-0 -z-10 bg-gradient-to-t from-black/70 via-black/20 to-transparent"></div>
        <div class="mx-auto w-full max-w-6xl px-6 pb-16 text-white">
            <p class="mb-3 text-sm tracking-[0.3em] uppercase">Commercial Photographer</p>
            <h1 class="max-w-3xl text-4xl font-semibold sm:text-6xl">{{ config('portfolio.tagline') }}</h1>
            <div class="mt-8 flex gap-4">
                <a href="{{ route('gallery') }}" class="bg-white px-6 py-3 text-sm font-medium text-stone-900 hover:bg-stone-200">View work</a>
                <a href="{{ route('contact') }}" class="border border-white px-6 py-3 text-sm font-medium hover:bg-white/10">Book a shoot</a>
            </div>
        </div>
    </section>

    <section class="mx-auto max-w-6xl px-6 py-20">
        <div class="mb-10 flex items-end justify-between">
            <h2 class="text-2xl font-semibold">Selected work</h2>
            <a href="{{ route('gallery') }}" class="text-sm underline underline-offset-4">See all</a>
        </div>
        @include('partials.grid', ['items' => $featured])
    </section>

    <section class="bg-stone-900 text-stone-100">
        <div class="mx-auto grid max-w-6xl gap-10 px-6 py-20 md:grid-cols-3">
            @foreach ($services as $service)
                <div>
                    <h3 class="mb-2 text-lg font-semibold">{{ $service['title'] }}</h3>
                    <p class="text-stone-400">{{ $service['text'] }}</p>
                </div>
            @endforeach
        </div>
    </section>
@endsection

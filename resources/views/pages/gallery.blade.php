@extends('layouts.app', ['title' => 'Work'])

@section('content')
    <section class="mx-auto max-w-6xl px-6 py-16">
        <h1 class="mb-8 text-3xl font-semibold">Work</h1>
        <div class="mb-10 flex flex-wrap gap-2 text-sm">
            <a href="{{ route('gallery') }}" @class(['border px-4 py-2', 'bg-stone-900 text-white border-stone-900' => ! $active, 'border-stone-300 hover:border-stone-900' => $active])>All</a>
            @foreach ($categories as $category)
                <a href="{{ route('gallery', ['category' => $category]) }}"
                   @class(['border px-4 py-2', 'bg-stone-900 text-white border-stone-900' => $active === $category, 'border-stone-300 hover:border-stone-900' => $active !== $category])>{{ $category }}</a>
            @endforeach
        </div>
        @include('partials.grid', ['items' => $items])
    </section>
@endsection

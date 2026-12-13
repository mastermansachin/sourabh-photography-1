<div class="columns-1 gap-4 sm:columns-2 lg:columns-3">
    @forelse ($items as $item)
        <figure class="group relative mb-4 break-inside-avoid overflow-hidden">
            <img src="{{ $item['image'] }}" alt="{{ $item['title'] }}" loading="lazy"
                 class="w-full transition duration-500 group-hover:scale-105">
            <figcaption class="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 p-4 text-white opacity-0 transition group-hover:opacity-100">
                <p class="text-xs tracking-widest uppercase">{{ $item['category'] }}</p>
                <p class="font-medium">{{ $item['title'] }}</p>
            </figcaption>
        </figure>
    @empty
        <p class="text-stone-500">No photos in this category yet.</p>
    @endforelse
</div>

<?php

namespace App\Http\Controllers;

use App\Models\GalleryPhoto;
use App\Models\PortfolioGallery;
use App\Services\GalleryImages;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;
use Throwable;

class GalleryAdminController extends Controller
{
    private function title(Request $request, ?PortfolioGallery $gallery = null): string
    {
        return $request->validate([
            'title' => ['required', 'string', 'max:60', 'not_regex:/^all$/i', Rule::unique('portfolio_galleries')->ignore($gallery?->id)],
        ])['title'];
    }

    public function store(Request $request): RedirectResponse
    {
        $gallery = PortfolioGallery::create(['title' => $this->title($request)]);

        return redirect()->route('admin.galleries.edit', $gallery)->with('status', 'Draft created. Add photos to publish.');
    }

    public function edit(PortfolioGallery $gallery): Response
    {
        return Inertia::render('Admin/Gallery', [
            'gallery' => $gallery->only('id', 'title', 'published', 'source', 'introduction', 'mobile_introduction'),
            'photos' => $gallery->photos()->get(['id', 'preview', 'caption']),
            'publicUrl' => route('gallery', ['category' => $gallery->title]),
        ]);
    }

    public function update(Request $request, PortfolioGallery $gallery): RedirectResponse
    {
        $title = $this->title($request, $gallery);
        $details = $request->validate([
            'published' => ['required', 'boolean'],
            'introduction' => ['nullable', 'string', 'max:800'],
            'mobile_introduction' => ['nullable', 'string', 'max:400'],
        ]);
        DB::transaction(function () use ($request, $gallery, $title, $details): void {
            $album = PortfolioGallery::lockForUpdate()->findOrFail($gallery->id);
            if ($request->boolean('published') && ! $album->photos()->exists()) {
                throw ValidationException::withMessages(['published' => 'Add at least one photo before publishing.']);
            }
            $album->update(['title' => $title, ...$details]);
        });

        return back()->with('status', 'Collection saved.');
    }

    public function destroy(PortfolioGallery $gallery, GalleryImages $images): RedirectResponse
    {
        $uploads = DB::transaction(function () use ($gallery) {
            $album = PortfolioGallery::lockForUpdate()->findOrFail($gallery->id);
            if ($album->studies()->exists()) {
                throw ValidationException::withMessages(['gallery' => 'Move or delete the linked case studies before deleting this collection.']);
            }
            $ids = $album->photos()->whereNotNull('upload')->pluck('upload');
            $album->delete();

            return $ids;
        });
        foreach ($uploads as $id) {
            $images->remove($id);
        }

        return redirect()->route('admin.index')->with('status', 'Collection deleted.');
    }

    public function move(Request $request, PortfolioGallery $gallery): RedirectResponse
    {
        $direction = $request->validate(['direction' => ['required', Rule::in(['up', 'down'])]])['direction'];
        DB::transaction(function () use ($gallery, $direction): void {
            $albums = PortfolioGallery::ordered()->lockForUpdate()->get();
            $index = $albums->search(fn (PortfolioGallery $item): bool => $item->is($gallery));
            abort_if($index === false, 404);
            $target = $index + ($direction === 'up' ? -1 : 1);
            if (! isset($albums[$target])) {
                return;
            }
            foreach ($albums as $i => $item) {
                $item->position = match ($i) {
                    $target => $index,
                    $index => $target,
                    default => $i,
                };
                if ($item->isDirty('position')) {
                    $item->save();
                }
            }
        });

        return back()->with('status', 'Category order saved.');
    }

    public function upload(Request $request, PortfolioGallery $gallery, GalleryImages $images): RedirectResponse
    {
        $request->validate([
            'photos' => ['required', 'array', 'min:1', 'max:6'],
            'photos.*' => ['required', 'file', 'mimes:jpg,jpeg,png', 'max:2048', 'dimensions:max_width=3200,max_height=3200'],
        ]);
        $stored = [];
        try {
            foreach ($request->file('photos') as $file) {
                $stored[] = $images->store($file);
            }
            DB::transaction(function () use ($stored, $gallery): void {
                $album = PortfolioGallery::lockForUpdate()->findOrFail($gallery->id);
                $position = $album->photos()->count();
                foreach ($stored as $photo) {
                    $album->photos()->create([...$photo, 'position' => $position, 'caption' => $album->title.' — '.(++$position)]);
                }
            });
        } catch (Throwable $error) {
            foreach ($stored as $photo) {
                $images->remove($photo['upload']);
            }
            throw $error;
        }

        return back()->with('status', 'Photos added.');
    }

    public function photo(Request $request, PortfolioGallery $gallery, int $photo, GalleryImages $images): RedirectResponse
    {
        $action = $request->validate([
            'action' => ['required', Rule::in(['caption', 'cover', 'earlier', 'later', 'remove'])],
            'caption' => ['required_if:action,caption', 'string', 'max:180'],
        ])['action'];

        $removed = DB::transaction(function () use ($gallery, $photo, $action, $request): ?string {
            $album = PortfolioGallery::lockForUpdate()->findOrFail($gallery->id);
            $item = $album->photos()->findOrFail($photo);
            if ($action === 'caption') {
                $item->update(['caption' => $request->input('caption')]);

                return null;
            }

            $ids = $album->photos()->pluck('id')->all();
            $index = array_search($photo, $ids, true);
            array_splice($ids, $index, 1);
            if ($action === 'remove') {
                if ($item->studies()->exists()) {
                    throw ValidationException::withMessages(['photo' => 'Remove this photograph from its case studies first.']);
                }
                $item->delete();
                if (! $ids) {
                    $album->update(['published' => false]);
                }
            } else {
                $target = match ($action) {
                    'cover' => 0,
                    'earlier' => max(0, $index - 1),
                    'later' => $index + 1,
                };
                array_splice($ids, $target, 0, [$photo]);
            }
            foreach ($ids as $position => $id) {
                GalleryPhoto::whereKey($id)->where('position', '!=', $position)->update(['position' => $position]);
            }

            return $action === 'remove' ? $item->upload : null;
        });
        if ($removed) {
            $images->remove($removed);
        }

        return back()->with('status', 'Gallery updated.');
    }

    public function media(Request $request, string $upload, string $size): StreamedResponse
    {
        $photo = GalleryPhoto::where('upload', $upload)->firstOrFail();
        abort_unless($photo->gallery->published || $request->user()?->is_admin, 404);

        return Storage::disk('local')->response("gallery/$upload/$size.jpg", null, [
            'Content-Type' => 'image/jpeg', 'Cache-Control' => 'private, no-cache',
        ]);
    }
}

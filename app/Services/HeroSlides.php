<?php

namespace App\Services;

use App\Models\CaseStudy;
use App\Models\GalleryPhoto;
use App\Models\PortfolioGallery;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Throwable;

class HeroSlides
{
    public function __construct(private GalleryImages $images) {}

    /** @return list<array<string,mixed>> */
    private function saved(): array
    {
        return json_decode(DB::table('site_content')->where('section', 'home_slides')->value('content') ?? '[]', true, flags: JSON_THROW_ON_ERROR);
    }

    /** @return array<string,array{label:string,url:string}> */
    private function destinations(): array
    {
        $links = ['none' => ['label' => 'No link', 'url' => ''], 'contact' => ['label' => 'Contact', 'url' => route('contact')]];
        foreach (PortfolioGallery::live()->get() as $gallery) {
            $links["gallery:$gallery->id"] = ['label' => $gallery->title, 'url' => route('gallery', ['category' => $gallery->title])];
        }
        foreach (CaseStudy::live()->get() as $study) {
            $links["study:$study->id"] = ['label' => 'Case study · '.$study->title, 'url' => $study->publicUrl()];
        }

        return $links;
    }

    /** @return list<array<string,mixed>> */
    private function automatic(array $home): array
    {
        $albums = PortfolioGallery::live()->with('cover')->get();
        $first = $albums->firstWhere('title', 'Business Portraits');
        $defaults = ['enabled' => true, 'x' => 50, 'y' => 35, 'mx' => 50, 'my' => 25, 'caption' => null];
        $slides = [['id' => 'lead', 'source' => 'home', 'label' => 'Business Portraits', 'alt' => $home['image_alt'], 'destination' => $first ? "gallery:$first->id" : 'none', 'x' => 86] + $defaults];
        $priority = array_flip(['Industrial', 'Fashion', 'Interiors', 'Corporate Events']);
        $alts = ['fashion-1.webp' => 'Model in a beaded evening dress', 'interiors-1.webp' => 'Timber interior illuminated by chandeliers', 'corporate-events-1.webp' => 'Performer raising both hands on stage'];
        foreach ($albums->reject(fn (PortfolioGallery $album): bool => $album->id === $first?->id)->sortBy(fn (PortfolioGallery $album): int => $priority[$album->title] ?? 10)->take(4) as $album) {
            $photo = $album->cover;
            $slides[] = ['id' => 'cover'.$photo->id, 'source' => "photo:$photo->id", 'label' => $album->title, 'alt' => $alts[basename($photo->image)] ?? $photo->caption, 'destination' => "gallery:$album->id"] + $defaults;
        }

        return $slides;
    }

    /** @return array<string,mixed> */
    public function resolve(array $home, bool $editor = false): array
    {
        $saved = $this->saved();
        $rows = $saved ?: $this->automatic($home);
        $links = $this->destinations();
        $ids = collect($rows)->pluck('source')->filter(fn (string $source): bool => str_starts_with($source, 'photo:'))
            ->map(fn (string $source): string => Str::after($source, 'photo:'));
        $photos = GalleryPhoto::whereHas('gallery', fn ($query) => $query->where('published', true))
            ->when(! $editor, fn ($query) => $query->whereIn('id', $ids))
            ->get()->keyBy(fn (GalleryPhoto $photo): string => "photo:$photo->id");
        $result = [];
        foreach ($rows as $row) {
            $desktop = match ($row['source']) {
                'home' => $home['images']['desktop'],
                'upload' => route('site.media', ['home_slides', 'desktop', $row['desktopUpload']], false),
                default => $photos->get($row['source'])?->image,
            };
            $mobile = isset($row['mobileUpload']) ? route('site.media', ['home_slides', 'mobile', $row['mobileUpload']], false) : ($row['source'] === 'home' ? $home['images']['mobile'] : $desktop);
            $href = $links[$row['destination']]['url'] ?? '';
            if ($editor) {
                $row['customMobile'] = isset($row['mobileUpload']);
                unset($row['desktopUpload'],$row['mobileUpload']);
                $result[] = $row + compact('desktop', 'mobile');
            } elseif ($desktop && $row['enabled']) {
                unset($row['source'],$row['destination'],$row['enabled']);
                $result[] = $row + compact('desktop', 'mobile', 'href');
            }
        }
        if ($editor) {
            return ['slides' => $result, 'automatic' => ! $saved, 'links' => collect($links)->map(fn (array $item): string => $item['label']),
                'photos' => $photos->map(fn (GalleryPhoto $photo): array => ['label' => $photo->caption, 'preview' => $photo->preview])];
        }

        return $result ?: [$home['images'] + ['id' => 'fallback', 'alt' => $home['image_alt'], 'label' => 'Selected work', 'href' => '', 'x' => 86, 'y' => 35, 'mx' => 50, 'my' => 25]];
    }

    public function permits(string $slot, string $upload, bool $admin): bool
    {
        if (! in_array($slot, ['desktop', 'mobile'], true)) {
            return false;
        }
        foreach ($this->saved() as $row) {
            if (($row[$slot.'Upload'] ?? null) === $upload) {
                return $admin || ($row['enabled'] && (! str_starts_with($row['source'], 'photo:') || GalleryPhoto::whereHas('gallery', fn ($query) => $query->where('published', true))->whereKey(Str::after($row['source'], 'photo:'))->exists()));
            }
        }

        return false;
    }

    public function save(array $input): void
    {
        $file = ['nullable', 'file', 'mimes:jpg,jpeg,png', 'max:2048', 'dimensions:max_width=3200,max_height=3200'];
        $rules = [
            'automatic' => 'required|boolean',
            'slides' => 'required_if:automatic,0|array|list|max:10',
            'slides.*.id' => 'required|alpha_dash:ascii|max:64|distinct',
            'slides.*.enabled' => 'required|boolean',
            'slides.*.source' => ['required', 'string', 'regex:/^(home|upload|photo:[0-9]+)$/D'],
            'slides.*.label' => 'required|string|max:60',
            'slides.*.caption' => 'nullable|string|max:120',
            'slides.*.alt' => 'required|string|max:180',
            'slides.*.destination' => ['required', Rule::in(array_keys($this->destinations()))],
            'slides.*.desktopFile' => $file, 'slides.*.mobileFile' => $file, 'slides.*.resetMobile' => 'nullable|boolean',
        ];
        foreach (['x', 'y', 'mx', 'my'] as $axis) {
            $rules["slides.*.$axis"] = 'required|integer|between:0,100';
        }
        $data = Validator::make($input, $rules)->validate();
        $rows = $data['automatic'] ? [] : ($data['slides'] ?? []);
        if (! $data['automatic'] && ! $rows) {
            throw ValidationException::withMessages(['slides' => 'Add a slide or restore automatic mode.']);
        }
        $created = [];
        try {
            $removed = DB::transaction(function () use ($rows, &$created): array {
                DB::table('site_content')->insertOrIgnore(['section' => 'home_slides', 'content' => '[]']);
                $record = DB::table('site_content')->where('section', 'home_slides');
                $old = collect(json_decode($record->lockForUpdate()->value('content'), true, flags: JSON_THROW_ON_ERROR))->keyBy('id');
                $unused = $old->pluck('desktopUpload')->merge($old->pluck('mobileUpload'))->filter()->all();
                $next = [];
                foreach ($rows as $i => $row) {
                    $item = collect($row)->only(['id', 'label', 'alt', 'source', 'destination', 'caption'])->all();
                    $item['enabled'] = (bool) $row['enabled'];
                    foreach (['x', 'y', 'mx', 'my'] as $axis) {
                        $item[$axis] = (int) $row[$axis];
                    }
                    if (str_starts_with($row['source'], 'photo:') && ! GalleryPhoto::whereHas('gallery', fn ($query) => $query->where('published', true))->whereKey(Str::after($row['source'], 'photo:'))->exists()) {
                        throw ValidationException::withMessages(["slides.$i.source" => 'Select an available photograph.']);
                    }
                    foreach (['desktop', 'mobile'] as $slot) {
                        if ($slot === 'desktop' && $row['source'] !== 'upload') {
                            continue;
                        }
                        $key = $slot.'Upload';
                        if (isset($row[$slot.'File'])) {
                            $created[] = $item[$key] = $this->images->store($row[$slot.'File'])['upload'];
                        } elseif (isset($old[$row['id']][$key]) && ! ($slot === 'mobile' && ($row['resetMobile'] ?? false))) {
                            $item[$key] = $old[$row['id']][$key];
                            $unused = array_diff($unused, [$item[$key]]);
                        } elseif ($slot === 'desktop') {
                            throw ValidationException::withMessages(["slides.$i.desktopFile" => 'Upload a desktop image.']);
                        }
                    }
                    $next[] = $item;
                }
                $record->update(['content' => json_encode($next, JSON_THROW_ON_ERROR)]);

                return $unused;
            });
        } catch (Throwable $error) {
            foreach ($created as $id) {
                $this->images->remove($id);
            }
            throw $error;
        }
        foreach ($removed as $id) {
            $this->images->remove($id);
        }
    }
}

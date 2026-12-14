<?php

namespace App\Http\Controllers;

use App\Models\CaseStudy;
use App\Models\PortfolioGallery;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class CaseStudyController extends Controller
{
    public function index(): Response
    {
        $studies = CaseStudy::with('gallery:id,title,published')->withCount('photos')->latest('updated_at')->get();

        return Inertia::render('Admin/Studies', [
            'studies' => $studies->map(fn (CaseStudy $study): array => [
                'id' => $study->id,
                'title' => $study->title,
                'category' => $study->gallery->title,
                'count' => $study->photos_count,
                'status' => ! $study->published ? 'Draft' : ($study->gallery->published ? 'Published' : 'Category hidden'),
                'featured' => $study->featured,
            ]),
        ]);
    }

    public function edit(?CaseStudy $study = null): Response
    {
        return Inertia::render('Admin/StudyEditor', [
            'study' => $study ? [
                ...$study->attributesToArray(),
                'photos' => $study->photos()->pluck('gallery_photos.id'),
            ] : null,
            'galleries' => PortfolioGallery::ordered()->with('photos:id,portfolio_gallery_id,caption,preview')
                ->get(['id', 'title', 'published']),
        ]);
    }

    public function save(Request $request, ?CaseStudy $study = null): RedirectResponse
    {
        $details = ['required_if:published,true,1', 'nullable', 'string', 'max:180'];
        $story = ['required_if:published,true,1', 'nullable', 'string', 'max:5000'];
        $data = $request->validate([
            'title' => ['required', 'string', 'max:120'],
            'slug' => ['required', 'string', 'max:120', 'regex:/^[a-z0-9]+(?:-[a-z0-9]+)*$/', Rule::unique('case_studies')->ignore($study?->id)],
            'portfolio_gallery_id' => ['required', 'integer', 'exists:portfolio_galleries,id'],
            'next_gallery_id' => ['nullable', 'integer', 'different:portfolio_gallery_id', 'exists:portfolio_galleries,id'],
            'client' => $details, 'deliverables' => $details, 'location' => $details,
            'brief' => $story, 'approach' => $story,
            'published' => ['required', 'boolean'],
            'featured' => ['required', 'boolean'],
            'photos' => ['present', 'array', 'list', 'required_if:published,true,1'],
            'photos.*' => ['integer', 'distinct'],
        ], [
            'photos.required_if' => 'Choose a cover photo before publishing.',
            'slug.regex' => 'Use lowercase letters, numbers and single hyphens.',
            'portfolio_gallery_id.required' => 'Select a category.',
            'next_gallery_id.different' => 'Choose a different category for the next project.',
        ]);

        $study ??= new CaseStudy;
        DB::transaction(function () use ($data, $study): void {
            $album = PortfolioGallery::lockForUpdate()->findOrFail($data['portfolio_gallery_id']);
            $ids = $data['photos'];
            unset($data['photos']);
            if ($data['published'] && ! $album->published) {
                throw ValidationException::withMessages(['portfolio_gallery_id' => 'Publish this category before publishing the study.']);
            }
            if ($album->photos()->whereKey($ids)->count() !== count($ids)) {
                throw ValidationException::withMessages(['photos' => 'Choose only photographs from this category.']);
            }
            $data['featured'] = $data['published'] && $data['featured'];
            if ($data['featured']) {
                $album->studies()->where('featured', true)->when($study->exists, fn ($query) => $query->whereKeyNot($study->id))->update(['featured' => false]);
            }
            $study->fill($data);
            $study->save();
            $positions = [];
            foreach ($ids as $position => $id) {
                $positions[$id] = ['position' => $position];
            }
            $study->photos()->sync($positions);
        });

        return redirect()->route('admin.studies.edit', $study)->with('status', $study->published ? 'Case study published.' : 'Draft saved.');
    }

    public function destroy(CaseStudy $study): RedirectResponse
    {
        $study->delete();

        return redirect()->route('admin.studies.index')->with('status', 'Case study deleted. Gallery photos were kept.');
    }
}

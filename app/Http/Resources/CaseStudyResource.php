<?php

namespace App\Http\Resources;

use App\Models\CaseStudy;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin CaseStudy */
class CaseStudyResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'slug' => $this->slug,
            'title' => $this->title,
            'featured' => $this->featured,
            'gallery_id' => $this->gallery->id,
            'category' => $this->gallery->title,
            'url' => $this->publicUrl(),
            $this->mergeWhen($this->relationLoaded('photos'), function (): array {
                $next = $this->nextProject();

                return [
                    'client' => $this->client,
                    'location' => $this->location,
                    'deliverables' => $this->deliverables,
                    'brief' => $this->brief,
                    'approach' => $this->approach,
                    'hero' => new PhotoResource($this->photos->first()),
                    'photos' => PhotoResource::collection($this->photos->slice(1)->values()),
                    'next_project' => $next ? [
                        'id' => $next->id,
                        'title' => $next->title,
                        'preview' => url($next->cover->preview),
                        'url' => route('gallery', ['category' => $next->title]),
                    ] : null,
                ];
            }),
        ];
    }
}

<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('case_studies', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('portfolio_gallery_id')->constrained()->restrictOnDelete();
            $table->foreignId('next_gallery_id')->nullable()->constrained('portfolio_galleries')->nullOnDelete();
            $table->string('slug', 120)->unique();
            $table->string('title');
            $table->string('client')->nullable();
            $table->string('location')->nullable();
            $table->string('deliverables')->nullable();
            $table->text('brief')->nullable();
            $table->text('approach')->nullable();
            $table->boolean('published')->default(false);
            $table->boolean('featured')->default(false);
            $table->timestamps();
        });
        Schema::create('case_study_gallery_photo', function (Blueprint $table): void {
            $table->foreignId('case_study_id')->constrained()->cascadeOnDelete();
            $table->foreignId('gallery_photo_id')->constrained()->restrictOnDelete();
            $table->unsignedInteger('position');
            $table->string('wide_image')->nullable();
            $table->primary(['case_study_id', 'gallery_photo_id']);
        });

        $industrial = DB::table('portfolio_galleries')->where('source', 'Industrial')->value('id');
        if (! $industrial) {
            return;
        }
        $photos = DB::table('gallery_photos')->where('portfolio_gallery_id', $industrial)->pluck('id', 'image');
        $ordered = collect([1, 3, 2, 4, 5, 6])->mapWithKeys(fn (int $n): array => [
            $n => $photos->get("/images/portfolio/industrial-$n.webp"),
        ])->filter();
        $study = DB::table('case_studies')->insertGetId([
            'portfolio_gallery_id' => $industrial,
            'next_gallery_id' => DB::table('portfolio_galleries')->where('source', 'Interiors')->value('id'),
            'title' => 'Apex Manufacturing', 'slug' => 'apex-manufacturing',
            'client' => 'Apex Manufacturing', 'location' => 'NCR Studio & On-Site',
            'deliverables' => '25 Retouched Stills + Brand Licensing',
            'brief' => 'Apex Manufacturing needed a library of photographs for its global investor roadshow and the launch of its flagship facility. The images had to show how the production line works, from the scale of the assembly floor to the finish on a single machined part.',
            'approach' => 'During night-shift changes, we blocked the overhead sodium lights to control reflections on brushed steel. Directional strobes fitted with warm tungsten gels traced the edges of each component, keeping fine details visible against deep shadows.',
            'published' => $ordered->isNotEmpty(), 'featured' => $ordered->isNotEmpty(),
            'created_at' => now(), 'updated_at' => now(),
        ]);
        $position = 0;
        foreach ($ordered as $n => $photo) {
            DB::table('case_study_gallery_photo')->insert([
                'case_study_id' => $study, 'gallery_photo_id' => $photo, 'position' => $position++,
                'wide_image' => $n === 1 ? '/images/portfolio/apex-hero.webp' : null,
            ]);
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('case_study_gallery_photo');
        Schema::dropIfExists('case_studies');
    }
};

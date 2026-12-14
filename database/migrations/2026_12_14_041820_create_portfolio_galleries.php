<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('portfolio_galleries', function (Blueprint $table): void {
            $table->id();
            $table->string('title', 60)->unique();
            $table->string('source')->nullable()->unique();
            $table->boolean('published')->default(false);
            $table->timestamps();
        });
        Schema::create('gallery_photos', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('portfolio_gallery_id')->constrained()->cascadeOnDelete();
            $table->string('caption');
            $table->string('image');
            $table->string('preview');
            $table->uuid('upload')->nullable()->unique();
            $table->unsignedInteger('position');
            $table->timestamps();
        });

        foreach (config('portfolio.collections') as $album) {
            $title = $album['title'];
            $gallery = DB::table('portfolio_galleries')->insertGetId([
                'title' => $title, 'source' => $title, 'published' => true,
                'created_at' => now(), 'updated_at' => now(),
            ]);
            foreach ($album['images'] as $i => $image) {
                DB::table('gallery_photos')->insert([
                    'portfolio_gallery_id' => $gallery,
                    'caption' => config("portfolio.captions.$title.$i") ?? $title.' — '.($i + 1),
                    'image' => $image, 'preview' => $album['previews'][$i],
                    'position' => $i, 'created_at' => now(), 'updated_at' => now(),
                ]);
            }
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('gallery_photos');
        Schema::dropIfExists('portfolio_galleries');
    }
};

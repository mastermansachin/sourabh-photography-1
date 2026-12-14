<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('portfolio_galleries', function (Blueprint $table): void {
            $table->text('introduction')->nullable();
            $table->text('mobile_introduction')->nullable();
        });
        DB::table('portfolio_galleries')->where('source', 'Business Portraits')->update([
            'introduction' => 'Refined executive headshots, leadership branding, and cohesive corporate team imagery crafted for annual reports, press features, and modern digital presence.',
            'mobile_introduction' => 'Executive headshots, leadership branding, and cohesive corporate team imagery crafted for annual reports and press.',
        ]);
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('portfolio_galleries', function (Blueprint $table): void {
            $table->dropColumn(['introduction', 'mobile_introduction']);
        });
    }
};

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
            $table->unsignedBigInteger('position')->nullable();
        });
        DB::table('portfolio_galleries')->update(['position' => DB::raw('id')]);
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('portfolio_galleries', function (Blueprint $table): void {
            $table->dropColumn('position');
        });
    }
};

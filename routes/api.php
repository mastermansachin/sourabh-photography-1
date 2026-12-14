<?php

use App\Http\Controllers\Api\PortfolioController;
use App\Http\Controllers\ContactController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->name('api.v1.')->middleware('throttle:60,1,portfolio-')
    ->controller(PortfolioController::class)->group(function (): void {
        Route::get('galleries', 'galleries')->name('galleries.index');
        Route::get('galleries/{id}', 'gallery')->whereNumber('id')->name('galleries.show');
        Route::get('galleries/{id}/photos', 'photos')->whereNumber('id')->name('galleries.photos');
        Route::get('case-studies', 'studies')->name('studies.index');
        Route::get('case-studies/{slug}', 'study')->name('studies.show');
        Route::get('studio', 'studio')->name('studio');
        Route::get('services', 'services')->name('services');
    });

Route::post('v1/enquiries', [ContactController::class, 'store'])
    ->middleware('throttle:5,1,enquiries-')->name('api.v1.enquiries.store');

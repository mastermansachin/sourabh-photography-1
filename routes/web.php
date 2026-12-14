<?php

use App\Http\Controllers\AdminController;
use App\Http\Controllers\CaseStudyController;
use App\Http\Controllers\ContactController;
use App\Http\Controllers\EnquiryController;
use App\Http\Controllers\GalleryAdminController;
use App\Http\Controllers\PageController;
use App\Http\Controllers\SiteContentController;
use App\Http\Middleware\RequireAdmin;
use Illuminate\Support\Facades\Route;

Route::get('/', [PageController::class, 'home'])->name('home');
Route::get('/gallery', [PageController::class, 'gallery'])->name('gallery');
Route::get('/case-study/{slug}', [PageController::class, 'study'])->name('case-study.show');
Route::get('/about', [ContactController::class, 'show'])->name('about');
Route::get('/contact', [ContactController::class, 'show'])->name('contact');
Route::post('/contact', [ContactController::class, 'store'])
    ->middleware('throttle:5,1,enquiries-')
    ->name('contact.store');

Route::get('/site-media/{section}/{slot}/{upload}.jpg', [SiteContentController::class, 'media'])
    ->whereUuid('upload')->name('site.media');

Route::get('/gallery-media/{upload}/{size}.jpg', [GalleryAdminController::class, 'media'])
    ->whereUuid('upload')->whereIn('size', ['preview', 'full'])->name('gallery.media');

Route::prefix('fffzzz/administration')->name('admin.')->group(function (): void {
    Route::get('/', [AdminController::class, 'index'])->name('index');
    Route::post('/login', [AdminController::class, 'login'])->middleware('throttle:5,1')->name('login');
    Route::middleware(RequireAdmin::class)->group(function (): void {
        Route::get('/content/{section}', [SiteContentController::class, 'edit'])
            ->whereIn('section', ['home', 'about', 'services', 'contact'])->name('content.edit');
        Route::patch('/content/home/slides', [SiteContentController::class, 'slides'])->name('content.slides');
        Route::patch('/content/{section}', [SiteContentController::class, 'update'])
            ->whereIn('section', ['home', 'about', 'services', 'contact'])->name('content.update');
        Route::get('/enquiries', [EnquiryController::class, 'index'])->name('enquiries.index');
        Route::patch('/enquiries/{id}', [EnquiryController::class, 'update'])->whereNumber('id')->name('enquiries.update');
        Route::prefix('case-studies')->name('studies.')->controller(CaseStudyController::class)->group(function (): void {
            Route::get('/', 'index')->name('index');
            Route::get('/create', 'edit')->name('create');
            Route::post('/', 'save')->name('store');
            Route::get('/{study}', 'edit')->whereNumber('study')->name('edit');
            Route::patch('/{study}', 'save')->whereNumber('study')->name('update');
            Route::delete('/{study}', 'destroy')->whereNumber('study')->name('destroy');
        });
        Route::get('/categories', [AdminController::class, 'categories'])->name('categories');
        Route::prefix('galleries')->name('galleries.')->controller(GalleryAdminController::class)->group(function (): void {
            Route::post('/', 'store')->name('store');
            Route::get('/{gallery}', 'edit')->name('edit');
            Route::patch('/{gallery}/position', 'move')->name('move');
            Route::patch('/{gallery}', 'update')->name('update');
            Route::delete('/{gallery}', 'destroy')->name('destroy');
            Route::post('/{gallery}/photos', 'upload')->name('upload');
            Route::patch('/{gallery}/photos/{photo}', 'photo')->whereNumber('photo')->name('photo');
        });
        Route::post('/logout', [AdminController::class, 'logout'])->name('logout');
    });
});

Route::fallback([PageController::class, 'notFound']);

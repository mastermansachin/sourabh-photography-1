<?php

use App\Http\Controllers\Ops\DeployController;
use App\Http\Middleware\OpsGate;
use App\Http\Middleware\VerifyDeployRequest;
use Illuminate\Support\Facades\Route;

/*
 * Registered under /ops in bootstrap/app.php, outside the `web` group on purpose:
 * on a fresh install the sessions and cache tables do not exist yet.
 */
Route::middleware(OpsGate::class)->group(function () {
    Route::get('/deploy', [DeployController::class, 'page'])->name('ops.deploy');
    Route::get('/deploy.js', [DeployController::class, 'script'])->name('ops.script');
    Route::post('/api/challenge', [DeployController::class, 'challenge'])->name('ops.challenge');
    Route::post('/api/run', [DeployController::class, 'run'])->middleware(VerifyDeployRequest::class)->name('ops.run');
});

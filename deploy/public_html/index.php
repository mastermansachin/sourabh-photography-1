<?php

/*
 * Front controller for hosts whose document root is fixed to `public_html`.
 *
 * Layout on the server:
 *   ~/saurabh-app/        <- the Laravel application (app, vendor, storage, .env, ...)  NOT web-accessible
 *   ~/public_html/      <- ONLY the contents of saurabh-app/public (build/, images/, .htaccess, ...) + this index.php
 *
 * deploy/update.sh puts this file in public_html/. Change $appPath if your folder name differs.
 */

use Illuminate\Http\Request;

define('LARAVEL_START', microtime(true));

$appPath = __DIR__.'/../saurabh-app';

if (file_exists($maintenance = $appPath.'/storage/framework/maintenance.php')) {
    require $maintenance;
}

require $appPath.'/vendor/autoload.php';

$app = require_once $appPath.'/bootstrap/app.php';
$app->usePublicPath(__DIR__);

$app->handleRequest(Request::capture());

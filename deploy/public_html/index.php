<?php

/*
 * Front controller for hosts whose document root is fixed to `public_html`.
 *
 * Layout on the server:
 *   public_html/              <- the contents of public/ (build/, images/, .htaccess, ...) + this index.php
 *   public_html/saurabh-app/  <- the Laravel application (app, vendor, storage, .env, ...), blocked by .htaccess
 *
 * deploy/update.sh puts this file in public_html/. Change $appPath if your folder name differs.
 */

use Illuminate\Http\Request;

define('LARAVEL_START', microtime(true));

$appPath = __DIR__.'/saurabh-app';

if (file_exists($maintenance = $appPath.'/storage/framework/maintenance.php')) {
    require $maintenance;
}

require $appPath.'/vendor/autoload.php';

$app = require_once $appPath.'/bootstrap/app.php';
$app->usePublicPath(__DIR__);

$app->handleRequest(Request::capture());

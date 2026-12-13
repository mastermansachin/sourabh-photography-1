<?php

$collections = json_decode(file_get_contents(__DIR__.'/photos.json'), true, flags: JSON_THROW_ON_ERROR);

return [
    'name' => 'Saurabh Photography',
    'tagline' => 'Commercial photography for brands, products and people.',
    'email' => env('PORTFOLIO_EMAIL', 'studio@saurabhphotography.com'),
    'phone' => env('PORTFOLIO_PHONE', ''),
    'location' => env('PORTFOLIO_LOCATION', 'India'),

    'collections' => $collections,
    'categories' => array_column($collections, 'title'),

    'services' => [
        ['title' => 'Product & E‑commerce', 'text' => 'Clean, consistent product imagery for catalogues, marketplaces and campaigns.'],
        ['title' => 'Fashion & Lifestyle',   'text' => 'Lookbooks and editorials that put your brand story in front.'],
        ['title' => 'Corporate & Events',    'text' => 'Headshots, team portraits and event coverage for businesses.'],
    ],
];

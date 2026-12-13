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

    'captions' => [
        'Industrial' => [
            'Welder at work on the fabrication floor',
            'Machined steel block with three recessed bores',
            'Tyre moving along the production line',
            'Valve assembly and threaded connectors',
            'Guarded assembly cell and operator controls',
            'Bench press with a digital control panel',
        ],
        'Business Portraits' => [
            'Executive at the boardroom table',
            'Office portrait in window light',
            'Reviewing the brief',
            'Leadership portrait in navy',
            'The team — studio portrait',
            'Seated portrait by the window',
            'Team strategy session',
            'Morning coffee and correspondence',
            'Portrait with a globe',
            'At the executive desk',
        ],
    ],

    'services' => [
        ['title' => 'Product & E‑commerce', 'text' => 'Clean, consistent product imagery for catalogues, marketplaces and campaigns.'],
        ['title' => 'Fashion & Lifestyle',   'text' => 'Lookbooks and editorials that put your brand story in front.'],
        ['title' => 'Corporate & Events',    'text' => 'Headshots, team portraits and event coverage for businesses.'],
    ],
];

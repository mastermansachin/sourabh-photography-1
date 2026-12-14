<?php

$collections = json_decode(file_get_contents(__DIR__.'/photos.json'), true, flags: JSON_THROW_ON_ERROR);

return [
    'name' => 'Saurabh Photography',
    'tagline' => 'Commercial photography for brands, products and people.',
    'email' => env('PORTFOLIO_EMAIL', 'contact@commercialphotographybysaurabh.com'),
    'phone' => env('PORTFOLIO_PHONE', '096509 39399'),
    'location' => env('PORTFOLIO_LOCATION', '140 A, Pocket C, Mayur Vihar Phase II, Mayur Vihar, New Delhi, Delhi, 110091'),
    'directions' => env('PORTFOLIO_DIRECTIONS', 'https://www.google.com/maps/dir//Glittering+Shots,+140+A,+Pocket+C,+Mayur+Vihar+Phase+II,+Mayur+Vihar,+New+Delhi,+Delhi,+110091/@28.5779959,77.343917,14z/data=!4m8!4m7!1m0!1m5!1m1!1s0x390ce4b8f736bae3:0x8e011afc3656aa70!2m2!1d77.3057906!2d28.61757?hl=en-in&entry=ttu&g_ep=EgoyMDI2MTIwOS4wIKXMDSoASAFQAw%3D%3D'),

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

    'clients' => ['Apex', 'Meridian', 'Kensington', 'Vanguard', 'Northstar'],
    'services' => [
        [
            'title' => 'Corporate & Executive',
            'categories' => ['Business Portraits', 'Corporate Events'],
            'details' => ['Studio & on-site executive headshots', 'Keynote & summit coverage', 'Consistent team branding sets'],
        ],
        [
            'title' => 'Brand & Editorial',
            'categories' => ['Fashion', 'Art Photography'],
            'details' => ['Lookbooks & campaign editorials', 'Conceptual still-life & fine art', 'Custom set lighting & art direction'],
        ],
        [
            'title' => 'Spaces & Industry',
            'categories' => ['Interiors', 'Industrial'],
            'details' => ['Architectural & commercial interiors', 'Manufacturing floors & robotics', 'Perspective-corrected print plates'],
        ],
        [
            'title' => 'Institutional & Lifestyle',
            'categories' => ['School & College', 'Sports', 'Kids'],
            'details' => ['Campus architecture & prospectus', 'High-speed sports photography', 'Natural-light youth portraits'],
        ],
    ],
];

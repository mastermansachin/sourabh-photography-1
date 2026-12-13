<?php

/*
| Site content for the portfolio. Placeholder images come from picsum.photos
| and should be replaced with Saurabh's own work (e.g. files in public/images).
*/

return [
    'name' => 'Saurabh Photography',
    'tagline' => 'Commercial photography for brands, products and people.',
    'email' => env('PORTFOLIO_EMAIL', 'hello@example.com'),
    'phone' => env('PORTFOLIO_PHONE', ''),
    'location' => env('PORTFOLIO_LOCATION', 'India'),

    'categories' => ['Product', 'Fashion', 'Food', 'Corporate', 'Architecture'],

    'gallery' => [
        ['title' => 'Studio Watch',      'category' => 'Product',      'image' => 'https://picsum.photos/seed/sp1/900/1200'],
        ['title' => 'Summer Lookbook',   'category' => 'Fashion',      'image' => 'https://picsum.photos/seed/sp2/900/600'],
        ['title' => 'Chef\'s Table',     'category' => 'Food',         'image' => 'https://picsum.photos/seed/sp3/900/900'],
        ['title' => 'Leadership Team',   'category' => 'Corporate',    'image' => 'https://picsum.photos/seed/sp4/900/1200'],
        ['title' => 'Glass & Steel',     'category' => 'Architecture', 'image' => 'https://picsum.photos/seed/sp5/900/600'],
        ['title' => 'Skincare Launch',   'category' => 'Product',      'image' => 'https://picsum.photos/seed/sp6/900/900'],
        ['title' => 'Street Editorial',  'category' => 'Fashion',      'image' => 'https://picsum.photos/seed/sp7/900/1200'],
        ['title' => 'Café Menu',         'category' => 'Food',         'image' => 'https://picsum.photos/seed/sp8/900/600'],
        ['title' => 'Office Interiors',  'category' => 'Architecture', 'image' => 'https://picsum.photos/seed/sp9/900/900'],
    ],

    'services' => [
        ['title' => 'Product & E‑commerce', 'text' => 'Clean, consistent product imagery for catalogues, marketplaces and campaigns.'],
        ['title' => 'Fashion & Lifestyle',   'text' => 'Lookbooks and editorials that put your brand story in front.'],
        ['title' => 'Corporate & Events',    'text' => 'Headshots, team portraits and event coverage for businesses.'],
    ],
];

# Saurabh Photography

Portfolio website for Saurabh, a commercial photographer. Built with Laravel 13, Blade and Tailwind CSS 4.

## Pages

| URL | What it shows |
| --- | --- |
| `/` | Hero, selected work, services |
| `/gallery` | Full portfolio, filterable by category (`?category=Food`) |
| `/about` | Bio and services |
| `/contact` | Enquiry form; messages are saved to the `contact_messages` table |

## Editing content

Site name, tagline, contact details, categories, gallery photos and services live in `config/portfolio.php`.
The photos are placeholders from picsum.photos: put real images in `public/images/` and point the `image` entries at them (e.g. `/images/watch.jpg`).
Contact details can also be set in `.env` with `PORTFOLIO_EMAIL`, `PORTFOLIO_PHONE` and `PORTFOLIO_LOCATION`.

## Running locally

Requires PHP 8.3+, Composer and Node 20+.

```bash
composer install
cp .env.example .env
php artisan key:generate
php artisan migrate
npm install
npm run build      # or: npm run dev
php artisan serve
```

Run the tests with `php artisan test`.

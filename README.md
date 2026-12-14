# Saurabh Photography

One Laravel 13 application serves all React pages through Inertia and stores enquiries in MySQL.

## Running locally

With Docker Compose running, use `./dk setup` to build PHP 8.3 with Node 22, install dependencies, initialize the local environment, compile assets and start the application at [localhost:8102](http://localhost:8102). The app runs pending Laravel migrations when it starts. MySQL 8.4 stores data in the Compose volume.

| Command | Purpose |
| --- | --- |
| `./dk npm run build` | Rebuild frontend assets after UI changes |
| `docker compose exec app php artisan migrate` | Apply new migrations while the app is running |
| `./dk test` | Run PHPUnit against the isolated photography_test database |
| `npm run e2e` | Run browser tests from the host with Node 22 and Chrome |
| `docker compose down` | Stop the stack and retain database data |

## Editing content

The homepage links to `/case-study/apex-manufacturing`, the gallery collections, `/about` and `/contact`. Enquiries are saved in `contact_messages`. The public contact details default to the New Delhi studio. Optional overrides are `PORTFOLIO_EMAIL`, `PORTFOLIO_PHONE`, `PORTFOLIO_LOCATION` and `PORTFOLIO_DIRECTIONS` (Google Maps URL).

About and Contact both save the enquiry before notifying `PORTFOLIO_EMAIL`. Set `MAIL_MAILER=smtp`, `MAIL_HOST`, `MAIL_PORT`, provider credentials and an authorized `MAIL_FROM_ADDRESS` for SMTP. With no SMTP host or URL, the enquiry uses the hosting provider's PHP `mail()` function. The legacy `MAIL_MAILER=log` setting also uses PHP mail for enquiries unless an SMTP URL is set. Use `MAIL_MAILER=array` for local testing without delivery. Delivery errors are reported to Laravel and the saved enquiry remains in MySQL. A configured SMTP server failure does not trigger a second send.

The repository includes ready-to-serve images. To change the selection, put the original files in the ignored `public/sample/` directory, edit `scripts/photos.json` and run `./dk npm run photos`. The script reads the originals and generates WebP images under `public/images/portfolio/` plus the gallery index in `config/photos.json`. Each collection starts with its cover. The second and third business portraits supply the desktop and mobile hero images. The first Industrial photo supplies the Apex hero.

## Deploying to Hostinger

`deploy/update.sh` builds `release/update.zip` with the files changed since the last deployment. Upload and extract it, run the migrations at `/ops/deploy`, then record the deployment with `deploy/update.sh mark`. The full steps, including the first install, are in [AGENTS.md](AGENTS.md#deployment-hostinger-keep-this-section-when-regenerating-this-file). Node and Docker are only needed on the development machine.

## Studio administration

Open `/fffzzz/administration` after migrating. To provision the first administrator, set `ADMIN_SETUP_TOKEN` in the server's private `.env` to a separate random secret generated with `openssl rand -hex 32`. Refresh configuration caches and open the admin address over HTTPS. Enter that code, an unused email and a new password. The setup form is disabled once an administrator exists. Clear the token from the environment and refresh caches. No default account is included.

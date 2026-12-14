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

About and Contact save the enquiry before notifying the studio email, which defaults to `PORTFOLIO_EMAIL`. Set `MAIL_MAILER=smtp`, `MAIL_HOST`, `MAIL_PORT`, provider credentials and an authorized `MAIL_FROM_ADDRESS` for SMTP. With no SMTP host or URL, the enquiry uses the hosting provider's PHP `mail()` function. The legacy `MAIL_MAILER=log` setting also uses PHP mail for enquiries unless an SMTP URL is set. Use `MAIL_MAILER=array` for local testing without delivery. Delivery errors are reported to Laravel and the saved enquiry remains in MySQL. A configured SMTP server failure does not trigger a second send.

The repository includes ready-to-serve images. To change the selection, put the original files in the ignored `public/sample/` directory, edit `scripts/photos.json` and run `./dk npm run photos`. The script reads the originals and generates WebP images under `public/images/portfolio/` plus the gallery index in `config/photos.json`. Each collection starts with its cover. The second and third business portraits supply the desktop and mobile hero images. The first Industrial photo supplies the Apex hero.

## Public JSON API

All paths below start with `/api/v1`. Reads share a limit of 60 requests per minute per IP and return a `data` field. Drafts and empty galleries are excluded. Admin operations and enquiry records remain private.

| Method | Path | Response |
| --- | --- | --- |
| GET | `/galleries` | Categories in display order with covers and photo counts |
| GET | `/galleries/{id}` | One category with its website and photo feed URLs |
| GET | `/galleries/{id}/photos?page=1&per_page=24` | Ordered photos, pagination links and metadata. Page size ranges from 1 to 60 |
| GET | `/case-studies` | Published summaries, featured first |
| GET | `/case-studies/{slug}` | Story, hero, ordered photos and optional next project |
| GET | `/studio` | Public studio details, directions and clients |
| GET | `/services` | Service groups and their categories |
| POST | `/enquiries` | Confirmation message after saving, with HTTP 201 |

Send enquiries as `application/json` with `name`, `message`, and at least one of `email` or `phone`. Optional fields are `project_type` and `shoot_date` (YYYY-MM-DD, today or later in India). Use the request body for personal details. The contact form and API share five attempts per minute per IP. Invalid fields return 422, unsupported content types return 415, and rate limits return 429 with a `Retry-After` header. A 201 confirms storage even if the notification fails.

## Deploying to Hostinger

`deploy/update.sh` builds `release/update.zip` with the files changed since the last deployment. Upload and extract it, run the migrations at `/ops/deploy`, then record the deployment with `deploy/update.sh mark`. The full steps, including the first install, are in [AGENTS.md](AGENTS.md#deployment-hostinger-keep-this-section-when-regenerating-this-file). Node and Docker are only needed on the development machine.

## Studio administration

Open `/fffzzz/administration` after migrating. To provision the first administrator, set `ADMIN_SETUP_TOKEN` in the server's private `.env` to a separate random secret generated with `openssl rand -hex 32`. Refresh configuration caches and open the admin address over HTTPS. Enter that code, an unused email and a new password. The setup form is disabled once an administrator exists. Clear the token from the environment and refresh caches. No default account is included.

Open **Website** to edit the homepage, desktop and mobile hero images, statistics, biography, portrait, clients, service groups, contact details, hours and footer. Changes publish when you save each section. The contact email also receives new enquiries. Saved contact values take precedence over the environment defaults. Use `{count}` in a statistic value to display the current number of published collections. Image uploads are compressed independently of the galleries. **Restore original** brings back the bundled image after saving.

Under **Categories**, open a collection to edit its introduction. Leave the shorter mobile version empty to reuse the main text.

The gallery migration imports the bundled images by reference once. The dashboard edits MySQL collections, and the first image is the cover. New uploads require PHP GD with JPEG support. Back up `storage/app/private/gallery` together with MySQL. The editor prepares batches of up to six images and stores only resized JPEGs (1920px maximum) and previews (720px maximum). Unpublishing hides a collection and restricts its new uploads. Existing bundled files remain accessible at their original URLs. Use **Categories** to manage the display order. Each category corresponds to one collection.

Under **Case studies**, choose a category and select photographs in sequence. The first image is the cover. The study uses gallery captions and keeps its own image order. Uploads made here also enter the category immediately, including when the study is still a draft. Use a draft category to keep new uploads private. Only published studies in published categories appear publicly. Featuring a study links the category card to it and replaces the previous featured link. Delete or edit linked studies before removing their photos.

The case study migration imports Apex at `/case-study/apex-manufacturing` using the original Industrial photos. If that collection has been deleted, the migration skips the import. Changing a study’s URL slug changes its public address.

**Enquiries** lists messages from the booking form. Opening a message leaves its status unchanged. Marking a message replied records the status without sending an email. Restoring archived messages preserves their read and reply history.

After building the frontend and Docker image, run `scripts/test-admin.sh` with the project's Node version and Chrome available. This starts a temporary container on port 8104 with a disposable SQLite database and temporary upload storage. Laravel feature tests run against isolated MySQL via `./dk test`.

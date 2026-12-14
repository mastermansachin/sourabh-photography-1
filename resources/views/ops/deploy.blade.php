<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="robots" content="noindex, nofollow">
    <title>Deploy operations</title>
    <style>
        :root { --bg:#f5f6f7; --card:#fff; --ink:#142B35; --muted:#5d6b72; --line:#d9dee1; --accent:#142B35; --ok:#247C77; --bad:#B4553A; }
        @media (prefers-color-scheme: dark) { :root { --bg:#0f1719; --card:#172226; --ink:#e7eef0; --muted:#97a6ac; --line:#2c3a3f; --accent:#C39A61; --ok:#5fc0b8; --bad:#e08a70; } }
        * { box-sizing: border-box; }
        body { margin:0; background:var(--bg); color:var(--ink); font:15px/1.5 system-ui, -apple-system, Segoe UI, Roboto, sans-serif; }
        main { max-width: 760px; margin: 0 auto; padding: 24px 16px 48px; }
        h1 { font-size: 22px; margin: 0 0 4px; } p.sub { color: var(--muted); margin: 0 0 20px; }
        section { background: var(--card); border: 1px solid var(--line); border-radius: 12px; padding: 16px; margin-bottom: 16px; }
        label { display:block; font-weight:600; margin: 0 0 6px; }
        input[type=password], input[type=text] { width:100%; padding:10px 12px; border:1px solid var(--line); border-radius:8px; background:transparent; color:var(--ink); font:inherit; }
        .caps { display:grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 16px; }
        .cap img { display:block; width:100%; max-width:240px; height:auto; border-radius:8px; border:1px solid var(--line); margin-bottom:8px; background:#fff; }
        .row { display:flex; flex-wrap:wrap; gap:8px; margin-top: 8px; }
        button { padding:10px 14px; border-radius:8px; border:1px solid var(--accent); background:var(--accent); color:var(--card); font:inherit; font-weight:600; cursor:pointer; }
        button.ghost { background:transparent; color:var(--accent); }
        button:disabled { opacity:.5; cursor:not-allowed; }
        pre { white-space:pre-wrap; word-break:break-word; background:var(--bg); border:1px solid var(--line); border-radius:8px; padding:12px; margin:0; font-size:13px; max-height: 420px; overflow:auto; }
        .ok { color: var(--ok); } .bad { color: var(--bad); }
        small { color: var(--muted); }
    </style>
</head>
<body>
<main>
    <h1>Deploy operations</h1>
    <p class="sub">Runs database migrations that have not run yet on this server. Each request needs the deploy token, both captchas and, when enabled, the Turnstile check; captchas are single-use and reload after every request.</p>

    <section>
        <label for="token">Deploy token <small>(DEPLOY_TOKEN from .env)</small></label>
        <input id="token" type="password" autocomplete="off" spellcheck="false">
    </section>

    <section>
        <div class="caps" id="caps"><small>Loading captchas…</small></div>
        <div class="row"><button type="button" class="ghost" id="reload">New captchas</button></div>
    </section>

    <section>
        <div id="turnstile" data-sitekey="{{ $siteKey }}"></div>
        @unless($siteKey)<small class="bad">Reminder: Turnstile is off. To enable it, set TURNSTILE_SITE_KEY, TURNSTILE_SECRET_KEY and DEPLOY_REQUIRE_TURNSTILE=true in .env, then refresh the caches.</small>@endunless
    </section>

    <section>
        <div class="row">
            <button type="button" data-action="status" class="ghost">Check status</button>
            <button type="button" data-action="all">Run migrations + refresh caches</button>
            <button type="button" data-action="migrate" class="ghost">Migrations only</button>
            <button type="button" data-action="optimize" class="ghost">Refresh caches only</button>
        </div>
    </section>

    <section>
        <label>Result <span id="state"></span></label>
        <pre id="out">Nothing run yet.</pre>
    </section>
</main>
@if($siteKey)<script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" defer></script>@endif
<script src="/ops/deploy.js" defer></script>
</body>
</html>

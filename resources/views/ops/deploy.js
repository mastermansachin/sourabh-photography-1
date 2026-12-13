// Operator page for /ops/deploy (served by DeployController::script; kept out of the Vite bundle on purpose).
(function () {
  const $ = (id) => document.getElementById(id);
  const tsBox = $('turnstile');
  const siteKey = tsBox.dataset.sitekey || '';
  let tsWidget = null;
  let caps = [];

  function renderTurnstile() {
    if (!siteKey) return;
    if (!window.turnstile) { setTimeout(renderTurnstile, 200); return; }
    tsWidget = window.turnstile.render(tsBox, { sitekey: siteKey, action: 'ops-deploy' });
  }

  async function loadCaptchas() {
    $('caps').innerHTML = '<small>Loading captchas…</small>';
    const r = await fetch('/ops/api/challenge', { method: 'POST', headers: { Accept: 'application/json' } });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { $('caps').innerHTML = '<small class="bad">' + (j.message || 'Could not load captchas') + '</small>'; return; }
    caps = j.captchas;
    $('caps').innerHTML = '';
    caps.forEach((c) => {
      const d = document.createElement('div'); d.className = 'cap';
      const img = document.createElement('img'); img.src = c.image; img.alt = c.prompt; img.width = 240; img.height = 80;
      const l = document.createElement('label'); l.textContent = c.prompt; l.htmlFor = 'cap-' + c.kind;
      const i = document.createElement('input'); i.type = 'text'; i.id = 'cap-' + c.kind; i.autocomplete = 'off'; i.spellcheck = false;
      d.append(img, l, i); $('caps').append(d);
    });
  }

  function resetTurnstile() { if (tsWidget !== null && window.turnstile) window.turnstile.reset(tsWidget); }

  async function run(action) {
    const buttons = document.querySelectorAll('button');
    buttons.forEach((b) => (b.disabled = true));
    $('state').textContent = '— running ' + action + '…'; $('state').className = '';
    try {
      const body = {
        action,
        captchas: Object.fromEntries(caps.map((c) => [c.kind, { id: c.id, answer: $('cap-' + c.kind)?.value || '' }])),
        turnstile: tsWidget !== null && window.turnstile ? window.turnstile.getResponse(tsWidget) : null,
      };
      const r = await fetch('/ops/api/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-Deploy-Token': $('token').value },
        body: JSON.stringify(body),
      });
      const j = await r.json().catch(() => ({ message: 'HTTP ' + r.status }));
      $('state').textContent = r.ok && j.ok ? '— OK' : '— failed (HTTP ' + r.status + ')';
      $('state').className = r.ok && j.ok ? 'ok' : 'bad';
      $('out').textContent = JSON.stringify(j, null, 2);
    } catch (e) {
      $('state').textContent = '— network error'; $('state').className = 'bad';
      $('out').textContent = String(e);
    } finally {
      buttons.forEach((b) => (b.disabled = false));
      resetTurnstile();
      loadCaptchas(); // captchas are single-use
    }
  }

  document.querySelectorAll('button[data-action]').forEach((b) => b.addEventListener('click', () => run(b.dataset.action)));
  $('reload').addEventListener('click', loadCaptchas);
  loadCaptchas();
  renderTurnstile();
})();

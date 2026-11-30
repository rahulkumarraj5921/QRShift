const { escapeHtml } = require('./security');

function baseShell({ title, accent = '#0D9488', body }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)} — QRShift</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      min-height: 100vh;
      display: grid;
      place-items: center;
      padding: 24px;
      background: #F8F7F4;
      color: #141413;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    }
    .card {
      width: 100%;
      max-width: 420px;
      background: #FFFFFF;
      border: 1px solid #E6E4DD;
      border-radius: 20px;
      padding: 32px 28px;
      box-shadow: 0 12px 32px rgba(20, 20, 19, 0.06);
      text-align: center;
    }
    .badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 5px 12px;
      border-radius: 999px;
      font-size: 12px;
      font-weight: 600;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      background: color-mix(in srgb, ${escapeHtml(accent)} 12%, white);
      color: ${escapeHtml(accent)};
      margin-bottom: 16px;
    }
    h1 { font-size: 22px; line-height: 1.3; margin-bottom: 10px; }
    p { font-size: 14px; line-height: 1.6; color: #5C5B57; margin-bottom: 20px; }
    .pin-input {
      width: 100%;
      padding: 14px 16px;
      font-size: 18px;
      letter-spacing: 0.2em;
      text-align: center;
      border: 1.5px solid #DCD9D0;
      border-radius: 12px;
      outline: none;
      margin-bottom: 12px;
      transition: border-color 0.2s;
    }
    .pin-input:focus { border-color: ${escapeHtml(accent)}; }
    .btn {
      width: 100%;
      padding: 13px 18px;
      border: none;
      border-radius: 12px;
      background: ${escapeHtml(accent)};
      color: #FFFFFF;
      font-size: 15px;
      font-weight: 600;
      cursor: pointer;
    }
    .btn:hover { opacity: 0.92; }
    .error {
      background: #FEF2F2;
      color: #B91C1C;
      border: 1px solid #FECACA;
      padding: 10px 12px;
      border-radius: 10px;
      font-size: 13px;
      margin-bottom: 14px;
    }
    .brand {
      margin-top: 22px;
      font-size: 12px;
      color: #8C8A84;
    }
    .brand a { color: #141413; text-decoration: none; font-weight: 600; }
  </style>
</head>
<body>
  <main class="card">
    ${body}
    <div class="brand">Powered by <a href="/">QRShift</a> Dynamic QR</div>
  </main>
</body>
</html>`;
}

function renderStatusPage({ badge, title, message, accent = '#0D9488' }) {
  return baseShell({
    title,
    accent,
    body: `
      <div class="badge">${escapeHtml(badge)}</div>
      <h1>${escapeHtml(title)}</h1>
      <p>${escapeHtml(message)}</p>
    `,
  });
}

function renderPinGatePage({ slug, title, accent = '#0D9488', error = '' }) {
  const errHtml = error ? `<div class="error">${escapeHtml(error)}</div>` : '';
  return baseShell({
    title: 'PIN Protected QR',
    accent,
    body: `
      <div class="badge">Protected Link</div>
      <h1>${escapeHtml(title)}</h1>
      <p>Enter the access PIN provided by the QR code owner to continue to the destination.</p>
      ${errHtml}
      <form method="POST" action="/r/${encodeURIComponent(slug)}/unlock">
        <input
          class="pin-input"
          type="password"
          name="pin"
          placeholder="••••"
          autocomplete="off"
          required
          autofocus
        />
        <button class="btn" type="submit">Unlock &amp; Continue</button>
      </form>
    `,
  });
}

module.exports = { renderStatusPage, renderPinGatePage };

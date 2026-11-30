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
      background: #F7F6F2;
      color: #141413;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    }
    .card {
      width: 100%;
      max-width: 440px;
      background: #FFFFFF;
      border: 1px solid #E4E1D8;
      border-radius: 22px;
      padding: 34px 28px;
      box-shadow: 0 14px 36px rgba(20, 20, 19, 0.07);
      text-align: center;
      position: relative;
      overflow: hidden;
    }
    .top-stripe {
      position: absolute;
      top: 0; left: 0; right: 0;
      height: 6px;
      background: ${escapeHtml(accent)};
    }
    .badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 5px 12px;
      border-radius: 999px;
      font-size: 11.5px;
      font-weight: 700;
      letter-spacing: 0.05em;
      text-transform: uppercase;
      background: color-mix(in srgb, ${escapeHtml(accent)} 12%, white);
      color: ${escapeHtml(accent)};
      margin-bottom: 14px;
    }
    h1 { font-size: 23px; line-height: 1.28; margin-bottom: 10px; }
    p { font-size: 14px; line-height: 1.6; color: #5C5B57; margin-bottom: 22px; }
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
    .bio-links {
      display: flex;
      flex-direction: column;
      gap: 11px;
      margin-top: 8px;
    }
    .bio-btn {
      display: flex;
      align-items: center;
      justify-content: space-between;
      width: 100%;
      padding: 14px 18px;
      border-radius: 13px;
      border: 1.5px solid #E4E1D8;
      background: #FCFBF9;
      color: #141413;
      text-decoration: none;
      font-size: 15px;
      font-weight: 600;
      transition: transform 0.14s ease, border-color 0.15s ease, background 0.15s ease;
    }
    .bio-btn:hover {
      border-color: ${escapeHtml(accent)};
      background: #FFFFFF;
      transform: translateY(-1px);
    }
    .bio-arrow { color: ${escapeHtml(accent)}; font-weight: 700; }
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
      margin-top: 24px;
      font-size: 12px;
      color: #8C8A84;
    }
    .brand a { color: #141413; text-decoration: none; font-weight: 600; }
  </style>
</head>
<body>
  <main class="card">
    <div class="top-stripe"></div>
    ${body}
    <div class="brand">Powered by <a href="/">QRShift</a> Pro Dynamic QR</div>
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
      <p>Enter the access PIN provided by the QR code owner to continue.</p>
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

function renderBioPage({ title, subtitle, category, links, accent = '#0D9488' }) {
  const linkButtons = (links || [])
    .map(
      (item) => `<a class="bio-btn" href="${escapeHtml(item.url)}" target="_blank" rel="noopener">
        <span>${escapeHtml(item.label)}</span>
        <span class="bio-arrow">&rarr;</span>
      </a>`
    )
    .join('');

  return baseShell({
    title,
    accent,
    body: `
      <div class="badge">${escapeHtml(category || 'Links')}</div>
      <h1>${escapeHtml(title)}</h1>
      ${subtitle ? `<p>${escapeHtml(subtitle)}</p>` : '<div style="height:10px"></div>'}
      <div class="bio-links">
        ${linkButtons || '<p>No links configured yet.</p>'}
      </div>
    `,
  });
}

module.exports = { renderStatusPage, renderPinGatePage, renderBioPage };

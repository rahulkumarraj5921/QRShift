const { escapeHtml, sanitizeCustomCss } = require('./security');

function baseShell({ title, accent = '#0D9488', extraCss = '', extraHead = '', body }) {
  const safeCss = sanitizeCustomCss(extraCss || '');
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
  <title>${escapeHtml(title)} — QRShift</title>
  ${extraHead}
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      min-height: 100vh;
      display: grid;
      place-items: center;
      padding: 20px;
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
      padding: 30px 24px;
      box-shadow: 0 14px 36px rgba(20, 20, 19, 0.07);
      text-align: center;
      position: relative;
      overflow: hidden;
    }
    .top-stripe { position: absolute; top: 0; left: 0; right: 0; height: 6px; background: ${escapeHtml(accent)}; }
    .badge {
      display: inline-flex; align-items: center; gap: 6px;
      padding: 5px 12px; border-radius: 999px; font-size: 11.5px; font-weight: 700;
      letter-spacing: 0.05em; text-transform: uppercase;
      background: color-mix(in srgb, ${escapeHtml(accent)} 12%, white);
      color: ${escapeHtml(accent)}; margin-bottom: 14px;
    }
    h1 { font-size: 22px; line-height: 1.28; margin-bottom: 8px; }
    p { font-size: 14px; line-height: 1.6; color: #5C5B57; margin-bottom: 20px; }
    .pin-input, .f-input {
      width: 100%; padding: 12px 14px; font-size: 16px;
      border: 1.5px solid #DCD9D0; border-radius: 11px; outline: none; margin-bottom: 12px;
      font-family: inherit;
    }
    .pin-input { font-size: 18px; letter-spacing: 0.2em; text-align: center; }
    .pin-input:focus, .f-input:focus { border-color: ${escapeHtml(accent)}; }
    .f-label { display: block; text-align: left; font-size: 12px; font-weight: 600; color: #3F3E3B; margin-bottom: 5px; }
    .btn {
      display: inline-block; width: 100%; padding: 13px 18px; border: none; border-radius: 12px;
      background: ${escapeHtml(accent)}; color: #FFFFFF; font-size: 15px; font-weight: 600;
      text-decoration: none; cursor: pointer;
    }
    .btn:hover { opacity: 0.92; }
    .bio-links { display: flex; flex-direction: column; gap: 10px; margin-top: 8px; }
    .bio-btn {
      display: flex; align-items: center; justify-content: space-between; width: 100%;
      padding: 13px 16px; border-radius: 13px; border: 1.5px solid #E4E1D8;
      background: #FCFBF9; color: #141413; text-decoration: none; font-size: 14.5px; font-weight: 600;
    }
    .bio-btn:hover { border-color: ${escapeHtml(accent)}; background: #FFFFFF; }
    .bio-arrow { color: ${escapeHtml(accent)}; font-weight: 700; }
    .vcard-list { text-align: left; display: flex; flex-direction: column; gap: 10px; margin: 18px 0 22px; }
    .vcard-item { padding: 10px 14px; border-radius: 11px; background: #FAF9F5; border: 1px solid #ECEAE2; font-size: 13.5px; word-break: break-word; }
    .vcard-item span { display: block; font-size: 11px; color: #8C8A83; text-transform: uppercase; font-weight: 600; }
    .vcard-item a { color: #141413; text-decoration: none; font-weight: 600; }
    .error { background: #FEF2F2; color: #B91C1C; border: 1px solid #FECACA; padding: 10px 12px; border-radius: 10px; font-size: 13px; margin-bottom: 14px; }
    .countdown { font-size: 12.5px; color: #8C8A83; margin-top: 12px; }
    ${safeCss}
  </style>
</head>
<body>
  <main class="card">
    <div class="top-stripe"></div>
    ${body}
  </main>
</body>
</html>`;
}

function renderStatusPage({ badge, title, message, accent = '#0D9488' }) {
  return baseShell({
    title,
    accent,
    body: `<div class="badge">${escapeHtml(badge)}</div><h1>${escapeHtml(title)}</h1><p>${escapeHtml(message)}</p>`,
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
        <input class="pin-input" type="password" name="pin" placeholder="••••" autocomplete="off" required autofocus />
        <button class="btn" type="submit">Unlock &amp; Continue</button>
      </form>
    `,
  });
}

function renderBioPage({ title, subtitle, category, links, customCss = '', accent = '#0D9488' }) {
  const linkButtons = (links || [])
    .map(
      (item) => `<a class="bio-btn" href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer">
        <span>${escapeHtml(item.label)}</span>
        <span class="bio-arrow">&rarr;</span>
      </a>`
    )
    .join('');

  return baseShell({
    title,
    accent,
    extraCss: customCss,
    body: `
      <div class="badge">${escapeHtml(category || 'Links')}</div>
      <h1>${escapeHtml(title)}</h1>
      ${subtitle ? `<p>${escapeHtml(subtitle)}</p>` : '<div style="height:10px"></div>'}
      <div class="bio-links">${linkButtons || '<p>No links configured yet.</p>'}</div>
    `,
  });
}

function renderVcardPage({ slug, vcard = {}, accent = '#0D9488', unlockToken = '' }) {
  const rows = [];
  if (vcard.phone) rows.push(`<div class="vcard-item"><span>Phone</span><a href="tel:${escapeHtml(vcard.phone)}">${escapeHtml(vcard.phone)}</a></div>`);
  if (vcard.email) rows.push(`<div class="vcard-item"><span>Email</span><a href="mailto:${escapeHtml(vcard.email)}">${escapeHtml(vcard.email)}</a></div>`);
  if (vcard.website) rows.push(`<div class="vcard-item"><span>Website</span><a href="${escapeHtml(vcard.website)}" target="_blank" rel="noopener noreferrer">${escapeHtml(vcard.website)}</a></div>`);
  if (vcard.address) rows.push(`<div class="vcard-item"><span>Location</span><div>${escapeHtml(vcard.address)}</div></div>`);

  const vcfHref = unlockToken
    ? `/r/${encodeURIComponent(slug)}/vcard.vcf?t=${encodeURIComponent(unlockToken)}`
    : `/r/${encodeURIComponent(slug)}/vcard.vcf`;

  return baseShell({
    title: vcard.fullName || 'Digital Business Card',
    accent,
    body: `
      <div class="badge">Digital Business Card</div>
      <h1>${escapeHtml(vcard.fullName || 'Contact')}</h1>
      <p>${escapeHtml([vcard.role, vcard.company].filter(Boolean).join(' · '))}</p>
      <div class="vcard-list">${rows.join('')}</div>
      <a class="btn" href="${vcfHref}">Save Contact (.vcf)</a>
    `,
  });
}

function renderFormPage({ slug, title, formConfig = {}, accent = '#0D9488', error = '', unlockToken = '' }) {
  const errHtml = error ? `<div class="error">${escapeHtml(error)}</div>` : '';
  const tokenInput = unlockToken ? `<input type="hidden" name="unlockToken" value="${escapeHtml(unlockToken)}" />` : '';
  const phoneField = formConfig.askPhone !== false
    ? `<label class="f-label">Phone Number</label><input class="f-input" type="tel" name="phone" placeholder="+91 98765 43210" maxlength="40" />`
    : '';
  const emailField = formConfig.askEmail !== false
    ? `<label class="f-label">Email Address</label><input class="f-input" type="email" name="email" placeholder="you@example.com" maxlength="120" />`
    : '';
  const msgLabel = formConfig.customFieldLabel || 'Message / Query';

  return baseShell({
    title,
    accent,
    body: `
      <div class="badge">Quick Form</div>
      <h1>${escapeHtml(title)}</h1>
      ${formConfig.subtitle ? `<p>${escapeHtml(formConfig.subtitle)}</p>` : '<div style="height:8px"></div>'}
      ${errHtml}
      <form method="POST" action="/r/${encodeURIComponent(slug)}/submit">
        ${tokenInput}
        <label class="f-label">Full Name *</label>
        <input class="f-input" type="text" name="name" placeholder="Enter your name" required maxlength="100" />
        ${phoneField}
        ${emailField}
        <label class="f-label">${escapeHtml(msgLabel)}</label>
        <textarea class="f-input" name="message" rows="3" placeholder="Type here…" maxlength="500"></textarea>
        <button class="btn" type="submit">Submit Response</button>
      </form>
    `,
  });
}

function buildPixelHead(ga4Id = '', metaPixelId = '') {
  const safeGa4 = /^[A-Za-z0-9-]+$/.test(ga4Id) ? ga4Id : '';
  const safeMeta = /^\d+$/.test(metaPixelId) ? metaPixelId : '';
  let head = '';
  if (safeGa4) {
    head += `<script async src="https://www.googletagmanager.com/gtag/js?id=${safeGa4}"></script><script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${safeGa4}');</script>`;
  }
  if (safeMeta) {
    head += `<script>!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${safeMeta}');fbq('track','PageView');</script>`;
  }
  return head;
}

function renderSplashPage({ targetUrl, headline, message, delaySec = 3, accent = '#0D9488', ga4Id = '', metaPixelId = '' }) {
  const sec = Math.min(10, Math.max(1, Number(delaySec) || 3));
  return baseShell({
    title: headline || 'Redirecting',
    accent,
    extraHead: buildPixelHead(ga4Id, metaPixelId),
    body: `
      <div class="badge">Notice</div>
      <h1>${escapeHtml(headline || 'Almost There')}</h1>
      <p>${escapeHtml(message || 'You are being redirected to the destination link.')}</p>
      <a class="btn" href="${escapeHtml(targetUrl)}" rel="noopener noreferrer">Continue Now &rarr;</a>
      <div class="countdown">Redirecting automatically in <strong id="cd">${sec}</strong>s…</div>
      <script>
        (function(){
          var s = ${sec};
          var el = document.getElementById('cd');
          var t = setInterval(function(){
            s--;
            if (el) el.textContent = Math.max(0, s);
            if (s <= 0) { clearInterval(t); window.location.replace(${JSON.stringify(targetUrl)}); }
          }, 1000);
        })();
      </script>
    `,
  });
}

function renderPixelRedirectPage({ targetUrl, ga4Id = '', metaPixelId = '' }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
  <title>Redirecting…</title>
  ${buildPixelHead(ga4Id, metaPixelId)}
  <meta http-equiv="refresh" content="1;url=${escapeHtml(targetUrl)}" />
  <style>body{display:grid;place-items:center;min-height:100vh;font-family:sans-serif;background:#F7F6F2;color:#5C5B57;}</style>
</head>
<body>
  <p>Redirecting…</p>
  <script>setTimeout(function(){window.location.replace(${JSON.stringify(targetUrl)});}, 450);</script>
</body>
</html>`;
}

module.exports = {
  renderStatusPage,
  renderPinGatePage,
  renderBioPage,
  renderVcardPage,
  renderFormPage,
  renderSplashPage,
  renderPixelRedirectPage,
};

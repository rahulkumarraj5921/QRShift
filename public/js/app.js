(() => {
  const PRESETS = [
    { name: 'Midnight Ink', fg: '#141413', bg: '#FFFFFF', accent: '#0D9488' },
    { name: 'Forest Mint', fg: '#064E3B', bg: '#ECFDF5', accent: '#059669' },
    { name: 'Royal Indigo', fg: '#1E1B4B', bg: '#FFFFFF', accent: '#4F46E5' },
    { name: 'Sunset Terracotta', fg: '#7C2D12', bg: '#FFF7ED', accent: '#EA580C' },
    { name: 'Gold Noir', fg: '#18181B', bg: '#FEFCE8', accent: '#CA8A04' },
  ];

  const state = {
    baseUrl: window.location.origin,
    items: [],
    authEnabled: false,
    authenticated: true,
    activeType: 'url',
    previewTimer: null,
  };

  const $ = (id) => document.getElementById(id);

  const authModal = $('authModal');
  const authForm = $('authForm');
  const authError = $('authError');
  const passcodeInput = $('passcodeInput');
  const logoutBtn = $('logoutBtn');
  const dbStatus = $('dbStatus');
  const toastEl = $('toast');

  const qrForm = $('qrForm');
  const editIdInput = $('editId');
  const qrModeInput = $('qrModeInput');
  const formModeBadge = $('formModeBadge');
  const formHeading = $('formHeading');
  const cancelEditBtn = $('cancelEditBtn');
  const submitBtn = $('submitBtn');
  const slugFieldWrapper = $('slugFieldWrapper');
  const removePinRow = $('removePinRow');
  const removePinCheckbox = $('removePinCheckbox');

  const typeTabs = $('typeTabs');
  const whatsappHelper = $('whatsappHelper');
  const upiHelper = $('upiHelper');
  const targetUrlWrapper = $('targetUrlWrapper');
  const bioBuilderWrapper = $('bioBuilderWrapper');
  const bioSubtitleInput = $('bioSubtitleInput');
  const bioLinksList = $('bioLinksList');

  const waPhoneInput = $('waPhoneInput');
  const waMsgInput = $('waMsgInput');
  const upiIdInput = $('upiIdInput');
  const upiNameInput = $('upiNameInput');
  const upiAmountInput = $('upiAmountInput');

  const titleInput = $('titleInput');
  const categoryInput = $('categoryInput');
  const targetUrlInput = $('targetUrlInput');
  const slugInput = $('slugInput');
  const slugPrefix = $('slugPrefix');
  const androidUrlInput = $('androidUrlInput');
  const iosUrlInput = $('iosUrlInput');
  const abTestUrlInput = $('abTestUrlInput');
  const abSplitInput = $('abSplitInput');
  const startsAtInput = $('startsAtInput');
  const expiresAtInput = $('expiresAtInput');
  const fallbackUrlInput = $('fallbackUrlInput');
  const maxScansInput = $('maxScansInput');
  const pinInput = $('pinInput');
  const utmSourceInput = $('utmSourceInput');
  const utmMediumInput = $('utmMediumInput');
  const utmCampaignInput = $('utmCampaignInput');
  const fgColorInput = $('fgColorInput');
  const bgColorInput = $('bgColorInput');
  const accentColorInput = $('accentColorInput');
  const logoTextInput = $('logoTextInput');
  const ctaTextInput = $('ctaTextInput');

  const previewTitle = $('previewTitle');
  const previewQrContainer = $('previewQrContainer');
  const previewLogoBadge = $('previewLogoBadge');
  const previewCta = $('previewCta');
  const previewShortUrl = $('previewShortUrl');
  const previewAccentBar = $('previewAccentBar');
  const previewFeatureTag = $('previewFeatureTag');

  const qrGrid = $('qrGrid');
  const searchInput = $('searchInput');
  const filterCategory = $('filterCategory');

  const analyticsModal = $('analyticsModal');
  const analyticsTitle = $('analyticsTitle');
  const analyticsBody = $('analyticsBody');
  const closeAnalyticsBtn = $('closeAnalyticsBtn');

  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.remove('hidden');
    clearTimeout(toastEl._timer);
    toastEl._timer = setTimeout(() => toastEl.classList.add('hidden'), 2800);
  }

  function escapeHtml(str = '') {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  async function apiFetch(url, options = {}) {
    const res = await fetch(url, {
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
      ...options,
    });
    const data = await res.json().catch(() => ({}));
    if (res.status === 401) {
      showAuthModal();
      throw new Error(data.error || 'Authentication required');
    }
    if (!res.ok) throw new Error(data.error || 'Request failed');
    return data;
  }

  function showAuthModal() {
    authModal.classList.remove('hidden');
    passcodeInput.focus();
  }

  function hideAuthModal() {
    authModal.classList.add('hidden');
    authError.classList.add('hidden');
    passcodeInput.value = '';
  }

  // --- Bio Links Builder ---
  function addBioRow(label = '', url = '') {
    if (bioLinksList.children.length >= 6) {
      showToast('Maximum 6 links allowed on Bio Page.');
      return;
    }
    const row = document.createElement('div');
    row.className = 'bio-row';
    row.innerHTML = `
      <input type="text" class="bio-label" placeholder="Button label (e.g. YouTube)" value="${escapeHtml(label)}" maxlength="50" />
      <input type="text" class="bio-url" placeholder="https://..." value="${escapeHtml(url)}" />
      <button type="button" class="btn btn-danger-ghost btn-sm bio-remove">&times;</button>
    `;
    row.querySelector('.bio-remove').addEventListener('click', () => row.remove());
    bioLinksList.appendChild(row);
  }

  function collectBioLinks() {
    return Array.from(bioLinksList.querySelectorAll('.bio-row'))
      .map((row) => ({
        label: row.querySelector('.bio-label').value.trim(),
        url: row.querySelector('.bio-url').value.trim(),
      }))
      .filter((x) => x.label && x.url);
  }

  // --- Type Tabs Switching ---
  function setActiveType(type) {
    state.activeType = type;
    typeTabs.querySelectorAll('.type-tab').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.type === type);
    });

    whatsappHelper.classList.toggle('hidden', type !== 'whatsapp');
    upiHelper.classList.toggle('hidden', type !== 'upi');
    bioBuilderWrapper.classList.toggle('hidden', type !== 'biolinks');
    targetUrlWrapper.classList.toggle('hidden', type === 'biolinks');

    if (type === 'biolinks') {
      qrModeInput.value = 'biolinks';
      if (!bioLinksList.children.length) {
        addBioRow('Official Website', 'https://');
        addBioRow('WhatsApp Us', 'https://wa.me/');
      }
    } else {
      qrModeInput.value = 'redirect';
    }
    updatePreviewMeta();
  }

  function syncWhatsappUrl() {
    const phone = waPhoneInput.value.replace(/[^\d]/g, '');
    if (!phone) return;
    const msg = waMsgInput.value.trim();
    targetUrlInput.value = msg
      ? `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`
      : `https://wa.me/${phone}`;
  }

  function syncUpiUrl() {
    const pa = upiIdInput.value.trim();
    if (!pa) return;
    const pn = upiNameInput.value.trim() || 'Merchant';
    const am = upiAmountInput.value.trim();
    let url = `upi://pay?pa=${encodeURIComponent(pa)}&pn=${encodeURIComponent(pn)}&cu=INR`;
    if (am) url += `&am=${encodeURIComponent(am)}`;
    targetUrlInput.value = url;
  }

  function renderPresets() {
    const row = $('presetRow');
    row.innerHTML = '';
    PRESETS.forEach((p) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'preset-swatch';
      btn.title = p.name;
      btn.style.background = `linear-gradient(135deg, ${p.fg} 50%, ${p.accent} 50%)`;
      btn.addEventListener('click', () => {
        fgColorInput.value = p.fg;
        bgColorInput.value = p.bg;
        accentColorInput.value = p.accent;
        schedulePreview();
      });
      row.appendChild(btn);
    });
  }

  function updatePreviewMeta() {
    const title = titleInput.value.trim() || 'Your Dynamic QR';
    const slug = slugInput.value.trim() || 'auto-slug';
    const accent = accentColorInput.value || '#0D9488';
    const cta = ctaTextInput.value.trim() || 'SCAN ME';
    const logo = logoTextInput.value.trim();

    previewTitle.textContent = title;
    previewCta.textContent = cta;
    previewCta.style.background = accent;
    previewAccentBar.style.background = accent;
    previewShortUrl.textContent = `${state.baseUrl}/r/${slug}`;

    if (logo) {
      previewLogoBadge.textContent = logo;
      previewLogoBadge.style.borderColor = accent;
      previewLogoBadge.classList.remove('hidden');
    } else {
      previewLogoBadge.classList.add('hidden');
    }

    const tags = [qrModeInput.value === 'biolinks' ? 'Bio Page' : 'Dynamic'];
    if (pinInput.value.trim()) tags.push('PIN');
    if (abTestUrlInput.value.trim()) tags.push('A/B');
    if (androidUrlInput.value.trim() || iosUrlInput.value.trim()) tags.push('OS');
    previewFeatureTag.textContent = tags.join(' · ');
  }

  async function refreshPreviewQr() {
    updatePreviewMeta();
    const slug = slugInput.value.trim() || 'preview-link';
    const text = `${state.baseUrl}/r/${slug}`;
    const fg = encodeURIComponent(fgColorInput.value);
    const bg = encodeURIComponent(bgColorInput.value);

    try {
      const res = await fetch(`/api/preview?text=${encodeURIComponent(text)}&fg=${fg}&bg=${bg}`);
      if (res.ok) {
        previewQrContainer.innerHTML = await res.text();
      }
    } catch {
      // ignore transient error
    }
  }

  function schedulePreview() {
    updatePreviewMeta();
    clearTimeout(state.previewTimer);
    state.previewTimer = setTimeout(refreshPreviewQr, 220);
  }

  function resetForm() {
    editIdInput.value = '';
    qrForm.reset();
    bioLinksList.innerHTML = '';
    setActiveType('url');
    fgColorInput.value = '#141413';
    bgColorInput.value = '#FFFFFF';
    accentColorInput.value = '#0D9488';
    logoTextInput.value = '';
    ctaTextInput.value = 'SCAN ME';
    abSplitInput.value = '50';
    formModeBadge.textContent = 'Create New';
    formHeading.textContent = 'Design a Dynamic QR';
    submitBtn.textContent = 'Generate Dynamic QR';
    cancelEditBtn.classList.add('hidden');
    slugFieldWrapper.classList.remove('hidden');
    removePinRow.classList.add('hidden');
    removePinCheckbox.checked = false;
    refreshPreviewQr();
  }

  function populateEditForm(item) {
    editIdInput.value = item.id;
    titleInput.value = item.title;
    categoryInput.value = item.category || 'General';
    slugInput.value = item.slug;

    bioLinksList.innerHTML = '';
    if (item.qrMode === 'biolinks') {
      setActiveType('biolinks');
      bioSubtitleInput.value = item.bioSubtitle || '';
      (item.bioLinks || []).forEach((b) => addBioRow(b.label, b.url));
    } else {
      setActiveType('url');
      targetUrlInput.value = item.targetUrl || '';
    }

    androidUrlInput.value = item.androidUrl || '';
    iosUrlInput.value = item.iosUrl || '';
    abTestUrlInput.value = item.abTestUrl || '';
    abSplitInput.value = item.abSplitPercent || 50;
    startsAtInput.value = item.startsAt ? new Date(item.startsAt).toISOString().slice(0, 16) : '';
    expiresAtInput.value = item.expiresAt ? new Date(item.expiresAt).toISOString().slice(0, 16) : '';
    fallbackUrlInput.value = item.fallbackUrl || '';
    maxScansInput.value = item.maxScans || '';
    utmSourceInput.value = item.utm?.source || '';
    utmMediumInput.value = item.utm?.medium || '';
    utmCampaignInput.value = item.utm?.campaign || '';
    pinInput.value = '';

    fgColorInput.value = item.style?.fgColor || '#141413';
    bgColorInput.value = item.style?.bgColor || '#FFFFFF';
    accentColorInput.value = item.style?.accentColor || '#0D9488';
    logoTextInput.value = item.style?.logoText || '';
    ctaTextInput.value = item.style?.ctaText || 'SCAN ME';

    formModeBadge.textContent = `Editing /r/${item.slug}`;
    formHeading.textContent = 'Update Destination & Rules';
    submitBtn.textContent = 'Save Dynamic Changes';
    cancelEditBtn.classList.remove('hidden');
    slugFieldWrapper.classList.add('hidden');
    removePinRow.classList.toggle('hidden', !item.hasPin);
    removePinCheckbox.checked = false;

    refreshPreviewQr();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function downloadBrandedPoster(item) {
    try {
      showToast('Rendering high-res print card…');
      const res = await fetch(`/api/qrs/${item.id}/image?format=svg`);
      if (!res.ok) throw new Error('Could not load QR SVG');
      const svgText = await res.text();

      const canvas = document.createElement('canvas');
      canvas.width = 900;
      canvas.height = 1160;
      const ctx = canvas.getContext('2d');

      const accent = item.style?.accentColor || '#0D9488';
      const cta = (item.style?.ctaText || 'SCAN ME').toUpperCase();
      const logoText = (item.style?.logoText || '').trim();

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.fillStyle = accent;
      ctx.fillRect(0, 0, canvas.width, 28);

      ctx.strokeStyle = '#E4E1D8';
      ctx.lineWidth = 4;
      ctx.strokeRect(2, 2, canvas.width - 4, canvas.height - 4);

      ctx.fillStyle = '#141413';
      ctx.font = '700 44px "Space Grotesk", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(item.title.slice(0, 32), canvas.width / 2, 128);

      const svgBlob = new Blob([svgText], { type: 'image/svg+xml;charset=utf-8' });
      const svgUrl = URL.createObjectURL(svgBlob);
      const img = new Image();
      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = reject;
        img.src = svgUrl;
      });
      ctx.drawImage(img, 140, 185, 620, 620);
      URL.revokeObjectURL(svgUrl);

      // Center Logo Badge Overlay on Canvas
      if (logoText) {
        const bx = canvas.width / 2;
        const by = 185 + 310;
        const bw = Math.max(120, logoText.length * 28 + 44);
        const bh = 110;
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.roundRect(bx - bw / 2, by - bh / 2, bw, bh, 24);
        ctx.fill();
        ctx.strokeStyle = accent;
        ctx.lineWidth = 8;
        ctx.stroke();

        ctx.fillStyle = '#141413';
        ctx.font = '700 44px "Space Grotesk", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(logoText, bx, by + 2);
        ctx.textBaseline = 'alphabetic';
      }

      // CTA Pill
      const pillW = 380;
      const pillH = 74;
      const pillX = (canvas.width - pillW) / 2;
      const pillY = 865;
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.roundRect(pillX, pillY, pillW, pillH, 37);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 30px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(cta, canvas.width / 2, pillY + 48);

      ctx.fillStyle = '#6B6A65';
      ctx.font = '500 24px "JetBrains Mono", monospace';
      ctx.fillText(item.shortUrl, canvas.width / 2, 1020);

      ctx.fillStyle = '#A09E97';
      ctx.font = '500 20px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('Dynamic QR · Powered by QRShift Pro', canvas.width / 2, 1090);

      const link = document.createElement('a');
      link.download = `qrshift-card-${item.slug}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
      showToast('Branded print card downloaded!');
    } catch (err) {
      showToast(err.message || 'Failed to export card');
    }
  }

  function openAnalytics(item) {
    analyticsTitle.textContent = item.title;

    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400_000);
      const key = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString(undefined, { weekday: 'short' });
      const count = Number(item.dailyStats?.[key] || 0);
      days.push({ key, label, count });
    }
    const maxDay = Math.max(1, ...days.map((d) => d.count));

    const devices = {};
    const locations = {};
    const topIps = {};
    (item.recentScans || []).forEach((s) => {
      devices[s.device || 'Other'] = (devices[s.device || 'Other'] || 0) + 1;
      const loc = [s.city, s.country].filter(Boolean).join(', ') || 'Unknown';
      locations[loc] = (locations[loc] || 0) + 1;
      const ip = s.ip || 'Unknown';
      topIps[ip] = (topIps[ip] || 0) + 1;
    });

    const renderPills = (obj, max = 6) => {
      const entries = Object.entries(obj);
      if (!entries.length) return '<span class="muted">No data yet</span>';
      return entries
        .sort((a, b) => b[1] - a[1])
        .slice(0, max)
        .map(([k, v]) => `<span class="mini-badge">${escapeHtml(k)}: <strong>${v}</strong></span>`)
        .join('');
    };

    const recentRows = (item.recentScans || [])
      .slice()
      .reverse()
      .slice(0, 30)
      .map((s) => {
        const loc = [s.city, s.country].filter(Boolean).join(', ') || '—';
        return `<tr>
          <td>${new Date(s.timestamp).toLocaleString()}</td>
          <td class="ip-cell">${escapeHtml(s.ip || 'Unknown')}</td>
          <td>${escapeHtml(loc)}</td>
          <td>${escapeHtml(s.device)} · ${escapeHtml(s.os)} (${escapeHtml(s.browser)})</td>
          <td><span class="mini-badge">${escapeHtml(s.routedTo || 'default')}</span></td>
        </tr>`;
      })
      .join('');

    analyticsBody.innerHTML = `
      <div class="analytics-toolbar">
        <a class="btn btn-accent btn-sm" href="/api/qrs/${item.id}/export.csv" download>Download CSV (with IPs)</a>
        <button type="button" class="btn btn-danger-ghost btn-sm" id="resetStatsBtn">Reset Analytics</button>
      </div>

      <div class="analytics-kpis">
        <div class="analytics-kpi">
          <span>Total Scans</span>
          <strong>${item.scanCount}</strong>
        </div>
        <div class="analytics-kpi">
          <span>Unique Scanners (IPs)</span>
          <strong>${item.uniqueScans || 0}</strong>
        </div>
        <div class="analytics-kpi">
          <span>Status</span>
          <strong>${item.isActive ? 'Active' : 'Paused'}</strong>
        </div>
        <div class="analytics-kpi">
          <span>Last Scanned</span>
          <strong style="font-size:13.5px">${item.lastScannedAt ? new Date(item.lastScannedAt).toLocaleDateString() : 'Never'}</strong>
        </div>
      </div>

      <div class="chart-box">
        <h3>Last 7 Days Scan Activity</h3>
        <div class="bar-chart">
          ${days
            .map(
              (d) => `<div class="bar-col">
                <span class="bar-count">${d.count}</span>
                <div class="bar-fill" style="height:${Math.max(6, Math.round((d.count / maxDay) * 76))}px"></div>
                <span class="bar-day">${d.label}</span>
              </div>`
            )
            .join('')}
        </div>
      </div>

      <div class="breakdown-grid">
        <div class="chart-box" style="margin:0">
          <h3>Top Scanner IPs</h3>
          <div class="pill-list">${renderPills(topIps, 5)}</div>
        </div>
        <div class="chart-box" style="margin:0">
          <h3>Locations (City, Country)</h3>
          <div class="pill-list">${renderPills(locations, 5)}</div>
        </div>
        <div class="chart-box" style="margin:0">
          <h3>Devices</h3>
          <div class="pill-list">${renderPills(devices, 5)}</div>
        </div>
      </div>

      <div class="chart-box">
        <h3>Scanner IP &amp; Activity Log (Latest 30)</h3>
        ${
          recentRows
            ? `<div class="table-scroll">
                <table class="scan-log-table">
                  <thead>
                    <tr><th>Time</th><th>IP Address</th><th>Location</th><th>Device / OS</th><th>Route</th></tr>
                  </thead>
                  <tbody>${recentRows}</tbody>
                </table>
              </div>`
            : '<p class="muted" style="margin:0">Scan this QR code from any phone or browser to see live IP addresses &amp; locations here.</p>'
        }
      </div>
    `;

    $('resetStatsBtn').addEventListener('click', async () => {
      if (!confirm('Reset all scan counts and IP logs for this QR code?')) return;
      try {
        await apiFetch(`/api/qrs/${item.id}/reset-stats`, { method: 'POST' });
        analyticsModal.classList.add('hidden');
        showToast('Analytics reset!');
        await loadQrs();
      } catch (err) {
        showToast(err.message);
      }
    });

    analyticsModal.classList.remove('hidden');
  }

  function renderLibrary() {
    if (!state.items.length) {
      qrGrid.innerHTML = `<div class="empty-state">No dynamic QR codes yet. Create your first one in the Studio above!</div>`;
      return;
    }

    qrGrid.innerHTML = state.items
      .map((item) => {
        const hasOsRouting = Boolean(item.iosUrl || item.androidUrl);
        const destPreview =
          item.qrMode === 'biolinks'
            ? `Bio Page (${(item.bioLinks || []).length} links)`
            : item.targetUrl;

        return `
        <article class="qr-card ${item.isActive ? '' : 'paused'}" data-id="${item.id}">
          <div class="qr-card-top">
            <div class="qr-thumb">
              <img src="/api/qrs/${item.id}/image?format=svg" alt="QR for ${escapeHtml(item.title)}" loading="lazy" />
            </div>
            <div class="qr-meta">
              <div class="qr-badges">
                <span class="mini-badge ${item.isActive ? 'active' : 'paused'}">${item.isActive ? 'Active' : 'Paused'}</span>
                <span class="mini-badge">${escapeHtml(item.category)}</span>
                ${item.qrMode === 'biolinks' ? '<span class="mini-badge pro">Bio Page</span>' : ''}
                ${item.hasPin ? '<span class="mini-badge pin">PIN</span>' : ''}
                ${item.abTestUrl ? '<span class="mini-badge pro">A/B Test</span>' : ''}
                ${hasOsRouting ? '<span class="mini-badge">OS Route</span>' : ''}
              </div>
              <h3 class="qr-card-title" title="${escapeHtml(item.title)}">${escapeHtml(item.title)}</h3>
              <div class="qr-short-row">
                <a class="qr-short-link" href="${escapeHtml(item.shortUrl)}" target="_blank" rel="noopener">${escapeHtml(item.shortUrl)}</a>
              </div>
              <div class="qr-target" title="${escapeHtml(destPreview)}">&rarr; ${escapeHtml(destPreview)}</div>
            </div>
          </div>

          <div class="qr-stats-bar">
            <span><strong>${item.scanCount}</strong> scans · <strong>${item.uniqueScans || 0}</strong> unique IPs</span>
            <button type="button" class="btn btn-ghost btn-sm" data-action="copy">Copy</button>
          </div>

          <div class="qr-actions">
            <button type="button" class="btn btn-primary btn-sm" data-action="edit">Edit</button>
            <button type="button" class="btn btn-accent btn-sm" data-action="analytics">IP Analytics</button>
            <button type="button" class="btn btn-ghost btn-sm" data-action="poster">Print Card</button>
            <a class="btn btn-ghost btn-sm" href="/api/qrs/${item.id}/image?format=png" download>PNG</a>
            <button type="button" class="btn btn-ghost btn-sm" data-action="clone">Clone</button>
            <button type="button" class="btn btn-ghost btn-sm" data-action="toggle">${item.isActive ? 'Pause' : 'Resume'}</button>
            <button type="button" class="btn btn-danger-ghost btn-sm" data-action="delete">Delete</button>
          </div>
        </article>`;
      })
      .join('');
  }

  async function loadQrs() {
    try {
      const q = encodeURIComponent(searchInput.value.trim());
      const cat = encodeURIComponent(filterCategory.value);
      const data = await apiFetch(`/api/qrs?q=${q}&category=${cat}`);
      state.baseUrl = data.baseUrl || window.location.origin;
      state.items = data.items || [];
      slugPrefix.textContent = `${state.baseUrl.replace(/^https?:\/\//, '')}/r/`;

      $('kpiTotal').textContent = data.summary.totalCodes;
      $('kpiActive').textContent = data.summary.activeCodes;
      $('kpiScans').textContent = data.summary.totalScans;
      $('kpiUnique').textContent = data.summary.uniqueScanners ?? 0;

      renderLibrary();
      updatePreviewMeta();
    } catch (err) {
      if (!err.message.includes('Authentication')) {
        qrGrid.innerHTML = `<div class="empty-state">${escapeHtml(err.message)}</div>`;
      }
    }
  }

  async function checkHealthAndAuth() {
    try {
      const h = await fetch('/api/health').then((r) => r.json());
      if (h.status === 'ok') {
        dbStatus.textContent = 'MongoDB Connected';
        dbStatus.classList.add('ok');
      } else {
        dbStatus.textContent = 'DB Disconnected';
        dbStatus.classList.add('err');
      }
    } catch {
      dbStatus.textContent = 'Server Offline';
      dbStatus.classList.add('err');
    }

    try {
      const auth = await fetch('/api/auth/status').then((r) => r.json());
      state.authEnabled = auth.authEnabled;
      state.authenticated = auth.authenticated;
      if (auth.authEnabled) logoutBtn.classList.remove('hidden');
      if (auth.authEnabled && !auth.authenticated) {
        showAuthModal();
      } else {
        await loadQrs();
      }
    } catch {
      // ignore
    }
  }

  // Event Listeners
  typeTabs.addEventListener('click', (e) => {
    const btn = e.target.closest('.type-tab');
    if (btn) setActiveType(btn.dataset.type);
  });

  $('addBioRowBtn').addEventListener('click', () => addBioRow());
  [waPhoneInput, waMsgInput].forEach((el) => el.addEventListener('input', syncWhatsappUrl));
  [upiIdInput, upiNameInput, upiAmountInput].forEach((el) => el.addEventListener('input', syncUpiUrl));

  authForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    authError.classList.add('hidden');
    try {
      await apiFetch('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ passcode: passcodeInput.value }),
      });
      hideAuthModal();
      showToast('Studio unlocked!');
      await loadQrs();
    } catch (err) {
      authError.textContent = err.message;
      authError.classList.remove('hidden');
    }
  });

  logoutBtn.addEventListener('click', async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    showAuthModal();
  });

  qrForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const editId = editIdInput.value;
    const qrMode = qrModeInput.value;

    const payload = {
      title: titleInput.value.trim(),
      category: categoryInput.value,
      qrMode,
      targetUrl: qrMode === 'redirect' ? targetUrlInput.value.trim() : '',
      bioSubtitle: qrMode === 'biolinks' ? bioSubtitleInput.value.trim() : '',
      bioLinks: qrMode === 'biolinks' ? collectBioLinks() : [],
      androidUrl: androidUrlInput.value.trim(),
      iosUrl: iosUrlInput.value.trim(),
      abTestUrl: abTestUrlInput.value.trim(),
      abSplitPercent: abTestUrlInput.value.trim() ? Number(abSplitInput.value || 50) : 0,
      startsAt: startsAtInput.value ? new Date(startsAtInput.value).toISOString() : null,
      expiresAt: expiresAtInput.value ? new Date(expiresAtInput.value).toISOString() : null,
      fallbackUrl: fallbackUrlInput.value.trim(),
      maxScans: maxScansInput.value ? Number(maxScansInput.value) : null,
      utm: {
        source: utmSourceInput.value.trim(),
        medium: utmMediumInput.value.trim(),
        campaign: utmCampaignInput.value.trim(),
      },
      style: {
        fgColor: fgColorInput.value,
        bgColor: bgColorInput.value,
        accentColor: accentColorInput.value,
        logoText: logoTextInput.value.trim(),
        ctaText: ctaTextInput.value.trim() || 'SCAN ME',
      },
    };

    if (!editId && slugInput.value.trim()) payload.slug = slugInput.value.trim();
    if (pinInput.value.trim()) payload.pin = pinInput.value.trim();
    if (editId && removePinCheckbox.checked) payload.removePin = true;

    submitBtn.disabled = true;
    try {
      if (editId) {
        await apiFetch(`/api/qrs/${editId}`, { method: 'PATCH', body: JSON.stringify(payload) });
        showToast('Dynamic QR updated! No reprint needed.');
      } else {
        await apiFetch('/api/qrs', { method: 'POST', body: JSON.stringify(payload) });
        showToast('Dynamic QR created!');
      }
      resetForm();
      await loadQrs();
    } catch (err) {
      showToast(err.message);
    } finally {
      submitBtn.disabled = false;
    }
  });

  qrGrid.addEventListener('click', async (e) => {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;
    const card = btn.closest('.qr-card');
    const item = state.items.find((x) => x.id === card?.dataset.id);
    if (!item) return;

    const action = btn.dataset.action;
    if (action === 'copy') {
      await navigator.clipboard.writeText(item.shortUrl);
      showToast('Short link copied!');
    } else if (action === 'edit') {
      populateEditForm(item);
    } else if (action === 'analytics') {
      openAnalytics(item);
    } else if (action === 'poster') {
      downloadBrandedPoster(item);
    } else if (action === 'clone') {
      try {
        await apiFetch(`/api/qrs/${item.id}/clone`, { method: 'POST' });
        showToast('Dynamic QR cloned!');
        await loadQrs();
      } catch (err) {
        showToast(err.message);
      }
    } else if (action === 'toggle') {
      try {
        await apiFetch(`/api/qrs/${item.id}`, {
          method: 'PATCH',
          body: JSON.stringify({ isActive: !item.isActive }),
        });
        showToast(item.isActive ? 'QR paused' : 'QR resumed');
        await loadQrs();
      } catch (err) {
        showToast(err.message);
      }
    } else if (action === 'delete') {
      if (!confirm(`Delete "${item.title}"? Printed copies of this QR will stop working.`)) return;
      try {
        await apiFetch(`/api/qrs/${item.id}`, { method: 'DELETE' });
        showToast('Dynamic QR deleted');
        await loadQrs();
      } catch (err) {
        showToast(err.message);
      }
    }
  });

  [
    titleInput, slugInput, fgColorInput, bgColorInput, accentColorInput,
    logoTextInput, ctaTextInput, pinInput, androidUrlInput, iosUrlInput, abTestUrlInput,
  ].forEach((el) => el.addEventListener('input', schedulePreview));

  let searchTimer = null;
  searchInput.addEventListener('input', () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(loadQrs, 250);
  });
  filterCategory.addEventListener('change', loadQrs);

  $('resetFormBtn').addEventListener('click', () => {
    resetForm();
    titleInput.focus();
  });
  cancelEditBtn.addEventListener('click', resetForm);
  closeAnalyticsBtn.addEventListener('click', () => analyticsModal.classList.add('hidden'));
  analyticsModal.addEventListener('click', (e) => {
    if (e.target === analyticsModal) analyticsModal.classList.add('hidden');
  });

  renderPresets();
  refreshPreviewQr();
  checkHealthAndAuth();
})();

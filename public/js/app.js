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
    previewTimer: null,
  };

  // DOM Elements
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
  const formModeBadge = $('formModeBadge');
  const formHeading = $('formHeading');
  const cancelEditBtn = $('cancelEditBtn');
  const submitBtn = $('submitBtn');
  const slugFieldWrapper = $('slugFieldWrapper');
  const removePinRow = $('removePinRow');
  const removePinCheckbox = $('removePinCheckbox');

  const titleInput = $('titleInput');
  const categoryInput = $('categoryInput');
  const targetUrlInput = $('targetUrlInput');
  const slugInput = $('slugInput');
  const slugPrefix = $('slugPrefix');
  const androidUrlInput = $('androidUrlInput');
  const iosUrlInput = $('iosUrlInput');
  const expiresAtInput = $('expiresAtInput');
  const maxScansInput = $('maxScansInput');
  const pinInput = $('pinInput');
  const fgColorInput = $('fgColorInput');
  const bgColorInput = $('bgColorInput');
  const accentColorInput = $('accentColorInput');
  const ctaTextInput = $('ctaTextInput');

  const previewTitle = $('previewTitle');
  const previewQrContainer = $('previewQrContainer');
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
    if (!res.ok) {
      throw new Error(data.error || 'Request failed');
    }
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

    previewTitle.textContent = title;
    previewCta.textContent = cta;
    previewCta.style.background = accent;
    previewAccentBar.style.background = accent;
    previewShortUrl.textContent = `${state.baseUrl}/r/${slug}`;

    const tags = ['Dynamic'];
    if (pinInput.value.trim()) tags.push('PIN');
    if (androidUrlInput.value.trim() || iosUrlInput.value.trim()) tags.push('OS Routing');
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
        const svg = await res.text();
        previewQrContainer.innerHTML = svg;
      }
    } catch {
      // ignore transient preview error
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
    fgColorInput.value = '#141413';
    bgColorInput.value = '#FFFFFF';
    accentColorInput.value = '#0D9488';
    ctaTextInput.value = 'SCAN ME';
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
    targetUrlInput.value = item.targetUrl;
    slugInput.value = item.slug;
    androidUrlInput.value = item.androidUrl || '';
    iosUrlInput.value = item.iosUrl || '';
    expiresAtInput.value = item.expiresAt ? new Date(item.expiresAt).toISOString().slice(0, 16) : '';
    maxScansInput.value = item.maxScans || '';
    pinInput.value = '';
    fgColorInput.value = item.style?.fgColor || '#141413';
    bgColorInput.value = item.style?.bgColor || '#FFFFFF';
    accentColorInput.value = item.style?.accentColor || '#0D9488';
    ctaTextInput.value = item.style?.ctaText || 'SCAN ME';

    formModeBadge.textContent = `Editing /r/${item.slug}`;
    formHeading.textContent = 'Update Destination & Rules';
    submitBtn.textContent = 'Save Dynamic Changes';
    cancelEditBtn.classList.remove('hidden');
    slugFieldWrapper.classList.add('hidden');
    if (item.hasPin) {
      removePinRow.classList.remove('hidden');
    } else {
      removePinRow.classList.add('hidden');
    }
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

      // Background card
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Top accent stripe
      ctx.fillStyle = accent;
      ctx.fillRect(0, 0, canvas.width, 28);

      // Subtle border
      ctx.strokeStyle = '#E4E1D8';
      ctx.lineWidth = 4;
      ctx.strokeRect(2, 2, canvas.width - 4, canvas.height - 4);

      // Title
      ctx.fillStyle = '#141413';
      ctx.font = '700 44px "Space Grotesk", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(item.title.slice(0, 32), canvas.width / 2, 128);

      // Draw SVG QR image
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

      // CTA Pill
      const pillW = 360;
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

      // Short URL footer
      ctx.fillStyle = '#6B6A65';
      ctx.font = '500 24px "JetBrains Mono", monospace';
      ctx.fillText(item.shortUrl, canvas.width / 2, 1020);

      ctx.fillStyle = '#A09E97';
      ctx.font = '500 20px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('Dynamic QR · Powered by QRShift', canvas.width / 2, 1090);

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

    // Build last 7 days chart
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400_000);
      const key = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString(undefined, { weekday: 'short' });
      const count = Number(item.dailyStats?.[key] || 0);
      days.push({ key, label, count });
    }
    const maxDay = Math.max(1, ...days.map((d) => d.count));

    // Device & OS counts from recentScans
    const devices = {};
    const osCounts = {};
    (item.recentScans || []).forEach((s) => {
      devices[s.device] = (devices[s.device] || 0) + 1;
      osCounts[s.os] = (osCounts[s.os] || 0) + 1;
    });

    const renderPills = (obj) => {
      const entries = Object.entries(obj);
      if (!entries.length) return '<span class="muted">No scans yet</span>';
      return entries
        .sort((a, b) => b[1] - a[1])
        .map(([k, v]) => `<span class="mini-badge">${escapeHtml(k)}: <strong>${v}</strong></span>`)
        .join('');
    };

    const recentRows = (item.recentScans || [])
      .slice()
      .reverse()
      .slice(0, 12)
      .map(
        (s) => `<tr>
          <td>${new Date(s.timestamp).toLocaleString()}</td>
          <td>${escapeHtml(s.device)}</td>
          <td>${escapeHtml(s.os)} / ${escapeHtml(s.browser)}</td>
          <td>${escapeHtml(s.routedTo)}</td>
        </tr>`
      )
      .join('');

    analyticsBody.innerHTML = `
      <div class="analytics-kpis">
        <div class="analytics-kpi">
          <span>Total Scans</span>
          <strong>${item.scanCount}</strong>
        </div>
        <div class="analytics-kpi">
          <span>Status</span>
          <strong>${item.isActive ? 'Active' : 'Paused'}</strong>
        </div>
        <div class="analytics-kpi">
          <span>Last Scanned</span>
          <strong style="font-size:14px">${item.lastScannedAt ? new Date(item.lastScannedAt).toLocaleDateString() : 'Never'}</strong>
        </div>
      </div>

      <div class="chart-box">
        <h3>Last 7 Days Scan Activity</h3>
        <div class="bar-chart">
          ${days
            .map(
              (d) => `<div class="bar-col">
                <span class="bar-count">${d.count}</span>
                <div class="bar-fill" style="height:${Math.max(6, Math.round((d.count / maxDay) * 80))}px"></div>
                <span class="bar-day">${d.label}</span>
              </div>`
            )
            .join('')}
        </div>
      </div>

      <div class="breakdown-grid">
        <div class="chart-box" style="margin:0">
          <h3>Devices (Recent 50)</h3>
          <div class="pill-list">${renderPills(devices)}</div>
        </div>
        <div class="chart-box" style="margin:0">
          <h3>Operating Systems</h3>
          <div class="pill-list">${renderPills(osCounts)}</div>
        </div>
      </div>

      <div class="chart-box">
        <h3>Recent Scan Log</h3>
        ${
          recentRows
            ? `<table class="scan-log-table">
                <thead><tr><th>Time</th><th>Device</th><th>OS / Browser</th><th>Route</th></tr></thead>
                <tbody>${recentRows}</tbody>
              </table>`
            : '<p class="muted" style="margin:0">Scan this QR code to see live logs appear here.</p>'
        }
      </div>
    `;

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
                ${item.hasPin ? '<span class="mini-badge pin">PIN Lock</span>' : ''}
                ${hasOsRouting ? '<span class="mini-badge">OS Routing</span>' : ''}
              </div>
              <h3 class="qr-card-title" title="${escapeHtml(item.title)}">${escapeHtml(item.title)}</h3>
              <div class="qr-short-row">
                <a class="qr-short-link" href="${escapeHtml(item.shortUrl)}" target="_blank" rel="noopener">${escapeHtml(item.shortUrl)}</a>
              </div>
              <div class="qr-target" title="${escapeHtml(item.targetUrl)}">&rarr; ${escapeHtml(item.targetUrl)}</div>
            </div>
          </div>

          <div class="qr-stats-bar">
            <span><strong>${item.scanCount}</strong> scans${item.maxScans ? ` / ${item.maxScans} max` : ''}</span>
            <button type="button" class="btn btn-ghost btn-sm" data-action="copy">Copy Link</button>
          </div>

          <div class="qr-actions">
            <button type="button" class="btn btn-primary btn-sm" data-action="edit">Edit URL</button>
            <button type="button" class="btn btn-ghost btn-sm" data-action="analytics">Analytics</button>
            <button type="button" class="btn btn-ghost btn-sm" data-action="poster">Print Card</button>
            <a class="btn btn-ghost btn-sm" href="/api/qrs/${item.id}/image?format=png" download>PNG</a>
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
      $('kpiProtected').textContent = data.summary.protectedCodes;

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
      if (auth.authEnabled) {
        logoutBtn.classList.remove('hidden');
      }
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

    const payload = {
      title: titleInput.value.trim(),
      category: categoryInput.value,
      targetUrl: targetUrlInput.value.trim(),
      androidUrl: androidUrlInput.value.trim(),
      iosUrl: iosUrlInput.value.trim(),
      expiresAt: expiresAtInput.value ? new Date(expiresAtInput.value).toISOString() : null,
      maxScans: maxScansInput.value ? Number(maxScansInput.value) : null,
      style: {
        fgColor: fgColorInput.value,
        bgColor: bgColorInput.value,
        accentColor: accentColorInput.value,
        ctaText: ctaTextInput.value.trim() || 'SCAN ME',
      },
    };

    if (!editId && slugInput.value.trim()) {
      payload.slug = slugInput.value.trim();
    }
    if (pinInput.value.trim()) {
      payload.pin = pinInput.value.trim();
    }
    if (editId && removePinCheckbox.checked) {
      payload.removePin = true;
    }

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

  [titleInput, slugInput, fgColorInput, bgColorInput, accentColorInput, ctaTextInput, pinInput, androidUrlInput, iosUrlInput].forEach((el) => {
    el.addEventListener('input', schedulePreview);
  });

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

  // Boot
  renderPresets();
  refreshPreviewQr();
  checkHealthAndAuth();
})();

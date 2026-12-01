(() => {
  const TEMPLATE_KEY = 'qrshift_saved_design_template_v7';
  const THEME_KEY = 'qrshift_studio_theme';
  const PRESETS = [
    { name: 'Midnight Teal', fg: '#141413', fg2: '#0D9488', eye: '#0D9488', bg: '#FFFFFF', accent: '#0D9488', grad: true, dir: 'diagonal' },
    { name: 'Neon Cyber', fg: '#312E81', fg2: '#EC4899', eye: '#4F46E5', bg: '#FFFFFF', accent: '#4F46E5', grad: true, dir: 'radial' },
    { name: 'Royal Indigo', fg: '#1E1B4B', fg2: '#4F46E5', eye: '#4F46E5', bg: '#FFFFFF', accent: '#4F46E5', grad: true, dir: 'diagonal' },
    { name: 'Sunset Coral', fg: '#9A3412', fg2: '#EA580C', eye: '#EA580C', bg: '#FFF7ED', accent: '#EA580C', grad: true, dir: 'vertical' },
    { name: 'Forest Mint', fg: '#064E3B', fg2: '#059669', eye: '#064E3B', bg: '#ECFDF5', accent: '#059669', grad: false, dir: 'diagonal' },
    { name: 'Gold Noir', fg: '#18181B', fg2: '#CA8A04', eye: '#CA8A04', bg: '#FEFCE8', accent: '#CA8A04', grad: true, dir: 'diagonal' },
  ];

  const state = {
    baseUrl: window.location.origin,
    items: [],
    authMode: 'open',
    fbAuthMode: 'signin', // 'signin' | 'signup'
    fbAuthInstance: null,
    user: null,
    activeType: 'url',
    logoImage: '',
    previewTimer: null,
  };

  const $ = (id) => document.getElementById(id);

  const themeToggleBtn = $('themeToggleBtn');
  const authModal = $('authModal');
  const authForm = $('authForm');
  const firebaseAuthBox = $('firebaseAuthBox');
  const firebaseEmailForm = $('firebaseEmailForm');
  const googleSignInBtn = $('googleSignInBtn');
  const tabSignIn = $('tabSignIn');
  const tabSignUp = $('tabSignUp');
  const fbNameField = $('fbNameField');
  const fbNameInput = $('fbNameInput');
  const fbEmailInput = $('fbEmailInput');
  const togglePassBtn = $('togglePassBtn');
  const fbPasswordInput = $('fbPasswordInput');
  const fbConfirmPassField = $('fbConfirmPassField');
  const fbConfirmPassInput = $('fbConfirmPassInput');
  const passStrengthBar = $('passStrengthBar');
  const privacyModal = $('privacyModal');
  const fbSubmitBtn = $('fbSubmitBtn');
  const forgotPassBtn = $('forgotPassBtn');
  const authError = $('authError');
  const authInfo = $('authInfo');
  const passcodeInput = $('passcodeInput');
  const logoutBtn = $('logoutBtn');
  const userEmailPill = $('userEmailPill');
  const dbStatus = $('dbStatus');
  const toastEl = $('toast');

  const bulkModal = $('bulkModal');
  const bulkForm = $('bulkForm');
  const bulkFolderInput = $('bulkFolderInput');
  const bulkTextarea = $('bulkTextarea');
  const bulkSubmitBtn = $('bulkSubmitBtn');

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
  const wifiHelper = $('wifiHelper');
  const targetUrlWrapper = $('targetUrlWrapper');
  const bioBuilderWrapper = $('bioBuilderWrapper');
  const vcardBuilderWrapper = $('vcardBuilderWrapper');
  const formBuilderWrapper = $('formBuilderWrapper');
  const bioSubtitleInput = $('bioSubtitleInput');
  const bioCustomCssInput = $('bioCustomCssInput');
  const bioLinksList = $('bioLinksList');
  const geoRulesList = $('geoRulesList');
  const langRulesList = $('langRulesList');

  const waPhoneInput = $('waPhoneInput');
  const waMsgInput = $('waMsgInput');
  const upiIdInput = $('upiIdInput');
  const upiNameInput = $('upiNameInput');
  const upiAmountInput = $('upiAmountInput');
  const wifiSsidInput = $('wifiSsidInput');
  const wifiPassInput = $('wifiPassInput');
  const wifiEncInput = $('wifiEncInput');

  const vcNameInput = $('vcNameInput');
  const vcRoleInput = $('vcRoleInput');
  const vcCompanyInput = $('vcCompanyInput');
  const vcPhoneInput = $('vcPhoneInput');
  const vcEmailInput = $('vcEmailInput');
  const vcWebsiteInput = $('vcWebsiteInput');
  const vcAddressInput = $('vcAddressInput');

  const formSubtitleInput = $('formSubtitleInput');
  const formCustomLabelInput = $('formCustomLabelInput');
  const formThankYouInput = $('formThankYouInput');
  const formAskPhoneInput = $('formAskPhoneInput');
  const formAskEmailInput = $('formAskEmailInput');

  const titleInput = $('titleInput');
  const folderInput = $('folderInput');
  const categoryInput = $('categoryInput');
  const tagsInput = $('tagsInput');
  const targetUrlInput = $('targetUrlInput');
  const slugInput = $('slugInput');
  const slugPrefix = $('slugPrefix');

  const dotStyleInput = $('dotStyleInput');
  const eyeStyleInput = $('eyeStyleInput');
  const frameStyleInput = $('frameStyleInput');
  const fgColorInput = $('fgColorInput');
  const fgColor2Input = $('fgColor2Input');
  const eyeColorInput = $('eyeColorInput');
  const bgColorInput = $('bgColorInput');
  const accentColorInput = $('accentColorInput');
  const gradientEnabledInput = $('gradientEnabledInput');
  const gradientDirectionInput = $('gradientDirectionInput');
  const quietZoneInput = $('quietZoneInput');
  const logoFileInput = $('logoFileInput');
  const logoUploadLabel = $('logoUploadLabel');
  const clearLogoBtn = $('clearLogoBtn');
  const logoShapeInput = $('logoShapeInput');
  const logoSizeInput = $('logoSizeInput');
  const logoTextInput = $('logoTextInput');
  const ctaTextInput = $('ctaTextInput');
  const applyTemplateBtn = $('applyTemplateBtn');

  const androidUrlInput = $('androidUrlInput');
  const iosUrlInput = $('iosUrlInput');
  const timeStartInput = $('timeStartInput');
  const timeEndInput = $('timeEndInput');
  const timeActiveUrlInput = $('timeActiveUrlInput');
  const abTestUrlInput = $('abTestUrlInput');
  const abSplitInput = $('abSplitInput');
  const splashEnabledInput = $('splashEnabledInput');
  const splashHeadlineInput = $('splashHeadlineInput');
  const splashMessageInput = $('splashMessageInput');
  const splashDelayInput = $('splashDelayInput');
  const startsAtInput = $('startsAtInput');
  const expiresAtInput = $('expiresAtInput');
  const maxScansInput = $('maxScansInput');
  const burnAfterScanInput = $('burnAfterScanInput');
  const blockBotsInput = $('blockBotsInput');
  const anonymizeIpInput = $('anonymizeIpInput');
  const fallbackUrlInput = $('fallbackUrlInput');
  const pinInput = $('pinInput');
  const webhookUrlInput = $('webhookUrlInput');
  const ga4IdInput = $('ga4IdInput');
  const metaPixelIdInput = $('metaPixelIdInput');
  const utmSourceInput = $('utmSourceInput');
  const utmMediumInput = $('utmMediumInput');
  const utmCampaignInput = $('utmCampaignInput');

  const posterCard = $('posterCard');
  const previewTitle = $('previewTitle');
  const previewQrContainer = $('previewQrContainer');
  const previewCta = $('previewCta');
  const previewAccentBar = $('previewAccentBar');
  const previewFeatureTag = $('previewFeatureTag');
  const scanabilityBadge = $('scanabilityBadge');

  const qrGrid = $('qrGrid');
  const searchInput = $('searchInput');
  const filterFolder = $('filterFolder');
  const filterCategory = $('filterCategory');

  const analyticsModal = $('analyticsModal');
  const analyticsEyebrow = $('analyticsEyebrow');
  const analyticsTitle = $('analyticsTitle');
  const analyticsBody = $('analyticsBody');
  const closeAnalyticsBtn = $('closeAnalyticsBtn');

  // --- Dark / Light Mode ---
  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    themeToggleBtn.textContent = theme === 'dark' ? 'Light Mode' : 'Dark Mode';
    localStorage.setItem(THEME_KEY, theme);
  }
  applyTheme(localStorage.getItem(THEME_KEY) || 'light');
  themeToggleBtn.addEventListener('click', () => {
    applyTheme(document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
  });

  // --- Live WCAG Scanability Contrast Meter ---
  function hexLuminance(hex) {
    const c = hex.replace('#', '');
    const rgb = [0, 2, 4].map((i) => {
      const v = parseInt(c.slice(i, i + 2), 16) / 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
  }

  function updateScanabilityMeter() {
    const l1 = hexLuminance(fgColorInput.value || '#141413');
    const l2 = hexLuminance(bgColorInput.value || '#FFFFFF');
    const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    const rounded = ratio.toFixed(1);
    if (ratio >= 4.5) {
      scanabilityBadge.className = 'scan-meter ok';
      scanabilityBadge.innerHTML = `Scanability: <strong>Excellent Contrast (${rounded}:1)</strong> ✓`;
    } else if (ratio >= 3.0) {
      scanabilityBadge.className = 'scan-meter warn';
      scanabilityBadge.innerHTML = `Scanability: <strong>Moderate (${rounded}:1)</strong> — darker ink recommended`;
    } else {
      scanabilityBadge.className = 'scan-meter bad';
      scanabilityBadge.innerHTML = `Scanability: <strong>Low Contrast (${rounded}:1) ⚠</strong> — phones may not scan!`;
    }
  }

  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.remove('hidden');
    clearTimeout(toastEl._timer);
    toastEl._timer = setTimeout(() => toastEl.classList.add('hidden'), 2800);
  }

  function escapeHtml(str = '') {
    return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function setAuthMessage(err = '', info = '') {
    authError.textContent = err;
    authError.classList.toggle('hidden', !err);
    authInfo.textContent = info;
    authInfo.classList.toggle('hidden', !info);
  }

  function showAuthModal() {
    setAuthMessage('', '');
    firebaseAuthBox.classList.toggle('hidden', state.authMode !== 'firebase');
    authForm.classList.toggle('hidden', state.authMode !== 'passcode');
    authModal.classList.remove('hidden');
  }

  function hideAuthModal() {
    authModal.classList.add('hidden');
    setAuthMessage('', '');
    passcodeInput.value = '';
    fbPasswordInput.value = '';
  }

  function updateSignedInBadge(user) {
    state.user = user;
    if (user && user.email && state.authMode === 'firebase') {
      userEmailPill.textContent = user.email;
      userEmailPill.title = user.email;
      userEmailPill.classList.remove('hidden');
      logoutBtn.classList.remove('hidden');
    } else if (state.authMode === 'passcode') {
      userEmailPill.classList.add('hidden');
      logoutBtn.textContent = 'Lock';
      logoutBtn.classList.remove('hidden');
    } else {
      userEmailPill.classList.add('hidden');
      logoutBtn.classList.add('hidden');
    }
  }

  async function apiFetch(url, options = {}) {
    const res = await fetch(url, {
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
      ...options,
    });
    const data = await res.json().catch(() => ({}));
    if (res.status === 401) { showAuthModal(); throw new Error(data.error || 'Please sign in.'); }
    if (!res.ok) throw new Error(data.error || 'Request failed');
    return data;
  }

  // Exchange Firebase user's ID Token for secure HttpOnly backend session cookie
  async function establishFirebaseSession(fbUser) {
    const idToken = await fbUser.getIdToken(true);
    const data = await apiFetch('/api/auth/firebase-session', {
      method: 'POST',
      body: JSON.stringify({ idToken }),
    });
    updateSignedInBadge(data.user);
    hideAuthModal();
    showToast(`Welcome, ${data.user.email}!`);
    await loadQrs();
  }

  function initFirebaseSdk(config) {
    if (!config || !window.firebase) return;
    if (!window.firebase.apps.length) {
      window.firebase.initializeApp(config);
    }
    state.fbAuthInstance = window.firebase.auth();
  }

  // Firebase Auth UI Handlers
  togglePassBtn.addEventListener('click', () => {
    const isHidden = fbPasswordInput.type === 'password';
    fbPasswordInput.type = isHidden ? 'text' : 'password';
    togglePassBtn.textContent = isHidden ? 'Hide' : 'Show';
  });

  function friendlyFirebaseError(err) {
    const code = String(err?.code || '');
    if (code === 'auth/email-already-in-use') return 'This email already has an account. Switch to "Sign In" tab.';
    if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') return 'Incorrect email or password. Try again or use Forgot password.';
    if (code === 'auth/weak-password') return 'Password is too weak. Use at least 6 characters.';
    if (code === 'auth/too-many-requests') return 'Too many attempts. Please wait a few minutes and try again.';
    if (code === 'auth/popup-blocked' || code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
      return 'Google popup was blocked or closed by this browser. Open in Chrome/Safari or sign in with Email & Password below.';
    }
    return err?.message || 'Authentication failed. Please try again.';
  }

  fbPasswordInput.addEventListener('input', () => {
    if (state.fbAuthMode !== 'signup') return;
    const val = fbPasswordInput.value || '';
    const bar = passStrengthBar.querySelector('span');
    let score = 0;
    if (val.length >= 6) score += 35;
    if (val.length >= 10) score += 25;
    if (/[A-Z]/.test(val) && /[a-z]/.test(val)) score += 20;
    if (/[0-9!@#$%^&*]/.test(val)) score += 20;
    bar.style.width = `${score}%`;
    bar.style.background = score >= 75 ? '#0D9488' : score >= 45 ? '#D97706' : '#DC2626';
  });

  tabSignIn.addEventListener('click', () => {
    state.fbAuthMode = 'signin';
    tabSignIn.classList.add('active');
    tabSignUp.classList.remove('active');
    fbNameField.classList.add('hidden');
    fbConfirmPassField.classList.add('hidden');
    passStrengthBar.classList.add('hidden');
    fbConfirmPassInput.required = false;
    fbPasswordInput.setAttribute('autocomplete', 'current-password');
    fbSubmitBtn.textContent = 'Sign In';
    setAuthMessage('', '');
  });

  tabSignUp.addEventListener('click', () => {
    state.fbAuthMode = 'signup';
    tabSignUp.classList.add('active');
    tabSignIn.classList.remove('active');
    fbNameField.classList.remove('hidden');
    fbConfirmPassField.classList.remove('hidden');
    passStrengthBar.classList.remove('hidden');
    fbConfirmPassInput.required = true;
    fbPasswordInput.setAttribute('autocomplete', 'new-password');
    fbSubmitBtn.textContent = 'Create Account';
    setAuthMessage('', '');
  });

  googleSignInBtn.addEventListener('click', async () => {
    if (!state.fbAuthInstance) return setAuthMessage('Firebase is not initialized yet.');
    setAuthMessage('', '');
    googleSignInBtn.disabled = true;
    try {
      const provider = new window.firebase.auth.GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      const cred = await state.fbAuthInstance.signInWithPopup(provider);
      await establishFirebaseSession(cred.user);
    } catch (err) {
      setAuthMessage(friendlyFirebaseError(err));
    } finally {
      googleSignInBtn.disabled = false;
    }
  });

  firebaseEmailForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!state.fbAuthInstance) return setAuthMessage('Firebase is not initialized yet.');
    setAuthMessage('', '');
    const email = fbEmailInput.value.trim();
    const pass = fbPasswordInput.value;
    if (state.fbAuthMode === 'signup' && pass !== fbConfirmPassInput.value) {
      return setAuthMessage('Passwords do not match. Please re-enter carefully.');
    }
    fbSubmitBtn.disabled = true;
    try {
      let cred;
      if (state.fbAuthMode === 'signup') {
        cred = await state.fbAuthInstance.createUserWithEmailAndPassword(email, pass);
        const fullName = fbNameInput.value.trim();
        if (fullName && cred.user) {
          await cred.user.updateProfile({ displayName: fullName });
        }
      } else {
        cred = await state.fbAuthInstance.signInWithEmailAndPassword(email, pass);
      }
      await establishFirebaseSession(cred.user);
    } catch (err) {
      setAuthMessage(friendlyFirebaseError(err));
    } finally {
      fbSubmitBtn.disabled = false;
    }
  });

  forgotPassBtn.addEventListener('click', async () => {
    const email = fbEmailInput.value.trim();
    if (!email) return setAuthMessage('Enter your email address above first, then click Forgot password.');
    if (!state.fbAuthInstance) return;
    setAuthMessage('', '');
    try {
      await state.fbAuthInstance.sendPasswordResetEmail(email);
      setAuthMessage('', `Password reset email sent to ${email}. Check your inbox!`);
    } catch (err) {
      setAuthMessage(err.message || 'Could not send reset email.');
    }
  });

  function handleLogoFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const size = 140;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        const minSide = Math.min(img.width, img.height);
        ctx.drawImage(img, (img.width - minSide) / 2, (img.height - minSide) / 2, minSide, minSide, 0, 0, size, size);
        state.logoImage = canvas.toDataURL('image/png', 0.88);
        logoUploadLabel.textContent = 'Logo Ready ✓';
        clearLogoBtn.classList.remove('hidden');
        schedulePreview();
        showToast('Center logo image added!');
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  function clearLogoImage() {
    state.logoImage = '';
    logoFileInput.value = '';
    logoUploadLabel.textContent = 'Upload Image';
    clearLogoBtn.classList.add('hidden');
    schedulePreview();
  }

  function refreshTemplateButton() {
    applyTemplateBtn.classList.toggle('hidden', !localStorage.getItem(TEMPLATE_KEY));
  }

  function applyStyleObject(st = {}) {
    dotStyleInput.value = st.dotStyle || 'rounded';
    eyeStyleInput.value = st.eyeStyle || 'rounded';
    frameStyleInput.value = st.frameStyle || 'clean';
    fgColorInput.value = st.fgColor || '#141413';
    fgColor2Input.value = st.fgColor2 || '#0D9488';
    eyeColorInput.value = st.eyeColor || st.fgColor || '#141413';
    bgColorInput.value = st.bgColor || '#FFFFFF';
    accentColorInput.value = st.accentColor || '#0D9488';
    gradientEnabledInput.checked = Boolean(st.gradientEnabled);
    gradientDirectionInput.value = st.gradientDirection || 'diagonal';
    quietZoneInput.value = st.quietZone || 'normal';
    logoShapeInput.value = st.logoShape || 'rounded';
    logoSizeInput.value = st.logoSize || 'medium';
    logoTextInput.value = st.logoText || '';
    ctaTextInput.value = st.ctaText || 'SCAN ME';
    if (st.logoImage) {
      state.logoImage = st.logoImage;
      logoUploadLabel.textContent = 'Logo Ready ✓';
      clearLogoBtn.classList.remove('hidden');
    } else {
      clearLogoImage();
    }
    schedulePreview();
  }

  function addBioRow(label = '', url = '') {
    if (bioLinksList.children.length >= 6) return showToast('Max 6 links allowed.');
    const row = document.createElement('div');
    row.className = 'bio-row';
    row.innerHTML = `<input type="text" class="bio-label" placeholder="Label" value="${escapeHtml(label)}" maxlength="50" /><input type="text" class="bio-url" placeholder="https://..." value="${escapeHtml(url)}" /><button type="button" class="btn btn-danger-ghost btn-sm rm">&times;</button>`;
    row.querySelector('.rm').addEventListener('click', () => row.remove());
    bioLinksList.appendChild(row);
  }

  function collectBioLinks() {
    return Array.from(bioLinksList.querySelectorAll('.bio-row'))
      .map((r) => ({ label: r.querySelector('.bio-label').value.trim(), url: r.querySelector('.bio-url').value.trim() }))
      .filter((x) => x.label && x.url);
  }

  function addGeoRow(countryCode = '', url = '') {
    if (geoRulesList.children.length >= 8) return showToast('Max 8 country rules.');
    const row = document.createElement('div');
    row.className = 'geo-row';
    row.innerHTML = `<input type="text" class="geo-code" placeholder="IN / US" value="${escapeHtml(countryCode)}" maxlength="2" style="text-transform:uppercase" /><input type="url" class="geo-url" placeholder="https://country-url.com" value="${escapeHtml(url)}" /><button type="button" class="btn btn-danger-ghost btn-sm rm">&times;</button>`;
    row.querySelector('.rm').addEventListener('click', () => row.remove());
    geoRulesList.appendChild(row);
  }

  function collectGeoRules() {
    return Array.from(geoRulesList.querySelectorAll('.geo-row'))
      .map((r) => ({ countryCode: r.querySelector('.geo-code').value.trim().toUpperCase(), url: r.querySelector('.geo-url').value.trim() }))
      .filter((x) => x.countryCode.length === 2 && x.url);
  }

  function addLangRow(langCode = '', url = '') {
    if (langRulesList.children.length >= 8) return showToast('Max 8 language rules.');
    const row = document.createElement('div');
    row.className = 'geo-row';
    row.innerHTML = `<input type="text" class="lang-code" placeholder="hi / en" value="${escapeHtml(langCode)}" maxlength="5" style="text-transform:lowercase" /><input type="url" class="lang-url" placeholder="https://hindi-page.com" value="${escapeHtml(url)}" /><button type="button" class="btn btn-danger-ghost btn-sm rm">&times;</button>`;
    row.querySelector('.rm').addEventListener('click', () => row.remove());
    langRulesList.appendChild(row);
  }

  function collectLangRules() {
    return Array.from(langRulesList.querySelectorAll('.geo-row'))
      .map((r) => ({ langCode: r.querySelector('.lang-code').value.trim().toLowerCase(), url: r.querySelector('.lang-url').value.trim() }))
      .filter((x) => x.langCode.length >= 2 && x.url);
  }

  function setActiveType(type) {
    state.activeType = type;
    typeTabs.querySelectorAll('.type-tab').forEach((btn) => btn.classList.toggle('active', btn.dataset.type === type));
    whatsappHelper.classList.toggle('hidden', type !== 'whatsapp');
    upiHelper.classList.toggle('hidden', type !== 'upi');
    wifiHelper.classList.toggle('hidden', type !== 'wifi');
    bioBuilderWrapper.classList.toggle('hidden', type !== 'biolinks');
    vcardBuilderWrapper.classList.toggle('hidden', type !== 'vcard');
    formBuilderWrapper.classList.toggle('hidden', type !== 'form');
    targetUrlWrapper.classList.toggle('hidden', ['biolinks', 'vcard', 'wifi', 'form'].includes(type));

    if (type === 'biolinks') {
      qrModeInput.value = 'biolinks';
      if (!bioLinksList.children.length) { addBioRow('Official Website', 'https://'); addBioRow('WhatsApp Us', 'https://wa.me/'); }
    } else if (type === 'vcard') qrModeInput.value = 'vcard';
    else if (type === 'wifi') { qrModeInput.value = 'wifi'; categoryInput.value = 'WiFi'; }
    else if (type === 'form') { qrModeInput.value = 'form'; categoryInput.value = 'Form'; }
    else qrModeInput.value = 'redirect';
    updatePreviewMeta();
  }

  function syncWhatsappUrl() {
    const phone = waPhoneInput.value.replace(/[^\d]/g, '');
    if (!phone) return;
    const msg = waMsgInput.value.trim();
    targetUrlInput.value = msg ? `https://wa.me/${phone}?text=${encodeURIComponent(msg)}` : `https://wa.me/${phone}`;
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
      btn.style.background = `linear-gradient(135deg, ${p.fg} 45%, ${p.fg2} 55%)`;
      btn.addEventListener('click', () => {
        fgColorInput.value = p.fg;
        fgColor2Input.value = p.fg2;
        eyeColorInput.value = p.eye;
        bgColorInput.value = p.bg;
        accentColorInput.value = p.accent;
        gradientEnabledInput.checked = p.grad;
        gradientDirectionInput.value = p.dir;
        schedulePreview();
      });
      row.appendChild(btn);
    });
  }

  function currentStylePayload() {
    return {
      fgColor: fgColorInput.value,
      fgColor2: fgColor2Input.value,
      gradientEnabled: gradientEnabledInput.checked,
      gradientDirection: gradientDirectionInput.value,
      bgColor: bgColorInput.value,
      eyeColor: eyeColorInput.value,
      dotStyle: dotStyleInput.value,
      eyeStyle: eyeStyleInput.value,
      frameStyle: frameStyleInput.value,
      quietZone: quietZoneInput.value,
      accentColor: accentColorInput.value,
      ctaText: ctaTextInput.value.trim() || 'SCAN ME',
      logoText: logoTextInput.value.trim(),
      logoImage: state.logoImage,
      logoShape: logoShapeInput.value,
      logoSize: logoSizeInput.value,
    };
  }

  function updatePreviewMeta() {
    const title = titleInput.value.trim() || 'Your Dynamic QR';
    const accent = accentColorInput.value || '#0D9488';
    const cta = ctaTextInput.value.trim() || 'SCAN ME';
    const frame = frameStyleInput.value || 'clean';

    posterCard.className = `poster-card frame-${frame}`;
    posterCard.style.setProperty('--card-accent', accent);
    previewTitle.textContent = title;
    previewCta.textContent = cta;
    previewCta.style.background = accent;
    previewAccentBar.style.background = accent;

    const modeMap = { biolinks: 'Bio Page', vcard: 'vCard', wifi: 'WiFi', form: 'Form', redirect: 'Dynamic' };
    previewFeatureTag.textContent = [modeMap[qrModeInput.value] || 'Dynamic', dotStyleInput.value].join(' · ');
    updateScanabilityMeter();
  }

  async function refreshPreviewQr() {
    updatePreviewMeta();
    const slug = slugInput.value.trim() || 'preview-link';
    const text =
      qrModeInput.value === 'wifi'
        ? `WIFI:T:${wifiEncInput.value};S:${wifiSsidInput.value || 'MyWiFi'};P:${wifiPassInput.value || ''};;`
        : `${state.baseUrl}/r/${slug}`;

    try {
      const res = await fetch('/api/preview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, style: currentStylePayload() }),
      });
      if (res.ok) previewQrContainer.innerHTML = await res.text();
    } catch {
      // ignore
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
    geoRulesList.innerHTML = '';
    langRulesList.innerHTML = '';
    clearLogoImage();
    setActiveType('url');
    folderInput.value = 'Default';
    dotStyleInput.value = 'rounded';
    eyeStyleInput.value = 'rounded';
    frameStyleInput.value = 'clean';
    fgColorInput.value = '#141413';
    fgColor2Input.value = '#0D9488';
    eyeColorInput.value = '#141413';
    bgColorInput.value = '#FFFFFF';
    accentColorInput.value = '#0D9488';
    gradientEnabledInput.checked = false;
    gradientDirectionInput.value = 'diagonal';
    quietZoneInput.value = 'normal';
    logoShapeInput.value = 'rounded';
    logoSizeInput.value = 'medium';
    logoTextInput.value = '';
    ctaTextInput.value = 'SCAN ME';
    abSplitInput.value = '50';
    timeStartInput.value = '9';
    timeEndInput.value = '18';
    splashDelayInput.value = '3';
    formCustomLabelInput.value = 'Message / Query';
    formThankYouInput.value = 'Thank you! Your response has been recorded.';
    formAskPhoneInput.checked = true;
    formAskEmailInput.checked = true;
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
    folderInput.value = item.folder || 'Default';
    categoryInput.value = item.category || 'General';
    tagsInput.value = (item.tags || []).join(', ');
    slugInput.value = item.slug;

    bioLinksList.innerHTML = '';
    geoRulesList.innerHTML = '';
    langRulesList.innerHTML = '';

    if (item.qrMode === 'biolinks') {
      setActiveType('biolinks');
      bioSubtitleInput.value = item.bioSubtitle || '';
      bioCustomCssInput.value = item.bioCustomCss || '';
      (item.bioLinks || []).forEach((b) => addBioRow(b.label, b.url));
    } else if (item.qrMode === 'vcard') {
      setActiveType('vcard');
      vcNameInput.value = item.vcard?.fullName || '';
      vcRoleInput.value = item.vcard?.role || '';
      vcCompanyInput.value = item.vcard?.company || '';
      vcPhoneInput.value = item.vcard?.phone || '';
      vcEmailInput.value = item.vcard?.email || '';
      vcWebsiteInput.value = item.vcard?.website || '';
      vcAddressInput.value = item.vcard?.address || '';
    } else if (item.qrMode === 'wifi') {
      setActiveType('wifi');
      wifiSsidInput.value = item.wifi?.ssid || '';
      wifiPassInput.value = item.wifi?.password || '';
      wifiEncInput.value = item.wifi?.encryption || 'WPA';
    } else if (item.qrMode === 'form') {
      setActiveType('form');
      formSubtitleInput.value = item.formConfig?.subtitle || '';
      formCustomLabelInput.value = item.formConfig?.customFieldLabel || 'Message / Query';
      formThankYouInput.value = item.formConfig?.thankYouMessage || 'Thank you! Your response has been recorded.';
      formAskPhoneInput.checked = item.formConfig?.askPhone !== false;
      formAskEmailInput.checked = item.formConfig?.askEmail !== false;
    } else {
      setActiveType('url');
      targetUrlInput.value = item.targetUrl || '';
    }

    (item.countryRules || []).forEach((g) => addGeoRow(g.countryCode, g.url));
    (item.languageRules || []).forEach((l) => addLangRow(l.langCode, l.url));
    androidUrlInput.value = item.androidUrl || '';
    iosUrlInput.value = item.iosUrl || '';
    timeStartInput.value = item.timeRouting?.startHour ?? 9;
    timeEndInput.value = item.timeRouting?.endHour ?? 18;
    timeActiveUrlInput.value = item.timeRouting?.activeUrl || '';
    abTestUrlInput.value = item.abTestUrl || '';
    abSplitInput.value = item.abSplitPercent || 50;
    splashEnabledInput.checked = Boolean(item.splashPage?.enabled);
    splashHeadlineInput.value = item.splashPage?.headline || '';
    splashMessageInput.value = item.splashPage?.message || '';
    splashDelayInput.value = item.splashPage?.delaySec || 3;
    startsAtInput.value = item.startsAt ? new Date(item.startsAt).toISOString().slice(0, 16) : '';
    expiresAtInput.value = item.expiresAt ? new Date(item.expiresAt).toISOString().slice(0, 16) : '';
    fallbackUrlInput.value = item.fallbackUrl || '';
    maxScansInput.value = item.maxScans || '';
    burnAfterScanInput.checked = item.maxScans === 1;
    blockBotsInput.checked = Boolean(item.blockBots);
    anonymizeIpInput.checked = Boolean(item.anonymizeIp);
    webhookUrlInput.value = item.webhookUrl || '';
    ga4IdInput.value = item.trackingPixel?.ga4Id || '';
    metaPixelIdInput.value = item.trackingPixel?.metaPixelId || '';
    utmSourceInput.value = item.utm?.source || '';
    utmMediumInput.value = item.utm?.medium || '';
    utmCampaignInput.value = item.utm?.campaign || '';
    pinInput.value = '';

    applyStyleObject(item.style || {});

    formModeBadge.textContent = `Editing /r/${item.slug}`;
    formHeading.textContent = 'Update Destination & Design';
    submitBtn.textContent = 'Save Dynamic Changes';
    cancelEditBtn.classList.remove('hidden');
    slugFieldWrapper.classList.add('hidden');
    removePinRow.classList.toggle('hidden', !item.hasPin);
    removePinCheckbox.checked = false;

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function svgToImage(svgText) {
    const blob = new Blob([svgText], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    await new Promise((resolve, reject) => { img.onload = resolve; img.onerror = reject; img.src = url; });
    URL.revokeObjectURL(url);
    return img;
  }

  async function downloadStyledPng(item) {
    try {
      showToast('Exporting high-res styled PNG…');
      const res = await fetch(`/api/qrs/${item.id}/image`);
      if (!res.ok) throw new Error('Could not load QR SVG');
      const img = await svgToImage(await res.text());
      const canvas = document.createElement('canvas');
      canvas.width = 1024;
      canvas.height = 1024;
      canvas.getContext('2d').drawImage(img, 0, 0, 1024, 1024);
      const link = document.createElement('a');
      link.download = `qrshift-${item.slug}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
      showToast('Styled PNG downloaded!');
    } catch (err) {
      showToast(err.message || 'PNG export failed');
    }
  }

  async function downloadBrandedPoster(item) {
    try {
      showToast('Rendering clean print card…');
      const res = await fetch(`/api/qrs/${item.id}/image`);
      if (!res.ok) throw new Error('Could not load QR SVG');
      const qrImg = await svgToImage(await res.text());

      const canvas = document.createElement('canvas');
      canvas.width = 900;
      canvas.height = 1040;
      const ctx = canvas.getContext('2d');

      const st = item.style || {};
      const accent = st.accentColor || '#0D9488';
      const frame = st.frameStyle || 'clean';
      const cta = (st.ctaText || 'SCAN ME').toUpperCase();

      ctx.fillStyle = frame === 'dark' ? '#141413' : '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      if (frame === 'banner') {
        ctx.fillStyle = accent;
        ctx.fillRect(0, 0, canvas.width, 155);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '700 46px "Space Grotesk", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(item.title.slice(0, 30), canvas.width / 2, 95);
      } else {
        if (frame !== 'minimal') {
          ctx.fillStyle = accent;
          ctx.fillRect(0, 0, canvas.width, 26);
          ctx.strokeStyle = frame === 'dark' ? '#2A2A27' : '#E4E1D8';
          ctx.lineWidth = 4;
          ctx.strokeRect(2, 2, canvas.width - 4, canvas.height - 4);
        }
        ctx.fillStyle = frame === 'dark' ? '#FFFFFF' : '#141413';
        ctx.font = '700 46px "Space Grotesk", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(item.title.slice(0, 30), canvas.width / 2, 122);
      }

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.roundRect(126, 178, 648, 648, 28);
      ctx.fill();
      ctx.drawImage(qrImg, 140, 192, 620, 620);

      const pillW = 390;
      const pillH = 78;
      const pillX = (canvas.width - pillW) / 2;
      const pillY = 885;
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.roundRect(pillX, pillY, pillW, pillH, 39);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 32px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(cta, canvas.width / 2, pillY + 50);

      const link = document.createElement('a');
      link.download = `qrshift-card-${item.slug}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
      showToast('Clean print card downloaded!');
    } catch (err) {
      showToast(err.message || 'Failed to export card');
    }
  }

  async function printA4StickerSheet(item) {
    try {
      const res = await fetch(`/api/qrs/${item.id}/image`);
      if (!res.ok) throw new Error('Could not load QR SVG');
      const svgText = await res.text();
      const accent = item.style?.accentColor || '#0D9488';
      const cta = escapeHtml((item.style?.ctaText || 'SCAN ME').toUpperCase());
      const title = escapeHtml(item.title.slice(0, 26));

      const cells = Array.from({ length: 12 })
        .map(() => `<div class="sticker"><div class="st-title">${title}</div><div class="st-qr">${svgText}</div><div class="st-cta">${cta}</div></div>`)
        .join('');

      const win = window.open('', '_blank');
      if (!win) return showToast('Allow popups to print A4 sheet.');
      win.document.write(`<!DOCTYPE html><html><head><title>A4 Sticker Sheet — ${title}</title><style>
        @page { size: A4; margin: 10mm; }
        body { font-family: sans-serif; margin: 0; }
        .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8mm; }
        .sticker { border: 1px dashed #ccc; border-radius: 10px; padding: 8px; text-align: center; page-break-inside: avoid; }
        .st-title { font-weight: 700; font-size: 12px; margin-bottom: 6px; color: #141413; }
        .st-qr svg { width: 130px; height: 130px; display: block; margin: 0 auto 6px; }
        .st-cta { display: inline-block; background: ${accent}; color: #fff; font-size: 10px; font-weight: 700; padding: 3px 12px; border-radius: 99px; }
      </style></head><body><div class="grid">${cells}</div><script>window.onload=function(){window.print();};</script></body></html>`);
      win.document.close();
    } catch (err) {
      showToast(err.message || 'Print sheet failed');
    }
  }

  function openResponsesModal(item) {
    analyticsEyebrow.textContent = 'QR Form Lead & Feedback Responses';
    analyticsTitle.textContent = `${item.title} (${(item.formResponses || []).length} responses)`;
    const rows = (item.formResponses || [])
      .slice().reverse()
      .map((r) => `<tr><td>${new Date(r.submittedAt).toLocaleString()}</td><td><strong>${escapeHtml(r.name)}</strong></td><td>${escapeHtml(r.phone || '—')}</td><td>${escapeHtml(r.email || '—')}</td><td style="white-space:normal;max-width:220px">${escapeHtml(r.message || '—')}</td><td class="ip-cell">${escapeHtml(r.ip || '—')}</td></tr>`)
      .join('');

    analyticsBody.innerHTML = `
      <div class="analytics-toolbar"><a class="btn btn-accent btn-sm" href="/api/qrs/${item.id}/responses.csv" download>Download Leads CSV</a></div>
      <div class="chart-box">
        ${rows ? `<div class="table-scroll"><table class="scan-log-table"><thead><tr><th>Time</th><th>Name</th><th>Phone</th><th>Email</th><th>Response</th><th>IP</th></tr></thead><tbody>${rows}</tbody></table></div>` : '<p class="muted" style="margin:0">No form submissions yet.</p>'}
      </div>
    `;
    analyticsModal.classList.remove('hidden');
  }

  function openAnalytics(item) {
    analyticsEyebrow.textContent = 'Real-Time Scanner IP & Geo Analytics';
    analyticsTitle.textContent = item.title;
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400_000);
      const key = d.toISOString().slice(0, 10);
      days.push({ label: d.toLocaleDateString(undefined, { weekday: 'short' }), count: Number(item.dailyStats?.[key] || 0) });
    }
    const maxDay = Math.max(1, ...days.map((d) => d.count));

    const devices = {};
    const locations = {};
    const topIps = {};
    (item.recentScans || []).forEach((s) => {
      devices[s.device || 'Other'] = (devices[s.device || 'Other'] || 0) + 1;
      const loc = [s.city, s.country].filter(Boolean).join(', ') || 'Unknown';
      locations[loc] = (locations[loc] || 0) + 1;
      topIps[s.ip || 'Unknown'] = (topIps[s.ip || 'Unknown'] || 0) + 1;
    });

    const renderPills = (obj, max = 5) => {
      const entries = Object.entries(obj);
      if (!entries.length) return '<span class="muted">No data yet</span>';
      return entries.sort((a, b) => b[1] - a[1]).slice(0, max).map(([k, v]) => `<span class="mini-badge">${escapeHtml(k)}: <strong>${v}</strong></span>`).join('');
    };

    const recentRows = (item.recentScans || [])
      .slice().reverse().slice(0, 30)
      .map((s) => {
        const loc = [s.city, s.country].filter(Boolean).join(', ') || '—';
        return `<tr><td>${new Date(s.timestamp).toLocaleString()}</td><td class="ip-cell">${escapeHtml(s.ip || 'Unknown')}</td><td>${escapeHtml(loc)}</td><td>${escapeHtml(s.device)} · ${escapeHtml(s.os)} (${escapeHtml(s.browser)})</td><td><span class="mini-badge">${escapeHtml(s.routedTo || 'default')}</span></td></tr>`;
      }).join('');

    analyticsBody.innerHTML = `
      <div class="analytics-toolbar">
        <a class="btn btn-accent btn-sm" href="/api/qrs/${item.id}/export.csv" download>Download CSV (with IPs)</a>
        <button type="button" class="btn btn-danger-ghost btn-sm" id="resetStatsBtn">Reset Analytics</button>
      </div>
      <div class="analytics-kpis">
        <div class="analytics-kpi"><span>Total Scans</span><strong>${item.scanCount}</strong></div>
        <div class="analytics-kpi"><span>Unique Scanners (IPs)</span><strong>${item.uniqueScans || 0}</strong></div>
        <div class="analytics-kpi"><span>Status</span><strong>${item.isActive ? 'Active' : 'Paused'}</strong></div>
        <div class="analytics-kpi"><span>Last Scanned</span><strong style="font-size:13.5px">${item.lastScannedAt ? new Date(item.lastScannedAt).toLocaleDateString() : 'Never'}</strong></div>
      </div>
      <div class="chart-box">
        <h3>Last 7 Days Scan Activity</h3>
        <div class="bar-chart">
          ${days.map((d) => `<div class="bar-col"><span class="bar-count">${d.count}</span><div class="bar-fill" style="height:${Math.max(6, Math.round((d.count / maxDay) * 76))}px"></div><span class="bar-day">${d.label}</span></div>`).join('')}
        </div>
      </div>
      <div class="breakdown-grid">
        <div class="chart-box" style="margin:0"><h3>Top Scanner IPs</h3><div class="pill-list">${renderPills(topIps)}</div></div>
        <div class="chart-box" style="margin:0"><h3>Locations</h3><div class="pill-list">${renderPills(locations)}</div></div>
        <div class="chart-box" style="margin:0"><h3>Devices</h3><div class="pill-list">${renderPills(devices)}</div></div>
      </div>
      <div class="chart-box">
        <h3>Scanner IP &amp; Activity Log (Latest 30)</h3>
        ${recentRows ? `<div class="table-scroll"><table class="scan-log-table"><thead><tr><th>Time</th><th>IP Address</th><th>Location</th><th>Device / OS</th><th>Route</th></tr></thead><tbody>${recentRows}</tbody></table></div>` : '<p class="muted" style="margin:0">Scan this QR code to see live IP addresses &amp; locations.</p>'}
      </div>
    `;

    $('resetStatsBtn').addEventListener('click', async () => {
      if (!confirm('Reset all scan counts and IP logs for this QR code?')) return;
      try { await apiFetch(`/api/qrs/${item.id}/reset-stats`, { method: 'POST' }); analyticsModal.classList.add('hidden'); showToast('Analytics reset!'); await loadQrs(); }
      catch (err) { showToast(err.message); }
    });

    analyticsModal.classList.remove('hidden');
  }

  function renderLibrary() {
    if (!state.items.length) {
      qrGrid.innerHTML = `<div class="empty-state">No QR codes yet for this account. Create your first dynamic QR in the Studio above!</div>`;
      return;
    }

    qrGrid.innerHTML = state.items
      .map((item) => {
        const destPreview =
          item.qrMode === 'biolinks' ? `Bio Page (${(item.bioLinks || []).length} links)`
            : item.qrMode === 'vcard' ? `vCard: ${item.vcard?.fullName || item.title}`
            : item.qrMode === 'wifi' ? `WiFi: ${item.wifi?.ssid || ''}`
            : item.qrMode === 'form' ? `Lead Form (${(item.formResponses || []).length} responses)`
            : item.targetUrl;

        return `
        <article class="qr-card ${item.isActive ? '' : 'paused'}" data-id="${item.id}">
          <div class="qr-card-top">
            <div class="qr-thumb">
              <img src="/api/qrs/${item.id}/image?v=${encodeURIComponent(item.updatedAt || '')}" alt="QR for ${escapeHtml(item.title)}" loading="lazy" />
            </div>
            <div class="qr-meta">
              <div class="qr-badges">
                <span class="mini-badge ${item.isActive ? 'active' : 'paused'}">${item.isActive ? 'Active' : 'Paused'}</span>
                <span class="mini-badge">${escapeHtml(item.folder || 'Default')}</span>
                ${item.qrMode !== 'redirect' ? `<span class="mini-badge pro">${escapeHtml(item.qrMode)}</span>` : ''}
                ${item.hasPin ? '<span class="mini-badge pin">PIN</span>' : ''}
                ${item.blockBots ? '<span class="mini-badge pro">Anti-Bot</span>' : ''}
                ${item.anonymizeIp ? '<span class="mini-badge pro">Private IP</span>' : ''}
                ${item.webhookUrl ? '<span class="mini-badge pro">Webhook</span>' : ''}
                ${(item.tags || []).slice(0, 2).map((t) => `<span class="mini-badge">#${escapeHtml(t)}</span>`).join('')}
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
            ${item.qrMode === 'form' ? `<button type="button" class="btn btn-accent btn-sm" data-action="responses">Leads (${(item.formResponses || []).length})</button>` : ''}
            <button type="button" class="btn btn-ghost btn-sm" data-action="poster">Print Card</button>
            <button type="button" class="btn btn-ghost btn-sm" data-action="a4">A4 Sheet</button>
            <button type="button" class="btn btn-ghost btn-sm" data-action="png">PNG</button>
            <a class="btn btn-ghost btn-sm" href="/api/qrs/${item.id}/image?download=1" download>SVG</a>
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
      const fld = encodeURIComponent(filterFolder.value);
      const data = await apiFetch(`/api/qrs?q=${q}&category=${cat}&folder=${fld}`);
      state.baseUrl = data.baseUrl || window.location.origin;
      state.items = data.items || [];
      slugPrefix.textContent = `${state.baseUrl.replace(/^https?:\/\//, '')}/r/`;

      const currentFolder = filterFolder.value;
      filterFolder.innerHTML =
        '<option value="All">All Folders</option>' +
        (data.folders || []).map((f) => `<option value="${escapeHtml(f)}">${escapeHtml(f)}</option>`).join('');
      if ([...filterFolder.options].some((o) => o.value === currentFolder)) filterFolder.value = currentFolder;

      $('kpiTotal').textContent = data.summary.totalCodes;
      $('kpiActive').textContent = data.summary.activeCodes;
      $('kpiScans').textContent = data.summary.totalScans;
      $('kpiUnique').textContent = data.summary.uniqueScanners ?? 0;

      renderLibrary();
      updatePreviewMeta();
    } catch (err) {
      if (!err.message.includes('sign in') && !err.message.includes('Authentication')) {
        qrGrid.innerHTML = `<div class="empty-state">${escapeHtml(err.message)}</div>`;
      }
    }
  }

  async function checkHealthAndAuth() {
    try {
      const h = await fetch('/api/health').then((r) => r.json());
      dbStatus.textContent = h.status === 'ok' ? 'MongoDB Connected' : 'DB Disconnected';
      dbStatus.classList.add(h.status === 'ok' ? 'ok' : 'err');
    } catch {
      dbStatus.textContent = 'Server Offline';
      dbStatus.classList.add('err');
    }

    try {
      const auth = await fetch('/api/auth/status').then((r) => r.json());
      state.authMode = auth.authMode || 'open';

      if (state.authMode === 'firebase' && auth.firebaseConfig) {
        initFirebaseSdk(auth.firebaseConfig);
      }

      updateSignedInBadge(auth.user);

      if (auth.authEnabled && !auth.authenticated) {
        showAuthModal();
      } else {
        await loadQrs();
      }
    } catch {
      // ignore
    }
  }

  typeTabs.addEventListener('click', (e) => {
    const btn = e.target.closest('.type-tab');
    if (btn) setActiveType(btn.dataset.type);
  });

  $('addBioRowBtn').addEventListener('click', () => addBioRow());
  $('addGeoRowBtn').addEventListener('click', () => addGeoRow());
  $('addLangRowBtn').addEventListener('click', () => addLangRow());
  [waPhoneInput, waMsgInput].forEach((el) => el.addEventListener('input', syncWhatsappUrl));
  [upiIdInput, upiNameInput, upiAmountInput].forEach((el) => el.addEventListener('input', syncUpiUrl));

  logoFileInput.addEventListener('change', (e) => handleLogoFile(e.target.files?.[0]));
  clearLogoBtn.addEventListener('click', clearLogoImage);

  $('saveTemplateBtn').addEventListener('click', () => {
    localStorage.setItem(TEMPLATE_KEY, JSON.stringify(currentStylePayload()));
    refreshTemplateButton();
    showToast('Design template saved!');
  });

  applyTemplateBtn.addEventListener('click', () => {
    try { applyStyleObject(JSON.parse(localStorage.getItem(TEMPLATE_KEY) || '{}')); showToast('Template applied!'); }
    catch { showToast('No template found.'); }
  });

  burnAfterScanInput.addEventListener('change', () => { maxScansInput.value = burnAfterScanInput.checked ? '1' : ''; });

  $('openBulkBtn').addEventListener('click', () => bulkModal.classList.remove('hidden'));
  $('closeBulkBtn').addEventListener('click', () => bulkModal.classList.add('hidden'));
  bulkModal.addEventListener('click', (e) => { if (e.target === bulkModal) bulkModal.classList.add('hidden'); });

  bulkForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const lines = bulkTextarea.value.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const entries = lines.map((line) => {
      const [title, targetUrl, slug] = line.split(',').map((s) => (s || '').trim());
      return { title, targetUrl, slug };
    });
    if (!entries.length) return showToast('Enter at least 1 line.');

    bulkSubmitBtn.disabled = true;
    try {
      const res = await apiFetch('/api/qrs/bulk', {
        method: 'POST',
        body: JSON.stringify({ folder: bulkFolderInput.value.trim() || 'Bulk', style: currentStylePayload(), entries }),
      });
      bulkModal.classList.add('hidden');
      bulkTextarea.value = '';
      showToast(`Created ${res.createdCount} dynamic QR codes!`);
      await loadQrs();
    } catch (err) {
      showToast(err.message);
    } finally {
      bulkSubmitBtn.disabled = false;
    }
  });

  authForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    setAuthMessage('', '');
    try {
      await apiFetch('/api/auth/login', { method: 'POST', body: JSON.stringify({ passcode: passcodeInput.value }) });
      hideAuthModal();
      showToast('Studio unlocked!');
      await loadQrs();
    } catch (err) {
      setAuthMessage(err.message);
    }
  });

  logoutBtn.addEventListener('click', async () => {
    try {
      if (state.fbAuthInstance) await state.fbAuthInstance.signOut();
    } catch {
      // ignore
    }
    await fetch('/api/auth/logout', { method: 'POST' });
    state.items = [];
    updateSignedInBadge(null);
    qrGrid.innerHTML = '<div class="empty-state">Signed out. Sign in to view your QR codes.</div>';
    $('kpiTotal').textContent = '0';
    $('kpiActive').textContent = '0';
    $('kpiScans').textContent = '0';
    $('kpiUnique').textContent = '0';
    showAuthModal();
  });

  qrForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const editId = editIdInput.value;
    const qrMode = qrModeInput.value;

    const payload = {
      title: titleInput.value.trim(),
      folder: folderInput.value.trim() || 'Default',
      category: categoryInput.value,
      tags: tagsInput.value.trim(),
      qrMode,
      targetUrl: qrMode === 'redirect' ? targetUrlInput.value.trim() : '',
      wifi: qrMode === 'wifi' ? { ssid: wifiSsidInput.value.trim(), password: wifiPassInput.value.trim(), encryption: wifiEncInput.value } : {},
      bioSubtitle: qrMode === 'biolinks' ? bioSubtitleInput.value.trim() : '',
      bioCustomCss: qrMode === 'biolinks' ? bioCustomCssInput.value : '',
      bioLinks: qrMode === 'biolinks' ? collectBioLinks() : [],
      vcard: qrMode === 'vcard' ? {
        fullName: vcNameInput.value.trim(), role: vcRoleInput.value.trim(), company: vcCompanyInput.value.trim(),
        phone: vcPhoneInput.value.trim(), email: vcEmailInput.value.trim(), website: vcWebsiteInput.value.trim(), address: vcAddressInput.value.trim(),
      } : {},
      formConfig: qrMode === 'form' ? {
        subtitle: formSubtitleInput.value.trim(),
        askPhone: formAskPhoneInput.checked,
        askEmail: formAskEmailInput.checked,
        customFieldLabel: formCustomLabelInput.value.trim() || 'Message / Query',
        thankYouMessage: formThankYouInput.value.trim() || 'Thank you! Your response has been recorded.',
      } : {},
      androidUrl: androidUrlInput.value.trim(),
      iosUrl: iosUrlInput.value.trim(),
      countryRules: collectGeoRules(),
      languageRules: collectLangRules(),
      timeRouting: { startHour: Number(timeStartInput.value || 9), endHour: Number(timeEndInput.value || 18), activeUrl: timeActiveUrlInput.value.trim() },
      abTestUrl: abTestUrlInput.value.trim(),
      abSplitPercent: abTestUrlInput.value.trim() ? Number(abSplitInput.value || 50) : 0,
      splashPage: {
        enabled: splashEnabledInput.checked,
        headline: splashHeadlineInput.value.trim(),
        message: splashMessageInput.value.trim(),
        delaySec: Number(splashDelayInput.value || 3),
      },
      startsAt: startsAtInput.value ? new Date(startsAtInput.value).toISOString() : null,
      expiresAt: expiresAtInput.value ? new Date(expiresAtInput.value).toISOString() : null,
      fallbackUrl: fallbackUrlInput.value.trim(),
      maxScans: burnAfterScanInput.checked ? 1 : maxScansInput.value ? Number(maxScansInput.value) : null,
      blockBots: blockBotsInput.checked,
      anonymizeIp: anonymizeIpInput.checked,
      webhookUrl: webhookUrlInput.value.trim(),
      trackingPixel: { ga4Id: ga4IdInput.value.trim(), metaPixelId: metaPixelIdInput.value.trim() },
      utm: { source: utmSourceInput.value.trim(), medium: utmMediumInput.value.trim(), campaign: utmCampaignInput.value.trim() },
      style: currentStylePayload(),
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
    if (action === 'copy') { await navigator.clipboard.writeText(item.shortUrl); showToast('Short link copied!'); }
    else if (action === 'edit') populateEditForm(item);
    else if (action === 'analytics') openAnalytics(item);
    else if (action === 'responses') openResponsesModal(item);
    else if (action === 'poster') downloadBrandedPoster(item);
    else if (action === 'a4') printA4StickerSheet(item);
    else if (action === 'png') downloadStyledPng(item);
    else if (action === 'clone') {
      try { await apiFetch(`/api/qrs/${item.id}/clone`, { method: 'POST' }); showToast('Cloned!'); await loadQrs(); }
      catch (err) { showToast(err.message); }
    } else if (action === 'toggle') {
      try { await apiFetch(`/api/qrs/${item.id}`, { method: 'PATCH', body: JSON.stringify({ isActive: !item.isActive }) }); showToast(item.isActive ? 'QR paused' : 'QR resumed'); await loadQrs(); }
      catch (err) { showToast(err.message); }
    } else if (action === 'delete') {
      if (!confirm(`Delete "${item.title}"? Printed copies will stop working.`)) return;
      try { await apiFetch(`/api/qrs/${item.id}`, { method: 'DELETE' }); showToast('Deleted'); await loadQrs(); }
      catch (err) { showToast(err.message); }
    }
  });

  [
    titleInput, slugInput, dotStyleInput, eyeStyleInput, frameStyleInput,
    fgColorInput, fgColor2Input, eyeColorInput, bgColorInput, accentColorInput,
    gradientEnabledInput, gradientDirectionInput, quietZoneInput,
    logoShapeInput, logoSizeInput, logoTextInput, ctaTextInput, pinInput,
    wifiSsidInput, wifiPassInput, wifiEncInput, blockBotsInput, splashEnabledInput,
  ].forEach((el) => {
    el.addEventListener('input', schedulePreview);
    el.addEventListener('change', schedulePreview);
  });

  let searchTimer = null;
  searchInput.addEventListener('input', () => { clearTimeout(searchTimer); searchTimer = setTimeout(loadQrs, 250); });
  filterCategory.addEventListener('change', loadQrs);
  filterFolder.addEventListener('change', loadQrs);

  $('resetFormBtn').addEventListener('click', () => { resetForm(); titleInput.focus(); });
  cancelEditBtn.addEventListener('click', resetForm);
  closeAnalyticsBtn.addEventListener('click', () => analyticsModal.classList.add('hidden'));
  analyticsModal.addEventListener('click', (e) => { if (e.target === analyticsModal) analyticsModal.classList.add('hidden'); });

  renderPresets();
  refreshTemplateButton();
  refreshPreviewQr();
  checkHealthAndAuth();

  // --- Privacy & Security Center Modal ---
  $('openPrivacyBtn').addEventListener('click', () => privacyModal.classList.remove('hidden'));
  $('closePrivacyBtn').addEventListener('click', () => privacyModal.classList.add('hidden'));
  privacyModal.addEventListener('click', (e) => { if (e.target === privacyModal) privacyModal.classList.add('hidden'); });

  $('exportMyDataBtn').addEventListener('click', () => {
    window.location.href = '/api/account/export';
    showToast('Downloading your personal JSON backup…');
  });

  $('clearAllLogsBtn').addEventListener('click', async () => {
    if (!confirm('Clear all scan IP logs across your QR codes? Your QR codes will remain active.')) return;
    try {
      await apiFetch('/api/account/clear-logs', { method: 'POST' });
      showToast('All scan IP logs cleared.');
      privacyModal.classList.add('hidden');
      await loadQrs();
    } catch (err) {
      showToast(err.message);
    }
  });

  $('deleteAllDataBtn').addEventListener('click', async () => {
    if (!confirm('Permanently delete ALL of your QR codes, analytics, and form leads? This cannot be undone.')) return;
    try {
      await apiFetch('/api/account/data', { method: 'DELETE' });
      showToast('All your QR data has been permanently deleted.');
      privacyModal.classList.add('hidden');
      await loadQrs();
    } catch (err) {
      showToast(err.message);
    }
  });
})();

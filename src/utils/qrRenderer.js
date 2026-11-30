const QRCode = require('qrcode');
const { escapeHtml } = require('./security');

function isFinderZone(r, c, size) {
  const inTopLeft = r < 7 && c < 7;
  const inTopRight = r < 7 && c >= size - 7;
  const inBottomLeft = r >= size - 7 && c < 7;
  return inTopLeft || inTopRight || inBottomLeft;
}

function isCenterLogoZone(r, c, size, hasLogo, logoSize = 'medium') {
  if (!hasLogo) return false;
  const center = (size - 1) / 2;
  const factor = logoSize === 'large' ? 0.17 : logoSize === 'small' ? 0.12 : 0.145;
  const radius = Math.max(2.3, size * factor);
  return Math.abs(r - center) <= radius && Math.abs(c - center) <= radius;
}

function renderFinderEye(x, y, modSize, eyeStyle, eyeColor, bgColor) {
  const outer = modSize * 7;
  const mid = modSize * 5;
  const inner = modSize * 3;
  const mOff = modSize;
  const iOff = modSize * 2;
  const cx = x + outer / 2;
  const cy = y + outer / 2;

  if (eyeStyle === 'circle') {
    return [
      `<circle cx="${cx}" cy="${cy}" r="${outer / 2}" fill="${eyeColor}" />`,
      `<circle cx="${cx}" cy="${cy}" r="${mid / 2}" fill="${bgColor}" />`,
      `<circle cx="${cx}" cy="${cy}" r="${inner / 2}" fill="${eyeColor}" />`,
    ].join('');
  }

  if (eyeStyle === 'leaf') {
    const leafPath = (px, py, w, r) =>
      `M ${px + r} ${py} H ${px + w} V ${py + w - r} Q ${px + w} ${py + w} ${px + w - r} ${py + w} H ${px} V ${py + r} Q ${px} ${py} ${px + r} ${py} Z`;
    return [
      `<path d="${leafPath(x, y, outer, modSize * 2.4)}" fill="${eyeColor}" />`,
      `<path d="${leafPath(x + mOff, y + mOff, mid, modSize * 1.7)}" fill="${bgColor}" />`,
      `<path d="${leafPath(x + iOff, y + iOff, inner, modSize * 1.0)}" fill="${eyeColor}" />`,
    ].join('');
  }

  if (eyeStyle === 'dot-in-square') {
    return [
      `<rect x="${x}" y="${y}" width="${outer}" height="${outer}" rx="${modSize * 1.4}" fill="${eyeColor}" />`,
      `<rect x="${x + mOff}" y="${y + mOff}" width="${mid}" height="${mid}" rx="${modSize * 1.0}" fill="${bgColor}" />`,
      `<circle cx="${cx}" cy="${cy}" r="${inner / 2}" fill="${eyeColor}" />`,
    ].join('');
  }

  if (eyeStyle === 'cushion') {
    return [
      `<rect x="${x}" y="${y}" width="${outer}" height="${outer}" rx="${modSize * 2.5}" fill="${eyeColor}" />`,
      `<rect x="${x + mOff}" y="${y + mOff}" width="${mid}" height="${mid}" rx="${modSize * 1.8}" fill="${bgColor}" />`,
      `<rect x="${x + iOff}" y="${y + iOff}" width="${inner}" height="${inner}" rx="${modSize * 1.1}" fill="${eyeColor}" />`,
    ].join('');
  }

  const rOuter = eyeStyle === 'rounded' ? modSize * 1.7 : 0;
  const rMid = eyeStyle === 'rounded' ? modSize * 1.15 : 0;
  const rInner = eyeStyle === 'rounded' ? modSize * 0.8 : 0;

  return [
    `<rect x="${x}" y="${y}" width="${outer}" height="${outer}" rx="${rOuter}" fill="${eyeColor}" />`,
    `<rect x="${x + mOff}" y="${y + mOff}" width="${mid}" height="${mid}" rx="${rMid}" fill="${bgColor}" />`,
    `<rect x="${x + iOff}" y="${y + iOff}" width="${inner}" height="${inner}" rx="${rInner}" fill="${eyeColor}" />`,
  ].join('');
}

function renderModule(x, y, s, dotStyle, fill, neighbors = {}) {
  const pad = s * 0.08;
  const d = s - pad * 2;
  const cx = x + s / 2;
  const cy = y + s / 2;

  switch (dotStyle) {
    case 'dots':
      return `<circle cx="${cx.toFixed(2)}" cy="${cy.toFixed(2)}" r="${(s * 0.43).toFixed(2)}" fill="${fill}" />`;

    case 'rounded':
      return `<rect x="${(x + pad).toFixed(2)}" y="${(y + pad).toFixed(2)}" width="${d.toFixed(2)}" height="${d.toFixed(2)}" rx="${(s * 0.34).toFixed(2)}" fill="${fill}" />`;

    case 'fluid': {
      // Connected liquid blobs: merge horizontally or vertically with adjacent dark modules
      const r = s * 0.44;
      const parts = [];
      parts.push(`<circle cx="${cx.toFixed(2)}" cy="${cy.toFixed(2)}" r="${r.toFixed(2)}" fill="${fill}" />`);
      if (neighbors.right) {
        parts.push(`<rect x="${cx.toFixed(2)}" y="${(cy - r).toFixed(2)}" width="${s.toFixed(2)}" height="${(r * 2).toFixed(2)}" fill="${fill}" />`);
      }
      if (neighbors.down) {
        parts.push(`<rect x="${(cx - r).toFixed(2)}" y="${cy.toFixed(2)}" width="${(r * 2).toFixed(2)}" height="${s.toFixed(2)}" fill="${fill}" />`);
      }
      return parts.join('');
    }

    case 'bars': {
      // Vertical connected pill bars
      const bw = s * 0.72;
      const bx = x + (s - bw) / 2;
      const ext = neighbors.down ? s * 0.18 : 0;
      return `<rect x="${bx.toFixed(2)}" y="${(y + pad * 0.5).toFixed(2)}" width="${bw.toFixed(2)}" height="${(s - pad + ext).toFixed(2)}" rx="${(bw / 2).toFixed(2)}" fill="${fill}" />`;
    }

    case 'diamond': {
      const half = s * 0.48;
      const pts = `${cx.toFixed(2)},${(cy - half).toFixed(2)} ${(cx + half).toFixed(2)},${cy.toFixed(2)} ${cx.toFixed(2)},${(cy + half).toFixed(2)} ${(cx - half).toFixed(2)},${cy.toFixed(2)}`;
      return `<polygon points="${pts}" fill="${fill}" />`;
    }

    case 'star': {
      // 4-point luxury sparkle star
      const outer = s * 0.49;
      const inner = s * 0.19;
      const pts = [
        `${cx.toFixed(2)},${(cy - outer).toFixed(2)}`,
        `${(cx + inner).toFixed(2)},${(cy - inner).toFixed(2)}`,
        `${(cx + outer).toFixed(2)},${cy.toFixed(2)}`,
        `${(cx + inner).toFixed(2)},${(cy + inner).toFixed(2)}`,
        `${cx.toFixed(2)},${(cy + outer).toFixed(2)}`,
        `${(cx - inner).toFixed(2)},${(cy + inner).toFixed(2)}`,
        `${(cx - outer).toFixed(2)},${cy.toFixed(2)}`,
        `${(cx - inner).toFixed(2)},${(cy - inner).toFixed(2)}`,
      ].join(' ');
      return `<polygon points="${pts}" fill="${fill}" />`;
    }

    case 'classy': {
      const r = (s * 0.45).toFixed(2);
      const x1 = (x + pad).toFixed(2);
      const y1 = (y + pad).toFixed(2);
      const x2 = (x + s - pad).toFixed(2);
      const y2 = (y + s - pad).toFixed(2);
      return `<path d="M ${x1} ${y1} H ${x2} V ${(y + s - pad - Number(r)).toFixed(2)} Q ${x2} ${y2} ${(x + s - pad - Number(r)).toFixed(2)} ${y2} H ${x1} Z" fill="${fill}" />`;
    }

    case 'square':
    default:
      return `<rect x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${(s + 0.15).toFixed(2)}" height="${(s + 0.15).toFixed(2)}" fill="${fill}" />`;
  }
}

function buildGradientDef(fgColor, fgColor2, direction = 'diagonal') {
  if (direction === 'radial') {
    return `<defs><radialGradient id="qrGrad" cx="50%" cy="50%" r="65%"><stop offset="0%" stop-color="${fgColor2}" /><stop offset="100%" stop-color="${fgColor}" /></radialGradient></defs>`;
  }
  const coords =
    direction === 'horizontal'
      ? 'x1="0%" y1="50%" x2="100%" y2="50%"'
      : direction === 'vertical'
      ? 'x1="50%" y1="0%" x2="50%" y2="100%"'
      : 'x1="0%" y1="0%" x2="100%" y2="100%"';
  return `<defs><linearGradient id="qrGrad" ${coords}><stop offset="0%" stop-color="${fgColor}" /><stop offset="100%" stop-color="${fgColor2}" /></linearGradient></defs>`;
}

function renderStyledQrSvg(text, style = {}, pixelSize = 512) {
  const qr = QRCode.create(String(text || 'https://qrshift.app'), {
    errorCorrectionLevel: 'H',
  });

  const count = qr.modules.size;
  const marginMods = style.quietZone === 'wide' ? 4 : style.quietZone === 'compact' ? 2 : 3;
  const totalMods = count + marginMods * 2;
  const modSize = pixelSize / totalMods;
  const offset = marginMods * modSize;

  const fgColor = style.fgColor || '#141413';
  const fgColor2 = style.fgColor2 || '#0D9488';
  const bgColor = style.bgColor || '#FFFFFF';
  const eyeColor = style.eyeColor || fgColor;
  const accentColor = style.accentColor || '#0D9488';
  const dotStyle = style.dotStyle || 'rounded';
  const eyeStyle = style.eyeStyle || 'rounded';
  const gradientEnabled = Boolean(style.gradientEnabled);
  const gradientDirection = style.gradientDirection || 'diagonal';
  const logoImage = style.logoImage || '';
  const logoText = (style.logoText || '').trim();
  const logoShape = style.logoShape === 'circle' ? 'circle' : 'rounded';
  const logoSize = ['small', 'medium', 'large'].includes(style.logoSize) ? style.logoSize : 'medium';
  const hasLogo = Boolean(logoImage || logoText);

  const fillRef = gradientEnabled ? 'url(#qrGrad)' : fgColor;
  const defs = gradientEnabled ? buildGradientDef(fgColor, fgColor2, gradientDirection) : '';
  const shapes = [];

  // 1. Background
  shapes.push(`<rect width="${pixelSize}" height="${pixelSize}" fill="${bgColor}" />`);

  // 2. Finder Eyes
  shapes.push(renderFinderEye(offset, offset, modSize, eyeStyle, eyeColor, bgColor));
  shapes.push(renderFinderEye(offset + (count - 7) * modSize, offset, modSize, eyeStyle, eyeColor, bgColor));
  shapes.push(renderFinderEye(offset, offset + (count - 7) * modSize, modSize, eyeStyle, eyeColor, bgColor));

  const isDarkData = (r, c) => {
    if (r < 0 || c < 0 || r >= count || c >= count) return false;
    if (isFinderZone(r, c, count)) return false;
    if (isCenterLogoZone(r, c, count, hasLogo, logoSize)) return false;
    return Boolean(qr.modules.get(r, c));
  };

  // 3. Data Modules
  for (let r = 0; r < count; r++) {
    for (let c = 0; c < count; c++) {
      if (!isDarkData(r, c)) continue;
      const x = offset + c * modSize;
      const y = offset + r * modSize;
      const neighbors = {
        right: isDarkData(r, c + 1),
        down: isDarkData(r + 1, c),
      };
      shapes.push(renderModule(x, y, modSize, dotStyle, fillRef, neighbors));
    }
  }

  // 4. Center Logo (Circle or Rounded Square, Image or Text)
  if (hasLogo) {
    const ratio = logoSize === 'large' ? 0.25 : logoSize === 'small' ? 0.18 : 0.215;
    const boxSize = Math.round(pixelSize * ratio);
    const bx = Math.round((pixelSize - boxSize) / 2);
    const by = Math.round((pixelSize - boxSize) / 2);
    const br = logoShape === 'circle' ? Math.round(boxSize / 2) : Math.round(boxSize * 0.22);
    const strokeW = Math.max(3, Math.round(pixelSize * 0.008));

    shapes.push(
      `<rect x="${bx}" y="${by}" width="${boxSize}" height="${boxSize}" rx="${br}" fill="#FFFFFF" stroke="${accentColor}" stroke-width="${strokeW}" />`
    );

    if (logoImage && /^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(logoImage)) {
      const pad = Math.round(boxSize * 0.11);
      const imgSize = boxSize - pad * 2;
      const imgRx = logoShape === 'circle' ? Math.round(imgSize / 2) : Math.round(br * 0.65);
      shapes.push(
        `<clipPath id="logoClip"><rect x="${bx + pad}" y="${by + pad}" width="${imgSize}" height="${imgSize}" rx="${imgRx}" /></clipPath>`
      );
      shapes.push(
        `<image href="${logoImage}" x="${bx + pad}" y="${by + pad}" width="${imgSize}" height="${imgSize}" preserveAspectRatio="xMidYMid slice" clip-path="url(#logoClip)" />`
      );
    } else if (logoText) {
      const fontSize = Math.round(boxSize * (logoText.length > 3 ? 0.27 : 0.37));
      shapes.push(
        `<text x="${pixelSize / 2}" y="${pixelSize / 2 + fontSize * 0.35}" text-anchor="middle" font-family="Space Grotesk, Arial, sans-serif" font-weight="700" font-size="${fontSize}" fill="${fgColor}">${escapeHtml(logoText)}</text>`
      );
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${pixelSize} ${pixelSize}" width="${pixelSize}" height="${pixelSize}">${defs}${shapes.join('')}</svg>`;
}

module.exports = { renderStyledQrSvg };

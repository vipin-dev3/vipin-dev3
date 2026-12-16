import * as simpleIcons from 'simple-icons';

const LINE_ICON_FALLBACKS = {
  linkedin: `
    <rect x="3" y="3" width="18" height="18" rx="4"/>
    <line x1="8" y1="11" x2="8" y2="16"/>
    <line x1="8" y1="8" x2="8.01" y2="8"/>
    <path d="M12 16v-5a2 2 0 0 1 4 0v5"/>
  `,
  globe: `
    <circle cx="12" cy="12" r="9"/>
    <path d="M3.6 9h16.8M3.6 15h16.8"/>
    <path d="M12 3a13 13 0 0 0 0 18M12 3a13 13 0 0 1 0 18"/>
  `,
  java: `
    <path d="M6 12h10a3 3 0 0 1 0 6H7a4 4 0 0 1-1-7.87"/>
    <path d="M8 20h8"/>
    <path d="M9 8c0-1.5 2-2 2-3.5"/>
    <path d="M13 8c0-1.5 2-2 2-3.5"/>
  `,
  openai: `
    <circle cx="12" cy="12" r="9"/>
    <circle cx="12" cy="12" r="5"/>
    <polygon points="12,8.5 15,10.2 15,13.8 12,15.5 9,13.8 9,10.2"/>
  `,
  shield: `
    <path d="M12 3l7 3v5c0 4.5-3 8.3-7 10-4-1.7-7-5.5-7-10V6l7-3z"/>
    <polyline points="9 12 11 14 15 10"/>
  `,
  analytics: `
    <rect x="4" y="13" width="3.5" height="7" rx="1"/>
    <rect x="10.25" y="8.5" width="3.5" height="11.5" rx="1"/>
    <rect x="16.5" y="4" width="3.5" height="16" rx="1"/>
  `,
  terminal: `
    <polyline points="4 17 10 11 4 5"/>
    <line x1="12" y1="19" x2="20" y2="19"/>
  `,
  code: `
    <polyline points="8 6 2 12 8 18"/>
    <polyline points="16 6 22 12 16 18"/>
    <line x1="14" y1="4" x2="10" y2="20"/>
  `,
};

function toSimpleIconExportName(slug) {
  if (!slug) return '';
  const cleaned = slug.replace(/[^a-zA-Z0-9]/g, '');
  return 'si' + cleaned.charAt(0).toUpperCase() + cleaned.slice(1).toLowerCase();
}

/**
 * Resolves a readable brand tint hex in light or dark mode.
 */
export function getBrandTint(slug, customIcon, fallbackColor, isDark = true) {
  if (customIcon === 'openai') return '#818CF8';
  if (customIcon === 'anthropic' || slug === 'anthropic') return '#D97757';
  if (customIcon === 'googlecloud' || slug === 'googlecloud') return '#4285F4';
  if (customIcon === 'linkedin') return isDark ? '#38BDF8' : '#0A66C2';
  if (customIcon === 'java') return '#F89820';

  const exportName = toSimpleIconExportName(slug);
  const icon = simpleIcons[exportName];
  if (!icon?.hex) return fallbackColor;

  const hex = icon.hex.toUpperCase();
  if (isDark && (hex === '000000' || hex === '0A0A0A' || hex === '181717' || hex === '191919' || hex === '092E20' || hex === '3C3C3D')) {
    return '#E2E8F0';
  }
  if (!isDark && hex === 'F7DF1E') return '#B45309';
  if (!isDark && hex === '61DAFB') return '#0284C7';
  return `#${hex}`;
}

/**
 * Renders a `simple-icons` vector logo or a crisp 24x24 geometric fallback icon.
 */
export function renderIconSvg(slug, customIcon, x, y, size, color) {
  const scale = size / 24;
  if (customIcon && LINE_ICON_FALLBACKS[customIcon]) {
    return `<g transform="translate(${x}, ${y}) scale(${scale.toFixed(4)})" fill="none" stroke="${color}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${LINE_ICON_FALLBACKS[customIcon]}</g>`;
  }

  const exportName = toSimpleIconExportName(slug);
  const icon = simpleIcons[exportName];
  if (icon && icon.path) {
    return `<g transform="translate(${x}, ${y}) scale(${scale.toFixed(4)})"><path d="${icon.path}" fill="${color}"/></g>`;
  }

  const fallback = LINE_ICON_FALLBACKS[slug] || LINE_ICON_FALLBACKS.code;
  return `<g transform="translate(${x}, ${y}) scale(${scale.toFixed(4)})" fill="none" stroke="${color}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${fallback}</g>`;
}

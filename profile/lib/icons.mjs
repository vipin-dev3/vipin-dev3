import * as simpleIcons from 'simple-icons';

// Simple line icon fallbacks (24x24 viewBox) for icons absent from simple-icons (e.g. LinkedIn, Globe)
const LINE_ICON_FALLBACKS = {
  linkedin: {
    type: 'stroke',
    elements: `
      <rect x="3" y="3" width="18" height="18" rx="4"/>
      <line x1="8" y1="11" x2="8" y2="16"/>
      <line x1="8" y1="8" x2="8.01" y2="8"/>
      <path d="M12 16v-5a2 2 0 0 1 4 0v5"/>
    `,
  },
  globe: {
    type: 'stroke',
    elements: `
      <circle cx="12" cy="12" r="9"/>
      <path d="M3.6 9h16.8M3.6 15h16.8"/>
      <path d="M12 3a13 13 0 0 0 0 18M12 3a13 13 0 0 1 0 18"/>
    `,
  },
  java: {
    type: 'stroke',
    elements: `
      <path d="M6 12h10a3 3 0 0 1 0 6H7a4 4 0 0 1-1-7.87"/>
      <path d="M8 20h8"/>
      <path d="M9 8c0-1.5 2-2 2-3.5"/>
      <path d="M13 8c0-1.5 2-2 2-3.5"/>
    `,
  },
  code: {
    type: 'stroke',
    elements: `
      <polyline points="8 6 2 12 8 18"/>
      <polyline points="16 6 22 12 16 18"/>
      <line x1="14" y1="4" x2="10" y2="20"/>
    `,
  },
};

function toSimpleIconExportName(slug) {
  if (!slug) return '';
  const cleaned = slug.replace(/[^a-zA-Z0-9]/g, '');
  return 'si' + cleaned.charAt(0).toUpperCase() + cleaned.slice(1).toLowerCase();
}

/**
 * Resolves a logo from `simple-icons` by slug or draws a crisp 24x24 line icon fallback.
 */
export function renderIconSvg(slug, customIcon, x, y, size, color) {
  const scale = size / 24;
  if (customIcon && LINE_ICON_FALLBACKS[customIcon]) {
    const fallback = LINE_ICON_FALLBACKS[customIcon];
    return `<g transform="translate(${x}, ${y}) scale(${scale.toFixed(4)})" fill="none" stroke="${color}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${fallback.elements}</g>`;
  }

  const exportName = toSimpleIconExportName(slug);
  const icon = simpleIcons[exportName];
  if (icon && icon.path) {
    return `<g transform="translate(${x}, ${y}) scale(${scale.toFixed(4)})"><path d="${icon.path}" fill="${color}"/></g>`;
  }

  const fallback = LINE_ICON_FALLBACKS[slug] || LINE_ICON_FALLBACKS.code;
  return `<g transform="translate(${x}, ${y}) scale(${scale.toFixed(4)})" fill="none" stroke="${color}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${fallback.elements}</g>`;
}

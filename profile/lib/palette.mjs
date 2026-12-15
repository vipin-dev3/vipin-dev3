/**
 * Light and Dark color palettes matching the spec.
 * Supports "red" (default Crimson Red from spec) and "blue" (Avatar Sky Blue) presets.
 */
export const PALETTES = {
  red: {
    light: {
      cardBg: '#FBF3EC',
      border: '#EAD3CC',
      text: '#1E0B0C',
      muted: '#7A5E5A',
      // Empty to full (5 standard graph levels)
      levels: ['#F1E2DD', '#F7C6BF', '#F08A80', '#E1141A', '#9A0B10'],
      // 7 photo shades (lightest foreground -> darkest structural details for crisp face contrast on light bg)
      photoShades: ['#F6DBD5', '#F4B8AF', '#EF8C82', '#E8534E', '#E1141A', '#B50D13', '#6E070B'],
      accent: '#E1141A',
      accentSoft: '#F7C6BF',
      badgeBg: '#F4E5DF',
      tileBg: '#F7EBE4',
      shine: '#FFFFFF',
    },
    dark: {
      cardBg: '#140A0B',
      border: '#2E1A1C',
      text: '#FBF3EC',
      muted: '#A98F8B',
      // Empty to full (5 standard graph levels)
      levels: ['#24100F', '#5A0D12', '#9A1218', '#E1141A', '#FF5A5E'],
      // 7 photo shades inverted for dark mode: deep shadow -> bright luminous highlights so face shines cleanly
      photoShades: ['#430A0E', '#6D0E14', '#9A1218', '#C8141A', '#EB3439', '#FF6E72', '#FFB6B3'],
      accent: '#FF5A5E',
      accentSoft: '#5A0D12',
      badgeBg: '#221213',
      tileBg: '#1B0E10',
      shine: '#FFDAD6',
    },
  },
  blue: {
    light: {
      cardBg: '#F2F6FC',
      border: '#D0DDF0',
      text: '#0A1628',
      muted: '#556987',
      levels: ['#E2EAF5', '#B4CEF4', '#6BA2F2', '#1E6AE5', '#0D3F9E'],
      photoShades: ['#D8E6FA', '#AFCBF5', '#7BA8EE', '#4784E6', '#1E6AE5', '#1349AD', '#092B6E'],
      accent: '#1E6AE5',
      accentSoft: '#B4CEF4',
      badgeBg: '#E6EEF9',
      tileBg: '#EAEFF8',
      shine: '#FFFFFF',
    },
    dark: {
      cardBg: '#090F1A',
      border: '#1B2A42',
      text: '#F0F5FC',
      muted: '#8DA3C4',
      levels: ['#131F33', '#153973', '#1C57B8', '#2F7DF6', '#74AEFF'],
      photoShades: ['#132747', '#173C75', '#1E54AD', '#286EE0', '#4A8CF5', '#7FB3FF', '#C2DBFF'],
      accent: '#5CA0FF',
      accentSoft: '#153973',
      badgeBg: '#111C2E',
      tileBg: '#0F1827',
      shine: '#E3EEFF',
    },
  },
};

export function getPalette(accent = 'red', mode = 'dark') {
  const preset = PALETTES[accent] || PALETTES.red;
  return preset[mode] || preset.dark;
}

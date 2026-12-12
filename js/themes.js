/**
 * Nabe Sistemi — Classic WhatsApp (Light & Dark) + Custom Thumbs-Up SVG + 9 Fonts
 */

export const WP_ICONS = {
  // Custom hand-drawn Thumbs-Up ("Beğen") SVG — zero emoji, zero heart
  likeSvg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M7 10.5v9.5"/><path d="M7 10.5H4.2A1.2 1.2 0 0 0 3 11.7v7.1A1.2 1.2 0 0 0 4.2 20H7"/><path d="M7 10.5 10.8 4.2a1.65 1.65 0 0 1 2.95 1.05l-.6 3.75h5.25a2 2 0 0 1 1.96 2.38l-1.15 6.1A2.5 2.5 0 0 1 16.75 20H7"/></svg>`,
  // Custom hand-drawn Cross ("Geç") SVG
  passSvg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.95" stroke-linecap="round"><path d="M6.5 6.5 17.5 17.5"/><path d="M17.5 6.5 6.5 17.5"/></svg>`,
  // Classic WhatsApp double-check tick for saved/liked messages
  doubleCheckSvg: `<svg viewBox="0 0 18 12" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round"><path d="M1.2 6.4 4.5 9.8 11.2 2.2"/><path d="M6.2 6.4 9.5 9.8 16.2 2.2"/></svg>`,
  // Clean vector star (zero emoji)
  starSvg: `<svg viewBox="0 0 24 24" fill="currentColor"><polygon points="12 2.6 14.9 8.6 21.5 9.5 16.7 14.1 17.9 20.6 12 17.5 6.1 20.6 7.3 14.1 2.5 9.5 9.1 8.6"/></svg>`,
  starOutlineSvg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round"><polygon points="12 2.6 14.9 8.6 21.5 9.5 16.7 14.1 17.9 20.6 12 17.5 6.1 20.6 7.3 14.1 2.5 9.5 9.1 8.6"/></svg>`
};

export const THEMES = [
  {
    id: 'wp-light',
    name: 'Klasik Açık',
    metaColor: '#075E54'
  },
  {
    id: 'wp-dark',
    name: 'Klasik Koyu',
    metaColor: '#1F2C34'
  }
];

export const FONTS = [
  {
    id: 'system',
    name: 'Klasik WP (Varsayılan)',
    tag: 'Doğal',
    family: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
    weight: 400,
    sizeBoost: 0.96
  },
  {
    id: 'literata',
    name: 'Literata',
    tag: 'Kitap Baskısı',
    family: "'Literata', Georgia, serif",
    weight: 400,
    sizeBoost: 1.0
  },
  {
    id: 'cormorant',
    name: 'Cormorant Garamond',
    tag: 'Klasik Şiir',
    family: "'Cormorant Garamond', Georgia, serif",
    weight: 500,
    sizeBoost: 1.18
  },
  {
    id: 'playfair',
    name: 'Playfair Display',
    tag: 'Edebî Serif',
    family: "'Playfair Display', Georgia, serif",
    weight: 400,
    sizeBoost: 1.02
  },
  {
    id: 'lora',
    name: 'Lora',
    tag: 'Akıcı Serif',
    family: "'Lora', Georgia, serif",
    weight: 400,
    sizeBoost: 1.0
  },
  {
    id: 'eb-garamond',
    name: 'EB Garamond',
    tag: 'Yazma Eser',
    family: "'EB Garamond', Georgia, serif",
    weight: 400,
    sizeBoost: 1.14
  },
  {
    id: 'jakarta',
    name: 'Plus Jakarta Sans',
    tag: 'Modern Sans',
    family: "'Plus Jakarta Sans', -apple-system, sans-serif",
    weight: 400,
    sizeBoost: 0.95
  },
  {
    id: 'mono',
    name: 'JetBrains Mono',
    tag: 'Daktilo',
    family: "'JetBrains Mono', monospace",
    weight: 400,
    sizeBoost: 0.88
  },
  {
    id: 'caveat',
    name: 'Caveat',
    tag: 'El Yazısı',
    family: "'Caveat', cursive",
    weight: 500,
    sizeBoost: 1.26
  }
];

export const FONT_SIZES = [
  { id: 'sm', label: 'Küçük', px: 14.5 },
  { id: 'md', label: 'Orta', px: 16 },
  { id: 'lg', label: 'Büyük', px: 18 }
];

export function getThemeDef(id) {
  return THEMES.find((t) => t.id === id) || THEMES[0];
}

export function getFontDef(id) {
  return FONTS.find((f) => f.id === id) || FONTS[0];
}

export function getFontSizeDef(id) {
  return FONT_SIZES.find((s) => s.id === id) || FONT_SIZES[1];
}

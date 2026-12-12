/**
 * Nabe Sistemi — 6 Bespoke Premium Themes (with unique custom-drawn SVG icons)
 * and 9 Curated Turkish-ready Fonts. Zero emojis anywhere.
 */

export const THEMES = [
  {
    id: 'monolith',
    name: 'Monolit Siyah',
    subtitle: 'Saf siyah, beyaz ve yontulmuş 3B bloklar',
    metaColor: '#070708',
    swatches: ['#070708', '#171719', '#f5f5f5'],
    // Architectural diamond crest (Like) & precision geometric cross (Pass)
    likeSvg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="square" stroke-linejoin="miter"><path d="M12 2.8 21.2 12 12 21.2 2.8 12Z"/><path d="m8.4 12.1 2.4 2.5 5-5.3"/></svg>`,
    passSvg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="square"><path d="M6.5 6.5 17.5 17.5"/><path d="M17.5 6.5 6.5 17.5"/></svg>`,
    starSvg: `<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.2"><path d="M12 2.6 14.7 9.3 21.4 12 14.7 14.7 12 21.4 9.3 14.7 2.6 12 9.3 9.3Z"/></svg>`,
    starOutlineSvg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="miter"><path d="M12 2.6 14.7 9.3 21.4 12 14.7 14.7 12 21.4 9.3 14.7 2.6 12 9.3 9.3Z"/></svg>`
  },
  {
    id: 'alabaster',
    name: 'Saf Beyaz',
    subtitle: 'Porselen kabartma kartlar ve koyu mürekkep',
    metaColor: '#ffffff',
    swatches: ['#ffffff', '#ececee', '#111113'],
    // Minimalist double-arc seal check (Like) & fine hairline cross (Pass)
    likeSvg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.8"/><path d="m8.3 12.4 2.5 2.5 5-5.5"/></svg>`,
    passSvg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M7.5 7.5 16.5 16.5"/><path d="M16.5 7.5 7.5 16.5"/></svg>`,
    starSvg: `<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"><polygon points="12 2.8 14.9 8.7 21.4 9.6 16.7 14.2 17.8 20.6 12 17.6 6.2 20.6 7.3 14.2 2.6 9.6 9.1 8.7"/></svg>`,
    starOutlineSvg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round"><polygon points="12 2.8 14.9 8.7 21.4 9.6 16.7 14.2 17.8 20.6 12 17.6 6.2 20.6 7.3 14.2 2.6 9.6 9.1 8.7"/></svg>`
  },
  {
    id: 'gold-obsidian',
    name: 'Siyah & Altın',
    subtitle: 'Kadife siyah oniks ve 24 ayar varak parıltısı',
    metaColor: '#090806',
    swatches: ['#090806', '#1c1811', '#d8b263'],
    // Bespoke 8-point Seljuk star seal with inner mark (Like) & ornate diamond cross (Pass)
    likeSvg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round"><path d="M12 2.2 14.6 5.6 18.9 5.1 18.4 9.4 21.8 12 18.4 14.6 18.9 18.9 14.6 18.4 12 21.8 9.4 18.4 5.1 18.9 5.6 14.6 2.2 12 5.6 9.4 5.1 5.1 9.4 5.6Z"/><path d="m9.2 12.2 2 2 3.8-4.2" stroke-linecap="round"/></svg>`,
    passSvg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round"><path d="M6.8 6.8 17.2 17.2"/><path d="M17.2 6.8 6.8 17.2"/><circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none"/></svg>`,
    starSvg: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2 14.3 6.4 19.1 4.9 17.6 9.7 22 12 17.6 14.3 19.1 19.1 14.3 17.6 12 22 9.7 17.6 4.9 19.1 6.4 14.3 2 12 6.4 9.7 4.9 4.9 9.7 6.4Z"/></svg>`,
    starOutlineSvg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M12 2.4 14.2 6.6 18.8 5.2 17.4 9.8 21.6 12 17.4 14.2 18.8 18.8 14.2 17.4 12 21.6 9.8 17.4 5.2 18.8 6.6 14.2 2.4 12 6.6 9.8 5.2 5.2 9.8 6.6Z"/></svg>`
  },
  {
    id: 'parchment',
    name: 'Yazma Kâğıt',
    subtitle: 'Dokulu pamuk kâğıdı, mürekkep ve mühür',
    metaColor: '#efe7d6',
    swatches: ['#efe7d6', '#fbf7ee', '#5b3722'],
    // Hand-drawn calligraphy nib / ink bookmark flourish (Like) & quill strike cross (Pass)
    likeSvg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 4.2h11a1 1 0 0 1 1 1v15.2l-6.5-3.8-6.5 3.8V5.2a1 1 0 0 1 1-1Z"/><path d="m9.2 10.6 2 2 3.8-4"/></svg>`,
    passSvg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"><path d="M6.4 7.2c3.2 2.8 7.6 6.8 11.2 9.8"/><path d="M17.4 6.8c-3.4 3.2-7.6 7.2-11 10.4"/></svg>`,
    starSvg: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 3c1.2 4.6 4.4 7.8 9 9-4.6 1.2-7.8 4.4-9 9-1.2-4.6-4.4-7.8-9-9 4.6-1.2 7.8-4.4 9-9Z"/></svg>`,
    starOutlineSvg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M12 3c1.2 4.6 4.4 7.8 9 9-4.6 1.2-7.8 4.4-9 9-1.2-4.6-4.4-7.8-9-9 4.6-1.2 7.8-4.4 9-9Z"/></svg>`
  },
  {
    id: 'midnight-silver',
    name: 'Gece & Gümüş',
    subtitle: 'Buzlu lacivert cam katmanlar ve platin ışık',
    metaColor: '#080d16',
    swatches: ['#080d16', '#162235', '#cfd9e8'],
    // Faceted crystal/heart-prism emblem (Like) & crisp framed slash-cross (Pass)
    likeSvg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20.2s-7.4-4.7-8.4-9.5C2.9 7.3 5.4 4.8 8.3 4.8c1.7 0 3 .9 3.7 2.1.7-1.2 2-2.1 3.7-2.1 2.9 0 5.4 2.5 4.7 5.9-1 4.8-8.4 9.5-8.4 9.5Z"/></svg>`,
    passSvg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"><rect x="4" y="4" width="16" height="16" rx="5" stroke-opacity="0.45"/><path d="M9 9 15 15"/><path d="M15 9 9 15"/></svg>`,
    starSvg: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.4 14.3 9.2 21.6 12 14.3 14.8 12 21.6 9.7 14.8 2.4 12 9.7 9.2Z"/></svg>`,
    starOutlineSvg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M12 2.4 14.3 9.2 21.6 12 14.3 14.8 12 21.6 9.7 14.8 2.4 12 9.7 9.2Z"/></svg>`
  },
  {
    id: 'espresso-copper',
    name: 'Kahve & Bakır',
    subtitle: 'Sıcak ceviz derinliği ve dövme bakır',
    metaColor: '#100b08',
    swatches: ['#100b08', '#221712', '#d68c5c'],
    // Botanical olive-leaf crescent & tick (Like) & fine copper cross (Pass)
    likeSvg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M19.5 5.5C13 5.2 6.8 8.6 5.2 15.8c-.3 1.4.4 2.7 1.8 2.7 6.8.1 12.2-5 12.5-13Z"/><path d="M5.6 18.2c2.6-3.2 6.1-6.2 10.6-8.4"/></svg>`,
    passSvg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M7 7 17 17"/><path d="M17 7 7 17"/></svg>`,
    starSvg: `<svg viewBox="0 0 24 24" fill="currentColor"><polygon points="12 2.6 14.8 8.6 21.4 9.5 16.6 14.1 17.8 20.6 12 17.5 6.2 20.6 7.4 14.1 2.6 9.5 9.2 8.6"/></svg>`,
    starOutlineSvg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round"><polygon points="12 2.6 14.8 8.6 21.4 9.5 16.6 14.1 17.8 20.6 12 17.5 6.2 20.6 7.4 14.1 2.6 9.5 9.2 8.6"/></svg>`
  }
];

export const FONTS = [
  {
    id: 'cormorant',
    name: 'Cormorant Garamond',
    tag: 'Klasik Şiir',
    family: "'Cormorant Garamond', Georgia, serif",
    weight: 500,
    sizeBoost: 1.18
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
    id: 'playfair',
    name: 'Playfair Display',
    tag: 'Avangart Dergi',
    family: "'Playfair Display', Georgia, serif",
    weight: 400,
    sizeBoost: 1.03
  },
  {
    id: 'lora',
    name: 'Lora',
    tag: 'Sıcak Edebî',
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
    tag: 'Modern Sade',
    family: "'Plus Jakarta Sans', -apple-system, sans-serif",
    weight: 400,
    sizeBoost: 0.96
  },
  {
    id: 'space',
    name: 'Space Grotesk',
    tag: 'Mimari Modern',
    family: "'Space Grotesk', -apple-system, sans-serif",
    weight: 400,
    sizeBoost: 0.98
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
    sizeBoost: 1.28
  }
];

export const FONT_SIZES = [
  { id: 'sm', label: 'Küçük', px: 15 },
  { id: 'md', label: 'Orta', px: 17 },
  { id: 'lg', label: 'Büyük', px: 19.5 }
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

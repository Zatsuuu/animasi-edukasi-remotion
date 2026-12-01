export const VIDEO = {width: 1080, height: 1920, fps: 30} as const;

export const COLORS = {
  yellow: '#FFD84A',
  ink: '#15171C',
  inkSoft: 'rgba(14,16,22,0.78)',
  white: '#FFFFFF',
  dim: 'rgba(255,255,255,0.46)',
  blue: '#6EC1FF',
  green: '#47D68A',
  red: '#FF5D6C',
  orange: '#FF9A3D',
  purple: '#9B8CFF',
  night: '#0F1530',
  // karakter (dijaga konsisten di semua adegan)
  skin: '#E0A777',
  skinShade: '#C98B5C',
  hair: '#1B1512',
  hoodie: '#2FB5A8',
  hoodieDark: '#23897F',
  pants: '#6B7280',
  sock: '#F4EBDD',
} as const;

export const FONT_SANS = "'Plus Jakarta Sans', 'Segoe UI', 'Arial Black', sans-serif";
export const FONT_MONO = "'JetBrains Mono', 'Consolas', monospace";

/** Posisi vertikal area subtitle (fraksi tinggi frame). Karakter dibingkai di atasnya. */
export const SUBTITLE = {
  centerY: 0.735,
  maxWidth: 940,
  fontSize: 62,
} as const;

export const colors = {
  bg: '#F4F4F1',
  card: '#FFFFFF',
  ink: '#18181B',
  ink2: '#3F3F46',
  muted: '#66666E',
  faint: '#A1A1A8',
  line: '#EFEDE8',
  lineStrong: '#D4D2CC',
  segment: '#E7E5E0',
  segmentInner: '#F0EFEB',
  accent: '#2B59C3',
  accentDark: '#1E429A',
  accentSoft: '#E8EEFB',
  danger: '#B42318',
  dangerSoft: '#FDECEA',
  success: '#1F7A45',
  successSoft: '#E6F4EA',
  whatsapp: '#1F8F4E',
  white: '#FFFFFF',
  switchOff: '#C9C8C3',
};

/** Colores para las personas: [fuerte, suave]. Siempre se muestran junto al nombre. */
export const personColors: { id: string; label: string; strong: string; soft: string }[] = [
  { id: 'rosa', label: 'Rosa', strong: '#BE185D', soft: '#FCE7F0' },
  { id: 'azul', label: 'Azul', strong: '#2F5FA8', soft: '#E4ECF8' },
  { id: 'naranja', label: 'Naranja', strong: '#C2410C', soft: '#FDEBDD' },
  { id: 'morado', label: 'Morado', strong: '#7E22CE', soft: '#F1E6FB' },
  { id: 'verde', label: 'Verde', strong: '#0F766E', soft: '#DDF3F0' },
  { id: 'amarillo', label: 'Amarillo', strong: '#8A6100', soft: '#FFF4CC' },
  { id: 'gris', label: 'Gris', strong: '#3F3F46', soft: '#ECEAE6' },
];

export function colorOf(id?: string) {
  return personColors.find((c) => c.id === id) ?? personColors[personColors.length - 1];
}

export const fonts = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
};

export const radius = { sm: 10, md: 12, lg: 14, pill: 999 };

export const colors = {
  bg: '#F6F3EE',
  card: '#FFFFFF',
  ink: '#1D2125',
  ink2: '#3B4148',
  muted: '#5B6168',
  line: '#E4DFD7',
  lineStrong: '#C9C3B9',
  field: '#8A9097',
  accent: '#0E6B66',
  accentSoft: '#E2F1EF',
  accentOnDark: '#D5ECE9',
  segment: '#E9E4DC',
  danger: '#B3261E',
  dangerSoft: '#FBE9E7',
  whatsapp: '#1F8F4E',
  white: '#FFFFFF',
};

/** Colores para las personas: [texto/fuerte, fondo/suave]. Todos con buen contraste. */
export const personColors: { id: string; label: string; strong: string; soft: string }[] = [
  { id: 'rosa', label: 'Rosa', strong: '#9C2A5E', soft: '#FBE6EF' },
  { id: 'azul', label: 'Azul', strong: '#2F5FA8', soft: '#E4ECF8' },
  { id: 'naranja', label: 'Naranja', strong: '#9A440D', soft: '#FBEBDD' },
  { id: 'morado', label: 'Morado', strong: '#86389E', soft: '#F3E5F7' },
  { id: 'verde', label: 'Verde', strong: '#23703F', soft: '#E2F2E8' },
  { id: 'amarillo', label: 'Amarillo', strong: '#7A5A00', soft: '#FFF4CC' },
  { id: 'gris', label: 'Gris', strong: '#3B4148', soft: '#ECEAE6' },
];

export function colorOf(id?: string) {
  return personColors.find((c) => c.id === id) ?? personColors[personColors.length - 1];
}

export const fonts = {
  regular: 'AtkinsonHyperlegible_400Regular',
  bold: 'AtkinsonHyperlegible_700Bold',
};

export const radius = { sm: 12, md: 16, lg: 20, pill: 999 };

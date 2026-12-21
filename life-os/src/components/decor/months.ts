/** Decoración de cada mes: qué cuelga de la guirnalda y sus colores. */
export type MonthDecor = { items: string[]; string: string; bg: string; ink: string; phrase: string }

export const MONTHS: MonthDecor[] = [
  { items: ['coronita', 'copo', 'galette', 'estrella', 'brindis'], string: '#CF9F4C', bg: '#FBF1D3', ink: '#6A4C08', phrase: 'Un año nuevo por estrenar' },
  { items: ['antifaz', 'corazon', 'cafe', 'antifaz', 'corazon'], string: '#A8616B', bg: '#F6E3E1', ink: '#7D3540', phrase: 'Febrero, de carnaval y de cariño' },
  { items: ['mariposa', 'flores', 'mariposa', 'arcoiris', 'flores'], string: '#87906A', bg: '#E6F3E6', ink: '#2C6040', phrase: 'Todo empieza a florecer' },
  { items: ['dia-ninos', 'lluvia', 'flores', 'mariposa', 'dia-ninos'], string: '#8A9FB3', bg: '#E1EFF8', ink: '#1C5677', phrase: 'Abril, lluvias mil' },
  { items: ['flores', 'dia-madre', 'corazon', 'dia-madre', 'mariposa'], string: '#C98F89', bg: '#F7E6E3', ink: '#7D3540', phrase: 'Mayo, el mes de las flores' },
  { items: ['sol', 'dia-padre', 'helado', 'libro', 'sol'], string: '#CF9F4C', bg: '#FCEFC9', ink: '#664A00', phrase: 'Mitad de año, y mira cuánto' },
  { items: ['playa', 'sol', 'helado', 'viaje', 'maleta'], string: '#7F9BAF', bg: '#DFF1F5', ink: '#17566B', phrase: 'Julio sabe a vacaciones' },
  { items: ['cometa', 'sol', 'cometa', 'arcoiris', 'cometa'], string: '#8A9FB3', bg: '#E1EDF9', ink: '#234F80', phrase: 'Agosto, viento para las cometas' },
  { items: ['amor-amistad', 'amigo-secreto', 'corazon', 'amigas', 'amor-amistad'], string: '#B0605A', bg: '#FAE1DE', ink: '#8E2B22', phrase: 'Amor y amistad' },
  { items: ['calabaza', 'fantasmita', 'hojitas', 'fantasmita', 'calabaza'], string: '#BD6A4C', bg: '#F6E6DB', ink: '#7A3F28', phrase: 'Octubre, de disfraces y dulces' },
  { items: ['hojitas', 'calabacitas', 'te', 'hojitas', 'libro'], string: '#A5764F', bg: '#F7E7D6', ink: '#77400F', phrase: 'Noviembre, despacio y con té' },
  { items: ['velitas', 'arbolito', 'estrella', 'corona-navidad', 'regalo'], string: '#5F7A62', bg: '#E4F0E4', ink: '#28583A', phrase: 'Diciembre huele a velitas y buñuelos' },
]

export const decorOf = (month: number) => MONTHS[(month - 1 + 12) % 12]

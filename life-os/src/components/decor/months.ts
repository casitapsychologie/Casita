/** Decoración de cada mes: qué cuelga de la guirnalda y sus colores. */
export type MonthDecor = { items: string[]; string: string; bg: string; ink: string; phrase: string }

export const MONTHS: MonthDecor[] = [
  { items: ['coronita', 'copo', 'galette', 'estrella', 'brindis'], string: '#C9A24A', bg: '#FBF1D3', ink: '#6A4C08', phrase: 'Un año nuevo por estrenar' },
  { items: ['antifaz', 'corazon', 'cafe', 'antifaz', 'corazon'], string: '#C96A92', bg: '#F9E1EA', ink: '#882B50', phrase: 'Febrero, de carnaval y de cariño' },
  { items: ['mariposa', 'flores', 'mariposa', 'arcoiris', 'flores'], string: '#6FAE7E', bg: '#E6F3E6', ink: '#2C6040', phrase: 'Todo empieza a florecer' },
  { items: ['dia-ninos', 'lluvia', 'flores', 'mariposa', 'dia-ninos'], string: '#6FA3CF', bg: '#E1EFF8', ink: '#1C5677', phrase: 'Abril, lluvias mil' },
  { items: ['flores', 'dia-madre', 'corazon', 'dia-madre', 'mariposa'], string: '#D989A8', bg: '#FAE4EB', ink: '#882B50', phrase: 'Mayo, el mes de las flores' },
  { items: ['sol', 'dia-padre', 'helado', 'libro', 'sol'], string: '#E2A93B', bg: '#FCEFC9', ink: '#664A00', phrase: 'Mitad de año, y mira cuánto' },
  { items: ['playa', 'sol', 'helado', 'viaje', 'maleta'], string: '#5FA9C7', bg: '#DFF1F5', ink: '#17566B', phrase: 'Julio sabe a vacaciones' },
  { items: ['cometa', 'sol', 'cometa', 'arcoiris', 'cometa'], string: '#6FA3CF', bg: '#E1EDF9', ink: '#234F80', phrase: 'Agosto, viento para las cometas' },
  { items: ['amor-amistad', 'amigo-secreto', 'corazon', 'amigas', 'amor-amistad'], string: '#D46A6A', bg: '#FAE1DE', ink: '#8E2B22', phrase: 'Amor y amistad' },
  { items: ['calabaza', 'fantasmita', 'hojitas', 'fantasmita', 'calabaza'], string: '#8E6BB8', bg: '#F0E6F6', ink: '#553480', phrase: 'Octubre, de disfraces y dulces' },
  { items: ['hojitas', 'calabacitas', 'te', 'hojitas', 'libro'], string: '#B97A45', bg: '#F7E7D6', ink: '#77400F', phrase: 'Noviembre, despacio y con té' },
  { items: ['velitas', 'arbolito', 'estrella', 'corona-navidad', 'regalo'], string: '#4F8A60', bg: '#E4F0E4', ink: '#28583A', phrase: 'Diciembre huele a velitas y buñuelos' },
]

export const decorOf = (month: number) => MONTHS[(month - 1 + 12) % 12]

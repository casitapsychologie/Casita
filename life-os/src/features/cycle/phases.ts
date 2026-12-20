import type { Phase } from './cycleMath'

/**
 * Las cuatro fases, con colores propios y textos generales. Los textos
 * describen lo que es habitual, no lo que le pasa a todas: cada cuerpo y cada
 * ciclo son distintos.
 */
export type PhaseInfo = {
  key: Phase
  name: string
  /** Fondo suave (tarjetas, calendario) */
  bg: string
  /** Tinta para texto y marcas sobre fondo claro */
  ink: string
  what: string
  hormones: string
  body: string
  mind: string
  duration: string
  /** Resumen de una línea */
  short: string
}

export const PHASES: Record<Phase, PhaseInfo> = {
  menstrual: {
    key: 'menstrual',
    short: 'Los días de sangrado. Hormonas en su punto más bajo.',
    name: 'Menstrual',
    bg: '#F7E3EA',
    ink: '#BF3F6E',
    what: 'Son los días de sangrado: el revestimiento del útero que se preparó en el ciclo anterior se desprende. El primer día de sangrado es el día 1 del ciclo.',
    hormones: 'El estrógeno y la progesterona están en su punto más bajo. A medida que pasan los días, el estrógeno empieza a subir de nuevo.',
    body: 'Puede haber cólicos, dolor lumbar, cansancio, cambios en la digestión o dolor de cabeza. La intensidad cambia mucho de una persona a otra.',
    mind: 'Algunas personas sienten alivio o más calma al llegar la menstruación; otras, más sensibilidad o ganas de recogerse.',
    duration: 'Suele durar entre 3 y 7 días.',
  },
  folicular: {
    key: 'folicular',
    short: 'El cuerpo se prepara para ovular. El estrógeno sube.',
    name: 'Folicular',
    bg: '#E1F0F5',
    ink: '#1786A3',
    what: 'En el ovario maduran varios folículos y uno de ellos se prepara para liberar un óvulo. El útero vuelve a engrosar su revestimiento. (Técnicamente empieza el día 1; aquí la mostramos después del sangrado).',
    hormones: 'La hormona foliculoestimulante (FSH) activa los folículos y el estrógeno sube poco a poco.',
    body: 'Con frecuencia se nota más energía, mejor descanso y una piel más tranquila.',
    mind: 'Muchas personas sienten más ánimo, curiosidad y ganas de empezar proyectos o socializar.',
    duration: 'Es la fase que más varía: de ella dependen casi todas las diferencias en la duración del ciclo.',
  },
  ovulatoria: {
    key: 'ovulatoria',
    short: 'Alrededor de la liberación del óvulo. Pico de LH.',
    name: 'Ovulatoria',
    bg: '#F7EDD6',
    ink: '#B8800B',
    what: 'Alrededor de la liberación del óvulo. Es la ventana más fértil del ciclo.',
    hormones: 'El estrógeno llega a su punto más alto y provoca un pico de la hormona luteinizante (LH), que desencadena la ovulación. La testosterona también sube un poco.',
    body: 'El flujo cervical suele volverse más abundante, transparente y elástico. Puede aumentar la libido y, a veces, aparece un dolor leve a un lado del abdomen.',
    mind: 'Es común sentirse con más seguridad, sociabilidad y energía.',
    duration: 'La ovulación en sí dura horas; la ventana a su alrededor, unos pocos días. Sin pruebas de ovulación o temperatura basal, Casita solo puede estimarla.',
  },
  lutea: {
    key: 'lutea',
    short: 'De la ovulación a la menstruación. Predomina la progesterona.',
    name: 'Lútea',
    bg: '#ECE7F7',
    ink: '#6F52C4',
    what: 'Desde la ovulación hasta la siguiente menstruación. El folículo que liberó el óvulo se convierte en cuerpo lúteo.',
    hormones: 'El cuerpo lúteo produce progesterona y la temperatura basal sube unas décimas. Si no hay embarazo, al final de la fase el estrógeno y la progesterona bajan y llega la menstruación.',
    body: 'En los últimos días pueden aparecer hinchazón, sensibilidad mamaria, más hambre o antojos, acné o cansancio.',
    mind: 'Puede haber más sensibilidad, irritabilidad o necesidad de calma, sobre todo antes de la menstruación. A otras personas casi no les cambia nada.',
    duration: 'Suele ser más estable que la folicular: alrededor de 10 a 16 días.',
  },
}

export const PHASE_ORDER: Phase[] = ['menstrual', 'folicular', 'ovulatoria', 'lutea']

/** Aviso que acompaña cualquier estimación. */
export const ESTIMATE_NOTE =
  'Casita estima tu ciclo a partir de tus registros y de valores de referencia generales. No es un método anticonceptivo ni sirve para diagnosticar. Si algo te preocupa, consulta con un profesional de salud.'

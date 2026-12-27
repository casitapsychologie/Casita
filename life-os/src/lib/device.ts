/** iPhone y iPad (el iPad se presenta como Mac con pantalla táctil). */
export const isAppleMobile = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)

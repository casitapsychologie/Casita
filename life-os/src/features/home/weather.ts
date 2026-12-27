import { useEffect, useState } from 'react'

/** Meteorología real desde Open-Meteo (sin clave). Solo se consulta si la persona la activa. */

const CODES: Record<number, string> = {
  0: 'Despejado', 1: 'Mayormente despejado', 2: 'Parcialmente nublado', 3: 'Nublado',
  45: 'Niebla', 48: 'Niebla con escarcha', 51: 'Llovizna suave', 53: 'Llovizna', 55: 'Llovizna intensa',
  61: 'Lluvia suave', 63: 'Lluvia', 65: 'Lluvia fuerte', 66: 'Lluvia helada', 67: 'Lluvia helada fuerte',
  71: 'Nieve suave', 73: 'Nieve', 75: 'Nieve fuerte', 80: 'Chubascos', 81: 'Chubascos', 82: 'Chubascos fuertes',
  95: 'Tormenta', 96: 'Tormenta con granizo', 99: 'Tormenta con granizo',
}

export type Weather = { temp: number; max?: number; min?: number; description: string }

export async function fetchWeather(lat: number, lon: number, signal?: AbortSignal): Promise<Weather> {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(3)}&longitude=${lon.toFixed(3)}&current=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=1`
  const res = await fetch(url, { signal })
  if (!res.ok) throw new Error('El servicio de meteorología no respondió.')
  const json = await res.json()
  return {
    temp: Math.round(json.current.temperature_2m),
    max: json.daily?.temperature_2m_max?.[0] !== undefined ? Math.round(json.daily.temperature_2m_max[0]) : undefined,
    min: json.daily?.temperature_2m_min?.[0] !== undefined ? Math.round(json.daily.temperature_2m_min[0]) : undefined,
    description: CODES[json.current.weather_code as number] ?? 'Tiempo variable',
  }
}

export function useWeather(enabled: boolean, lat?: number, lon?: number) {
  const [state, setState] = useState<{ data?: Weather; error?: string; loading: boolean }>({ loading: false })
  useEffect(() => {
    if (!enabled || lat === undefined || lon === undefined) {
      setState({ loading: false })
      return
    }
    const ctrl = new AbortController()
    setState({ loading: true })
    fetchWeather(lat, lon, ctrl.signal)
      .then((data) => setState({ data, loading: false }))
      .catch((err) => {
        if (!ctrl.signal.aborted) setState({ loading: false, error: err instanceof Error ? err.message : 'Sin conexión' })
      })
    return () => ctrl.abort()
  }, [enabled, lat, lon])
  return state
}

export function requestLocation(): Promise<{ lat: number; lon: number }> {
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator)) return reject(new Error('Tu navegador no permite conocer la ubicación.'))
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lon: pos.coords.longitude }),
      () => reject(new Error('No diste permiso para usar tu ubicación.')),
      { maximumAge: 60 * 60 * 1000, timeout: 15000 },
    )
  })
}

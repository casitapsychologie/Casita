# Auditoría del Master Prototype — Fase 2

Fecha: 18 de diciembre de 2026. Revisión visual, funcional y técnica hecha en navegador real (Chromium) en celular (390 px), tableta (768 y 1024 px) y escritorio (1280 y 1440 px).

## 1. Qué está bien construido

- TypeScript estricto sin errores; build de producción correcto, también publicado en subcarpeta (`BASE_PATH`). `npm audit`: 0 vulnerabilidades.
- 51 rutas sin errores de consola ni desbordes horizontales; 24 enlaces internos verificados, ninguno roto; rutas inexistentes muestran «no encontrada».
- Crear, editar y eliminar probado en las 27 secciones genéricas; listas, hábitos, rueda, finanzas y Mi día probados con sus flujos propios.
- Seis colores exactos centralizados en `styles/index.css` y `config/universes.ts`; tipografía y composición editorial coherentes.
- Arquitectura: configuración → motor genérico → páginas especializadas; persistencia intercambiable (`DataAdapter`).

## 2. Qué está incompleto

- Supabase sin probar contra un proyecto real.
- Recordatorios, recurrencias, integraciones y listas compartidas (marcados en la app como pendientes).
- Preferencias (nombre, widgets, portada) solo en el dispositivo.

## 3. Errores encontrados y estado

| # | Error | Gravedad | Estado |
|---|---|---|---|
| 1 | «+ Añadir → Evaluación» creaba un registro sin puntajes que rompía la Rueda de la vida para siempre; además el campo se guardaba como `notes` y la página leía `note` | Grave | Corregido y probado |
| 2 | La búsqueda, favoritos y agenda abrían cartas de *Mi futuro yo* selladas y mostraban su contenido | Grave (privacidad) | Corregido y probado |
| 3 | Con dos pestañas abiertas, la segunda sobrescribía los datos guardados por la primera | Grave (pérdida de datos) | Corregido y probado; además las pestañas se sincronizan solas |
| 4 | Quitar o cambiar una foto la borraba antes de guardar; cancelar dejaba registros sin foto o fotos huérfanas | Media | Corregido y probado |
| 5 | Con Supabase, el enlace mágico devolvía el token en `#…`, en conflicto con las rutas | Media | Corregido (flujo PKCE); no probado sin proyecto Supabase |
| 6 | Eliminar un proyecto o una meta dejaba referencias rotas | Media | Corregido y probado (los pendientes se desvinculan, no se borran) |
| 7 | A 1024 px el botón «Añadir» del menú lateral se salía | Baja | Corregido y probado |
| 8 | Tras un error, la pantalla de error tapaba toda la app hasta recargar | Baja | Corregido: el error queda limitado a la página y se recupera al navegar (no se forzó un error para probarlo) |
| 9 | El asterisco de «obligatorio» formaba parte del nombre accesible del campo | Baja | Corregido y probado; los campos indican `aria-required` |
| 10 | El menú del celular no retenía el foco del teclado | Baja | Corregido y probado |

## 4. Elementos que no respetaban el concepto

- Tableta vertical: el inicio era una sola columna → ahora dos columnas.
- Movimientos: las categorías mezclaban gasto e ingreso → ahora dependen del tipo.
- Hábitos en el inicio: la cifra mezclaba racha y semana → ahora «x/meta esta semana» (la racha queda en la ayuda).
- Mis listas: el título no abría la edición → ahora sí.
- Mis emociones: la nota no se veía en la lista → ahora sí.
- «Conectar meteorología» no llevaba a su sección → ahora baja a ella.

## 5. Mejoras prioritarias siguientes

1. Conectar y probar Supabase con un proyecto de pruebas.
2. Recordatorios y recurrencias.
3. Guardar preferencias en la nube.
4. Fecha de logro en metas (hoy el cierre de año usa la última edición).
5. Mover `scripts/qa` a una suite de Playwright con CI.

## Cómo repetir la verificación

```bash
npm run build && npx vite preview --port 4173 &
npm run qa   # requiere Playwright: npx playwright install chromium
```

// =============================================================
//  RELLENAR LA CRUZ AL GENERAR EL TRONO
//
//  La cruz va DELANTE del trono. Cuando falta gente (Viernes
//  Santo), el refuerzo bueno es CRUZ en un tramo y TRONO en el
//  siguiente: acaba la cruz, se queda en su sitio y entra al
//  trono cuando llega. Trono y luego cruz obliga a correr hacia
//  delante, asi que aqui nunca se usa.
//
//  Orden para llenar los huecos de la cruz:
//    1. Los marcados de cruz de ese dia.
//    2. Quien se ha quedado fuera del trono.
//    3. Refuerzos cruz -> trono, de altura parecida: cada uno a
//       MARGEN_ALTURA_CRUZ cm como mucho de la media de su fila.
//
//  Si queda algun hueco sin nadie que encaje, no se devuelve
//  cuadrante: la cruz se queda como estaba y se hace a mano.
//  Plan completo en docs/plan-relleno-cruz.md
// =============================================================

import {
  cuadranteVacio, ocupantes, escribirPos, todasLasPosiciones, leerPos,
  colocarPorFilasParejas,
} from './cuadrante'
import { tramosOrdenados } from './conflictos'
import { corregirHombros } from './hombros'
import { indiceDeEtiqueta } from './constantes'

export const MARGEN_ALTURA_CRUZ = 5   // cm

// Tramos (indice en el orden del recorrido) en los que carga cada turno
function tramosPorTurno(orden, campo) {
  const m = {}
  orden.forEach((tramo, i) => {
    const t = indiceDeEtiqueta(tramo[campo])
    if (t === null || t === undefined || t < 0) return
    ;(m[t] ||= new Set()).add(i)
  })
  return m
}

// id -> turnos del trono en los que esta
function turnosTronoPorId(trono) {
  const m = {}
  ocupantes(trono || []).forEach(({ ref, p }) => {
    if (!p.costalero_id) return
    ;(m[p.costalero_id] ||= new Set()).add(ref.t)
  })
  return m
}

// ¿Puede ir de refuerzo en el turno de cruz k?
//   - Carga cruz en el tramo i y trono en el i+1 (misma fase).
//   - No coincide nunca cruz y trono en el mismo tramo.
//   - Nunca hace trono en un tramo y cruz en el siguiente.
export function puedeReforzar(tramosTrono, tramosCruz, orden) {
  if (!tramosTrono?.size || !tramosCruz?.size) return false
  const mismaFase = (a, b) => (orden[a]?.fase || 'ida') === (orden[b]?.fase || 'ida')

  for (const i of tramosCruz) if (tramosTrono.has(i)) return false
  for (const j of tramosTrono) {
    if (tramosCruz.has(j + 1) && mismaFase(j, j + 1)) return false
  }
  for (const i of tramosCruz) {
    if (tramosTrono.has(i + 1) && mismaFase(i, i + 1)) return true
  }
  return false
}

// Elige n personas de "candidatos" para una fila que ya tiene a
// "fijos". Cada elegido tiene que quedar a "margen" cm como mucho de
// la media de la fila completa. Entre los grupos que valen, el que
// menos se aparta de la media. null si no hay ninguno.
export function elegirParaFila(fijos, candidatos, n, margen = MARGEN_ALTURA_CRUZ) {
  if (n <= 0) return []
  const conAltura = candidatos.filter((p) => p.altura > 0).sort((a, b) => a.altura - b.altura)
  if (conAltura.length < n) return null

  const alturasFijas = fijos.map((p) => p.altura).filter((a) => a > 0)
  let mejor = null

  // Con la lista ordenada por altura basta con mirar grupos seguidos
  for (let k = 0; k + n <= conAltura.length; k++) {
    const grupo = conAltura.slice(k, k + n)
    const todas = [...alturasFijas, ...grupo.map((p) => p.altura)]
    const media = todas.reduce((s, a) => s + a, 0) / todas.length
    const desvios = grupo.map((p) => Math.abs(p.altura - media))
    const peor = Math.max(...desvios)
    if (peor > margen) continue
    const suma = desvios.reduce((s, d) => s + d, 0)
    if (!mejor || peor < mejor.peor || (peor === mejor.peor && suma < mejor.suma)) {
      mejor = { grupo, peor, suma }
    }
  }
  return mejor ? mejor.grupo : null
}

// -------------------------------------------------------------
//  GENERADOR
//    trono         cuadrante del trono recien generado
//    cruzAnterior  para respetar las posiciones bloqueadas
//    titulares     marcados de cruz (ocupantes)
//    sueltos       apuntados al dia que no estan en el trono (ocupantes)
//  Devuelve
//    { ok: true, cuadrante, deCruz, fuera, refuerzos, sobran, hombros }
//    { ok: false, huecos }   si no se puede completar
// -------------------------------------------------------------
export function generarCruzConRefuerzos({
  trono,
  cruzAnterior = null,
  numTurnos,
  config,
  tramos = [],
  titulares = [],
  sueltos = [],
  censoPorId = {},
  margen = MARGEN_ALTURA_CRUZ,
}) {
  const c = cuadranteVacio(numTurnos, config, 'cruz')

  // --- 1. Bloqueados de la cruz anterior, tal cual ---
  const bloqueados = new Set()
  if (cruzAnterior) {
    ocupantes(cruzAnterior)
      .filter((x) => x.p.bloqueado)
      .forEach(({ ref, p }) => {
        if (c[ref.t]?.varas[ref.vara]?.[ref.seccion]?.length > ref.i) {
          escribirPos(c, ref, { ...p })
          if (p.costalero_id) bloqueados.add(p.costalero_id)
        }
      })
  }

  const orden = tramosOrdenados(tramos)
  const cargaTrono = tramosPorTurno(orden, 'turno_trono')
  const cargaCruz = tramosPorTurno(orden, 'turno_cruz')
  const turnosDe = turnosTronoPorId(trono)

  // Tramos de trono de cada persona
  const tramosTronoDe = (id) => {
    const s = new Set()
    turnosDe[id]?.forEach((t) => cargaTrono[t]?.forEach((i) => s.add(i)))
    return s
  }

  // Posibles refuerzos de cada turno de cruz. Quien ya repite en el
  // trono no se usa: seria su tercera carga.
  const posibles = {}
  for (let k = 0; k < numTurnos; k++) {
    posibles[k] = Object.keys(turnosDe)
      .filter((id) => turnosDe[id].size === 1)
      .filter((id) => !bloqueados.has(id))
      .filter((id) => censoPorId[id] && censoPorId[id].puede_repetir !== false)
      .filter((id) => puedeReforzar(tramosTronoDe(id), cargaCruz[k], orden))
      .map((id) => {
        const p = ocupantes(trono).find((x) => x.p.costalero_id === id).p
        return {
          costalero_id: id,
          nombre: censoPorId[id].nombre || p.nombre,
          altura: Number(censoPorId[id].altura) || p.altura || 0,
          pref_hombro: censoPorId[id].pref_hombro || '',
          bloqueado: false,
        }
      })
  }

  const libresDe = (t) => todasLasPosiciones(c).filter((r) => r.t === t && !leerPos(c, r))

  // Los turnos con menos refuerzos posibles se llenan primero con
  // los de cruz y los que se quedan fuera: son los que no tienen otra
  const turnos = [...Array(numTurnos).keys()]
    .sort((a, b) => posibles[a].length - posibles[b].length || a - b)

  // --- 2. Marcados de cruz y los que se quedan fuera del trono ---
  const libresTotales = turnos.reduce((n, t) => n + libresDe(t).length, 0)
  const sinBloquear = (l) => l.filter((p) => !bloqueados.has(p.costalero_id))
  const listaTitulares = sinBloquear(titulares)
  const listaSueltos = sinBloquear(sueltos)
  const entran = [...listaTitulares, ...listaSueltos].slice(0, libresTotales)
  const sobran = Math.max(0, listaTitulares.length - libresTotales)
  const idsTitulares = new Set(listaTitulares.map((p) => p.costalero_id))

  const pool = [...entran].sort((a, b) => b.altura - a.altura)
  let cursor = 0
  turnos.forEach((t) => {
    const libres = libresDe(t)
    const bloque = pool.slice(cursor, cursor + libres.length)
    cursor += bloque.length
    colocarPorFilasParejas(c, bloque.map((p) => ({ ...p, bloqueado: false })), libres)
  })

  // --- 3. Refuerzos cruz -> trono para lo que quede ---
  const usados = new Set(ocupantes(c).map((x) => x.p.costalero_id).filter(Boolean))
  let refuerzos = 0
  const sinCubrir = []

  turnos.forEach((t) => {
    ;['Delante', 'Detras'].forEach((seccion) => {
      const huecosFila = libresDe(t).filter((r) => r.seccion === seccion)
      if (!huecosFila.length) return

      const fijos = ocupantes(c)
        .filter((x) => x.ref.t === t && x.ref.seccion === seccion)
        .map((x) => x.p)
      const candidatos = posibles[t].filter((p) => !usados.has(p.costalero_id))
      const grupo = elegirParaFila(fijos, candidatos, huecosFila.length, margen)

      if (!grupo) {
        sinCubrir.push({ turno: c[t].id, seccion, faltan: huecosFila.length })
        return
      }
      grupo.forEach((p, k) => {
        escribirPos(c, huecosFila[k], { ...p })
        usados.add(p.costalero_id)
        refuerzos++
      })
    })
  })

  if (sinCubrir.length) return { ok: false, huecos: sinCubrir }

  // --- 4. Hombros ---
  const rh = corregirHombros(c, censoPorId)
  const colocadosP = entran.filter((p) => usados.has(p.costalero_id))

  return {
    ok: true,
    cuadrante: rh.cuadrante,
    deCruz: colocadosP.filter((p) => idsTitulares.has(p.costalero_id)).length,
    fuera: colocadosP.filter((p) => !idsTitulares.has(p.costalero_id)).length,
    refuerzos,
    sobran,
    hombros: rh,
  }
}

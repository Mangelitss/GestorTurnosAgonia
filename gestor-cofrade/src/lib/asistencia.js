// =============================================================
//  ASISTENCIA REAL DE UN ENSAYO — PROPUESTA DE CAMBIOS
//
//  El turno se hace con los que respondieron a la encuesta. El dia
//  del ensayo se pasa lista y, al cerrarla (o cuando alguien llega
//  tarde o se va), se propone como dejar el turno con los que hay
//  de verdad, tocando lo menos posible lo que ya estaba hecho:
//
//   1. Sale quien no esta, aunque estuviera bloqueado (se avisa).
//   2. Entran los que estan y no tienen puesto: los que llegaron sin
//      avisar y los que no se habian colocado.
//   3. Si aun quedan huecos, repetidores (solo con "puede repetir").
//   4. Si aun asi no se llena, se ofrece quitar un turno.
//
//  Nada se aplica solo: se devuelve el cuadrante propuesto y la
//  lista de cambios, y el cuadrillero decide persona a persona.
// =============================================================

import {
  clonar, claveRef, generarConAvisos, huecos, idsColocados, leerPos, ocupantes,
  todasLasPosiciones, varasDeTurno,
} from './cuadrante'
import { completarHuecos } from './completarHuecos'
import { corregirHombros } from './hombros'
import { SECCIONES } from './constantes'

// Prefijo para excluir a alguien como repetidor (y no como titular)
export const COMO_REPETIDOR = 'R:'

// Lleva los huecos hacia el trono, para que no queden en mitad de la
// vara. Las puntas son lo primero que se llena. Los bloqueados no se mueven.
export function compactarCuadrante(cuadrante) {
  const c = clonar(cuadrante)

  c.forEach((turno) => {
    varasDeTurno(turno).forEach((vara) => {
      SECCIONES.forEach((seccion) => {
        const lista = turno.varas[vara]?.[seccion]
        if (!lista) return

        const desdePunta = seccion === 'Delante'
          ? lista.map((_, i) => i)
          : lista.map((_, i) => lista.length - 1 - i)

        const libres = desdePunta.filter((i) => !lista[i]?.bloqueado)
        const gente = libres.map((i) => lista[i]).filter(Boolean)
        libres.forEach((i, k) => { lista[i] = gente[k] || null })
      })
    })
  })

  return c
}

// Quienes podrian repetir para cubrir huecos
function posiblesRepetidores(cuadrante, censoPorId, excluidos) {
  const vistos = new Set()
  return ocupantes(cuadrante)
    .map((x) => x.p)
    .filter((p) => p.costalero_id && !p.repetidor)
    .filter((p) => censoPorId[p.costalero_id]?.puede_repetir !== false)
    .filter((p) => !excluidos.has(COMO_REPETIDOR + p.costalero_id))
    .filter((p) => {
      if (vistos.has(p.costalero_id)) return false
      vistos.add(p.costalero_id)
      return true
    })
}

// Saca del cuadrante a todos los que no estan presentes
function sinLosQueFaltan(cuadrante, presentes) {
  const ids = new Set(presentes.map((p) => p.costalero_id))
  const c = clonar(cuadrante)
  ocupantes(c).forEach(({ ref, p }) => {
    if (p.costalero_id && !ids.has(p.costalero_id)) c[ref.t].varas[ref.vara][ref.seccion][ref.i] = null
  })
  return c
}

// --- Las tres formas de dejar el turno ---

// Tocar lo minimo
function minimo(cuadrante, presentes, censoPorId, excluidos) {
  let base = sinLosQueFaltan(cuadrante, presentes)
  const colocados = idsColocados(base)
  const pendientes = presentes.filter(
    (p) => !colocados.has(p.costalero_id) && !excluidos.has(p.costalero_id)
  )

  // Quien esta sin puesto tiene preferencia sobre un repetidor. Primero
  // se liberan solo los puestos de repetidor que hacen falta; si asi no
  // caben todos (por alturas u hombros), se liberan todos.
  const intentar = (cuantos) => {
    let c = base
    if (cuantos > 0) {
      c = clonar(base)
      ocupantes(c)
        .filter(({ p }) => p.repetidor && !p.bloqueado)
        .reverse()
        .slice(0, cuantos)
        .forEach(({ ref }) => { c[ref.t].varas[ref.vara][ref.seccion][ref.i] = null })
    }
    return completarHuecos(c, pendientes, {
      censoPorId,
      repetidores: posiblesRepetidores(c, censoPorId, excluidos),
    })
  }

  let r = intentar(Math.max(0, pendientes.length - huecos(base).length))
  if (r.fuera.length) r = intentar(Infinity)
  return compactarCuadrante(r.cuadrante)
}

// Repartir de nuevo a todos por altura (con el mismo numero de turnos u otro)
function repartir(cuadrante, presentes, numTurnos, { config, algoritmo, censoPorId }) {
  const { cuadrante: generado } = generarConAvisos(presentes, {
    numTurnos,
    config,
    algoritmo,
    cuadranteAnterior: sinLosQueFaltan(cuadrante, presentes),   // respeta bloqueos
    censoPorId,
    rellenarConAnterior: true,
  })
  return corregirHombros(generado, censoPorId).cuadrante
}

// =============================================================
//  QUE CAMBIA DE UN TURNO A OTRO
// =============================================================

const SECCION_TXT = { Delante: 'delante', Detras: 'detrás' }

export function etiquetaPuesto(cuadrante, ref) {
  return `Turno ${cuadrante[ref.t].id} · ${ref.vara} ${SECCION_TXT[ref.seccion]} ${ref.i + 1}`
}

function puestosPorPersona(cuadrante) {
  const m = new Map()
  ocupantes(cuadrante).forEach(({ ref, p }) => {
    if (!p.costalero_id) return
    if (!m.has(p.costalero_id)) m.set(p.costalero_id, { persona: p, puestos: [], bloqueado: false, repetidor: false })
    const info = m.get(p.costalero_id)
    info.puestos.push(etiquetaPuesto(cuadrante, ref))
    if (p.bloqueado) info.bloqueado = true
    if (p.repetidor) info.repetidor = true
  })
  return m
}

const porNombre = (a, b) => a.persona.nombre.localeCompare(b.persona.nombre, 'es')

export function compararTurnos(antes, despues) {
  const a = puestosPorPersona(antes)
  const d = puestosPorPersona(despues)
  const salen = []
  const entran = []
  const repiten = []
  const dejanDeRepetir = []
  const cambian = []

  a.forEach((info, id) => {
    if (!d.has(id)) salen.push({ ...info, de: info.puestos })
  })
  d.forEach((info, id) => {
    const previo = a.get(id)
    if (!previo) { entran.push({ ...info, a: info.puestos }); return }
    const igual = [...info.puestos].sort().join('|') === [...previo.puestos].sort().join('|')
    if (igual) return
    const fila = { ...info, de: previo.puestos, a: info.puestos }
    if (info.puestos.length > previo.puestos.length) repiten.push(fila)
    else if (info.puestos.length < previo.puestos.length) dejanDeRepetir.push(fila)
    else cambian.push(fila)
  })

  // Posiciones que cambian de ocupante: para resaltarlas en el trono
  const resaltadas = new Map()
  todasLasPosiciones(despues).forEach((ref) => {
    const ahora = leerPos(despues, ref)
    if (!ahora) return
    const habia = antes[ref.t]?.varas[ref.vara]?.[ref.seccion]?.[ref.i]
    if (habia?.costalero_id === ahora.costalero_id) return
    resaltadas.set(claveRef(ref), a.has(ahora.costalero_id) ? 'cambia' : 'entra')
  })

  return {
    salen: salen.sort(porNombre),
    entran: entran.sort(porNombre),
    repiten: repiten.sort(porNombre),
    dejanDeRepetir: dejanDeRepetir.sort(porNombre),
    cambian: cambian.sort(porNombre),
    resaltadas,
    huecos: huecos(despues).length,
    total: salen.length + entran.length + repiten.length + dejanDeRepetir.length + cambian.length,
  }
}

// =============================================================
//  PROPUESTA COMPLETA
//
//  base       turno del que se parte (el real, o el de la encuesta
//             si se quiere volver a el)
//  presentes  los que estan en el ensayo
//  excluidos  ids que el cuadrillero ha desmarcado: no entran como
//             titulares (id) o no repiten (COMO_REPETIDOR + id)
// =============================================================

export function proponerCambios(base, presentes, {
  config, algoritmo, censoPorId = {}, excluidos = new Set(),
} = {}) {
  const opciones = []

  const cMin = minimo(base, presentes, censoPorId, excluidos)
  opciones.push({
    id: 'minimo',
    titulo: 'Tocar lo mínimo',
    texto: 'Salen los que faltan, entran los que no tenían puesto y se corre la vara. Casi todos siguen en su sitio.',
    cuadrante: cMin,
    ...compararTurnos(base, cMin),
  })

  const cTot = repartir(base, presentes, base.length, { config, algoritmo, censoPorId })
  opciones.push({
    id: 'repartir',
    titulo: 'Repartir de nuevo',
    texto: 'Reparte a todos los presentes por altura. Queda más equilibrado, pero cambia más gente.',
    cuadrante: cTot,
    ...compararTurnos(base, cTot),
  })

  // Si ni con repetidores se llena, se ofrece un turno menos
  const minimoConHuecos = opciones[0].huecos > 0
  if (minimoConHuecos && base.length > 1) {
    const cMenos = repartir(base, presentes, base.length - 1, { config, algoritmo, censoPorId })
    opciones.push({
      id: 'menos',
      titulo: `Quitar un turno (quedan ${base.length - 1})`,
      texto: 'No hay gente para llenar todos los turnos. Se quita el último y se reparte a todos por altura.',
      cuadrante: cMenos,
      ...compararTurnos(base, cMenos),
    })
  }

  // Quien podria entrar, para poder marcarlo o desmarcarlo
  const colocadosBase = idsColocados(sinLosQueFaltan(base, presentes))
  const candidatos = presentes
    .filter((p) => !colocadosBase.has(p.costalero_id))
    .map((p) => ({ persona: p, incluido: !excluidos.has(p.costalero_id) }))
    .sort(porNombre)

  return { opciones, candidatos }
}

// ¿Hay algo que proponer? (alguien sale o alguien queda sin puesto)
export function hayQueProponer(cuadrante, presentes) {
  if (!cuadrante) return false
  const ids = new Set(presentes.map((p) => p.costalero_id))
  const colocados = idsColocados(cuadrante)
  const sale = [...colocados].some((id) => !ids.has(id))
  const sinPuesto = presentes.some((p) => !colocados.has(p.costalero_id))
  return sale || sinPuesto
}

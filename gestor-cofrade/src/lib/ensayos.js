// =============================================================
//  CAPA DE DATOS DE ENSAYOS
//
//  Documento en /ensayos/{id}:
//  {
//    fecha_iso, hora, lugar, notas,
//    estado: 'abierto' | 'archivado',
//    evento_id,                  <- cita del calendario que lo origino
//
//    encuesta:   [ persona ],    <- respondieron que SI vendrian
//    asistencia: [ persona ],    <- los que han venido de verdad
//    pase: { estado: 'sin_empezar' | 'en_curso' | 'cerrado', cerrado_en },
//
//    config, algoritmo,
//    cuadrante: [ ...turnos... ] | null,      <- el turno de trabajo
//    turno_encuesta: {                        <- copia fija, solo una
//      cuadrante, config, algoritmo, guardado_en
//    } | null,
//
//    creado, actualizado, archivado_en
//  }
//
//  persona = { costalero_id, nombre, altura, pref_hombro }
//
//  Quien viene y quien no es cosa de cada ensayo: nunca se escribe
//  en la ficha del censo.
// =============================================================

import {
  collection, doc, getDoc, getDocs, addDoc, updateDoc, deleteDoc,
  serverTimestamp,
} from 'firebase/firestore'
import { db, COL } from './firebase'
import { clonar, configPorDefecto, idsColocados, ocupantes } from './cuadrante'
import { hoyISO } from './calendario'
import { ALGORITMO_POR_DEFECTO } from './constantes'

export const ESTADOS = {
  abierto: {
    id: 'abierto',
    nombre: 'Abierto',
    chip: 'bg-emerald-100 text-emerald-700 border border-emerald-300',
  },
  archivado: {
    id: 'archivado',
    nombre: 'Archivado',
    chip: 'bg-slate-100 text-slate-600 border border-slate-300',
  },
}

// Estado que se enseña del ensayo. Un ensayo abierto cuya fecha ya
// paso se avisa como "Pasado, sin archivar" para que no se olvide.
export function estadoEnsayo(ensayo) {
  const est = ESTADOS[ensayo?.estado] || ESTADOS.abierto
  if (est.id === 'abierto' && ensayo?.fecha_iso && ensayo.fecha_iso < hoyISO()) {
    return {
      ...est,
      nombre: 'Pasado, sin archivar',
      chip: 'bg-amber-100 text-amber-800 border border-amber-300',
    }
  }
  return est
}

// Momentos del pase de lista
export const PASE = {
  SIN_EMPEZAR: 'sin_empezar',
  EN_CURSO: 'en_curso',
  CERRADO: 'cerrado',
}

export function ensayoVacio(datos = {}) {
  return {
    fecha_iso: datos.fecha_iso || hoyISO(),
    hora: datos.hora || '20:00',
    lugar: datos.lugar || 'San Francisco',
    notas: datos.notas || '',
    estado: 'abierto',
    evento_id: datos.evento_id || null,
    encuesta: [],
    asistencia: [],
    pase: { estado: PASE.SIN_EMPEZAR, cerrado_en: null },
    config: configPorDefecto(),
    algoritmo: ALGORITMO_POR_DEFECTO,
    cuadrante: null,
    turno_encuesta: null,
  }
}

// Los ensayos de antes de separar encuesta y asistencia no se
// convierten: se ven, pero hay que borrarlos y crearlos de nuevo.
export function esFormatoAntiguo(ensayo) {
  return !!ensayo && !Array.isArray(ensayo.encuesta)
}

// --- Lectura ---
export async function leerEnsayos() {
  const snap = await getDocs(collection(db, COL.ENSAYOS))
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => (b.fecha_iso || '').localeCompare(a.fecha_iso || ''))
}

export async function leerEnsayo(id) {
  const snap = await getDoc(doc(db, COL.ENSAYOS, id))
  if (!snap.exists()) return null
  return { id: snap.id, ...snap.data() }
}

// --- Escritura ---
export async function crearEnsayo(datos) {
  const ref = await addDoc(collection(db, COL.ENSAYOS), {
    ...ensayoVacio(datos),
    creado: serverTimestamp(),
    actualizado: serverTimestamp(),
  })
  return ref.id
}

export async function guardarEnsayo(id, cambios) {
  const { id: _o, creado: _c, ...limpio } = cambios
  await updateDoc(doc(db, COL.ENSAYOS, id), {
    ...limpio,
    actualizado: serverTimestamp(),
  })
}

export async function borrarEnsayo(id) {
  await deleteDoc(doc(db, COL.ENSAYOS, id))
}

export async function archivarEnsayo(id) {
  await updateDoc(doc(db, COL.ENSAYOS, id), {
    estado: 'archivado',
    archivado_en: serverTimestamp(),
    actualizado: serverTimestamp(),
  })
}

export async function reabrirEnsayo(id) {
  await updateDoc(doc(db, COL.ENSAYOS, id), {
    estado: 'abierto',
    archivado_en: null,
    actualizado: serverTimestamp(),
  })
}

// =============================================================
//  PERSONAS DE LAS LISTAS
// =============================================================

// Convierte un costalero del censo en una persona de las listas
export function comoPersona(costalero) {
  return {
    costalero_id: costalero.id,
    nombre: costalero.nombre,
    altura: Number(costalero.altura) || 0,
    pref_hombro: costalero.pref_hombro || '',
  }
}

export const idsDe = (lista = []) => new Set(lista.map((p) => p.costalero_id))

export function estaEn(lista = [], costaleroId) {
  return lista.some((p) => p.costalero_id === costaleroId)
}

export function anadirPersona(lista = [], persona) {
  if (estaEn(lista, persona.costalero_id)) return lista
  return [...lista, persona]
}

export function quitarPersona(lista = [], costaleroId) {
  return lista.filter((p) => p.costalero_id !== costaleroId)
}

export function ordenarPorNombre(lista = []) {
  return [...lista].sort((a, b) =>
    a.nombre.localeCompare(b.nombre, 'es', { sensitivity: 'base' })
  )
}

export function ordenarPorAltura(lista = [], altosPrimero = true) {
  return [...lista].sort((a, b) => {
    const dif = (Number(a.altura) || 0) - (Number(b.altura) || 0)
    if (dif) return altosPrimero ? -dif : dif
    return a.nombre.localeCompare(b.nombre, 'es')
  })
}

// =============================================================
//  ESTADO DEL ENSAYO
// =============================================================

export function estadoPase(ensayo) {
  return ensayo?.pase?.estado || PASE.SIN_EMPEZAR
}

export const paseEmpezado = (ensayo) => estadoPase(ensayo) !== PASE.SIN_EMPEZAR
export const paseCerrado = (ensayo) => estadoPase(ensayo) === PASE.CERRADO

// Con quien se hacen los turnos: hasta cerrar el pase, con los que
// respondieron a la encuesta; despues, con los que han venido.
export function disponibles(ensayo) {
  return paseCerrado(ensayo) ? (ensayo.asistencia || []) : (ensayo.encuesta || [])
}

// Dijeron que si y no han venido (solo tiene sentido con el pase empezado)
export function faltan(ensayo) {
  if (!paseEmpezado(ensayo)) return []
  const vinieron = idsDe(ensayo.asistencia)
  return (ensayo.encuesta || []).filter((p) => !vinieron.has(p.costalero_id))
}

// Han venido sin haber dicho que venian
export function sinAvisar(ensayo) {
  const dijeron = idsDe(ensayo.encuesta)
  return (ensayo.asistencia || []).filter((p) => !dijeron.has(p.costalero_id))
}

// Disponibles que todavia no estan en el cuadrante
export function sinColocar(ensayo) {
  const colocados = ensayo.cuadrante ? idsColocados(ensayo.cuadrante) : new Set()
  return disponibles(ensayo).filter((p) => !colocados.has(p.costalero_id))
}

// Turnos (letras) en los que esta cada persona: id -> ['A', 'C']
export function turnosPorPersona(cuadrante) {
  const m = {}
  if (!cuadrante) return m
  ocupantes(cuadrante).forEach(({ ref, p }) => {
    if (!p.costalero_id) return
    const letra = cuadrante[ref.t].id
    if (!(m[p.costalero_id] ||= []).includes(letra)) m[p.costalero_id].push(letra)
  })
  return m
}

// Quita del cuadrante a una persona (en todos los turnos)
export function sacarDelCuadrante(cuadrante, costaleroId) {
  const c = clonar(cuadrante)
  ocupantes(c).forEach(({ ref, p }) => {
    if (p.costalero_id === costaleroId) c[ref.t].varas[ref.vara][ref.seccion][ref.i] = null
  })
  return c
}

// =============================================================
//  TURNO DE LA ENCUESTA (copia fija, solo una)
// =============================================================

export function copiaTurnoEncuesta(ensayo) {
  return {
    cuadrante: clonar(ensayo.cuadrante),
    config: ensayo.config || configPorDefecto(),
    algoritmo: ensayo.algoritmo || ALGORITMO_POR_DEFECTO,
    guardado_en: new Date().toISOString(),
  }
}

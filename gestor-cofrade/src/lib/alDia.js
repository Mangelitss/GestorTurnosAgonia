// =============================================================
//  PERSONAS AL DIA CON EL CENSO
//
//  Procesiones y ensayos guardan a cada persona por su ID del
//  censo (costalero_id), junto a una copia de su nombre y altura.
//  Esa copia solo es un respaldo: al abrir una procesion o un
//  ensayo, cada persona toma del censo, por su ID, su nombre,
//  altura y hombro de ahora. Asi el trono, las estadisticas y
//  los algoritmos trabajan siempre con lo ultimo.
//
//  Nadie se recoloca solo: si algo ha cambiado desde que se hizo
//  el cuadrante, se avisa y el cuadrillero decide.
//
//  Lo archivado NO se toca: es el registro de lo que paso.
// =============================================================

const num = (v) => Number(v) || 0

// Persona tal y como esta hoy en el censo (sin ficha: se queda igual)
export function personaAlDia(p, censoPorId = {}) {
  const c = p?.costalero_id && censoPorId[p.costalero_id]
  if (!c) return p
  const nueva = { ...p, nombre: c.nombre, altura: num(c.altura) }
  if ('pref_hombro' in p) nueva.pref_hombro = c.pref_hombro || ''
  return nueva
}

// Lista de personas (encuesta, asistencia...)
export function listaAlDia(lista, censoPorId) {
  return Array.isArray(lista) ? lista.map((p) => personaAlDia(p, censoPorId)) : lista
}

// Cuadrante: [ { id, varas: { vara: { seccion: [pos|null] } } } ]
export function cuadranteAlDia(cuadrante, censoPorId) {
  if (!Array.isArray(cuadrante)) return cuadrante
  return cuadrante.map((turno) => ({
    ...turno,
    varas: Object.fromEntries(
      Object.entries(turno.varas || {}).map(([vara, secciones]) => [
        vara,
        Object.fromEntries(
          Object.entries(secciones || {}).map(([sec, puestos]) => [
            sec,
            Array.isArray(puestos) ? puestos.map((p) => (p ? personaAlDia(p, censoPorId) : p)) : puestos,
          ])
        ),
      ])
    ),
  }))
}

// Todas las personas de un cuadrante
function personasDe(cuadrante) {
  const res = []
  ;(cuadrante || []).forEach((turno) =>
    Object.values(turno?.varas || {}).forEach((secciones) =>
      Object.values(secciones || {}).forEach((puestos) =>
        (puestos || []).forEach((p) => p && res.push(p))
      )
    )
  )
  return res
}

// -------------------------------------------------------------
//  QUE HA CAMBIADO desde que se guardaron (para avisar)
//  Devuelve [{ costalero_id, nombre, tipo, antes, ahora }]
//    tipo: 'altura' | 'nombre' | 'baja' | 'sin_ficha'
// -------------------------------------------------------------
export function cambiosDesdeCenso(personas, censoPorId = {}) {
  const vistos = new Set()
  const cambios = []
  const anotar = (cid, tipo, datos) => {
    const k = `${cid}|${tipo}`
    if (vistos.has(k)) return
    vistos.add(k)
    cambios.push({ costalero_id: cid, tipo, ...datos })
  }

  personas.forEach((p) => {
    const cid = p?.costalero_id
    if (!cid) return
    const c = censoPorId[cid]
    if (!c) return anotar(cid, 'sin_ficha', { nombre: p.nombre })
    if (c.baja) anotar(cid, 'baja', { nombre: c.nombre })
    if ((p.nombre || '') !== (c.nombre || '')) {
      anotar(cid, 'nombre', { nombre: c.nombre, antes: p.nombre, ahora: c.nombre })
    }
    if ('altura' in p && num(p.altura) !== num(c.altura)) {
      anotar(cid, 'altura', { nombre: c.nombre, antes: num(p.altura), ahora: num(c.altura) })
    }
  })
  return cambios
}

// -------------------------------------------------------------
//  PROCESIONES Y ENSAYOS
//  Devuelven { datos, cambios }: los datos ya al dia y lo que ha
//  cambiado respecto a lo guardado.
// -------------------------------------------------------------

export function procesionAlDia(procesion, censoPorId) {
  const cambios = cambiosDesdeCenso(
    [...personasDe(procesion.cuadrante_trono), ...personasDe(procesion.cuadrante_cruz)],
    censoPorId
  )
  return {
    datos: {
      ...procesion,
      cuadrante_trono: cuadranteAlDia(procesion.cuadrante_trono, censoPorId),
      cuadrante_cruz: cuadranteAlDia(procesion.cuadrante_cruz, censoPorId),
    },
    cambios,
  }
}

export function ensayoAlDia(ensayo, censoPorId) {
  // Lo que importa avisar es lo que esta colocado o convocado;
  // la copia del turno de la encuesta se pone al dia sin avisar.
  const cambios = cambiosDesdeCenso(
    [
      ...personasDe(ensayo.cuadrante),
      ...(ensayo.asistencia || []),
      ...(ensayo.encuesta || []),
    ],
    censoPorId
  )
  const turno = ensayo.turno_encuesta
  return {
    datos: {
      ...ensayo,
      encuesta: listaAlDia(ensayo.encuesta, censoPorId),
      asistencia: listaAlDia(ensayo.asistencia, censoPorId),
      cuadrante: cuadranteAlDia(ensayo.cuadrante, censoPorId),
      turno_encuesta: turno?.cuadrante
        ? { ...turno, cuadrante: cuadranteAlDia(turno.cuadrante, censoPorId) }
        : turno,
    },
    cambios,
  }
}

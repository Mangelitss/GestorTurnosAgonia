// =============================================================
//  UN TURNO COMPLETO
//
//  Se dibuja como se ve de verdad desde arriba: las varas en
//  columnas, la gente de delante, la pieza en medio y la gente de
//  detras. Va en una sola rejilla, una fila por puesto: asi el
//  puesto 2 de la izquierda queda a la altura del puesto 2 de la
//  derecha, y el numero de la izquierda es el que dice tu ficha.
// =============================================================

import { PIEZAS } from '@nucleo/constantes'
import { limpiarNombre } from '../lib/datos'
import { ESTILO_MARCA } from './Leyenda'

// "Izquierda" -> "Izq." en pantallas estrechas
const CORTO = { Izquierda: 'Izq.', Centro: 'Centro', Derecha: 'Der.' }

export default function CuadranteTurno({ turno, pieza = 'trono', resaltarId = null, marcas = {} }) {
  if (!turno) return null

  const info = PIEZAS[pieza]

  // Respeta el orden natural de las varas (Izquierda, Centro, Derecha)
  const varas = [
    ...info.varas.filter((v) => turno.varas?.[v]),
    ...Object.keys(turno.varas || {}).filter((v) => !info.varas.includes(v)),
  ]

  const filas = (seccion) => Math.max(0, ...varas.map((v) => turno.varas[v]?.[seccion]?.length || 0))
  const nDelante = filas('Delante')
  const nDetras = filas('Detras')

  const columnas = { gridTemplateColumns: `1.75rem repeat(${varas.length}, minmax(0, 1fr))` }
  const ancho = { gridColumn: `1 / span ${varas.length + 1}` }

  function pintarFilas(seccion, n) {
    return Array.from({ length: n }, (_, i) => (
      <div key={`${seccion}-${i}`} className="contents">
        <div className="flex items-center justify-center bg-morado-black font-sans text-xs font-semibold
                        tabular-nums text-oro-apagado">
          {i + 1}
        </div>
        {varas.map((v) => {
          const lista = turno.varas[v]?.[seccion] || []
          return (
            <Puesto
              key={v}
              existe={i < lista.length}
              persona={lista[i]}
              resaltarId={resaltarId}
              marcas={marcas}
            />
          )
        })}
      </div>
    ))
  }

  return (
    <div className="cartela animate-subir overflow-hidden p-[5px]">
      <h3 className="border-b border-oro/30 px-3 py-2.5 text-center font-titulo text-[14px] font-semibold
                     uppercase tracking-[0.14em] text-oro-pale">
        {pieza === 'cruz' ? 'Cruz Guía' : 'Trono'} · Turno {turno.id}
      </h3>

      <div className="grid gap-px bg-oro/15" style={columnas}>
        {/* Cabecera: nombre de cada vara */}
        <div className="bg-morado-black" aria-hidden="true" />
        {varas.map((v) => (
          <div key={v} className="bg-morado-black px-1 py-2 text-center font-sans text-xs font-semibold
                                  uppercase tracking-[0.05em] text-oro-light">
            <span className="sm:hidden">{CORTO[v] || v}</span>
            <span className="hidden sm:inline">Vara {v}</span>
          </div>
        ))}

        {nDelante > 0 && (
          <>
            <Franja estilo={ancho}>Delante</Franja>
            {pintarFilas('Delante', nDelante)}
          </>
        )}

        <div style={ancho} className="bg-morado py-1.5 text-center font-sans text-xs font-semibold uppercase
                                      tracking-[0.16em] text-oro-light">
          {pieza === 'cruz' ? 'Cruz' : 'Trono'}
        </div>

        {nDetras > 0 && (
          <>
            {pintarFilas('Detras', nDetras)}
            <Franja estilo={ancho}>Detrás</Franja>
          </>
        )}
      </div>
    </div>
  )
}

function Franja({ estilo, children }) {
  return (
    <div style={estilo} className="bg-morado-black py-1.5 text-center font-texto text-[14px] italic
                                   leading-none text-oro-apagado">
      {children}
    </div>
  )
}

function Puesto({ existe, persona, resaltarId, marcas }) {
  // Esta vara tiene menos puestos que las demas: hueco vacio
  if (!existe) return <div className="bg-morado-black/80" aria-hidden="true" />

  if (!persona) {
    return (
      <div className="flex min-h-[40px] items-center justify-center bg-morado-black px-1 font-texto
                      text-[13px] italic text-oro-apagado">
        libre
      </div>
    )
  }

  const yo = resaltarId && persona.costalero_id === resaltarId
  const marca = ESTILO_MARCA[marcas[persona.costalero_id]]

  const contenido = (
    <span className="min-w-0 break-words font-semibold [hyphens:auto]" lang="es">
      {limpiarNombre(persona.nombre)}
    </span>
  )

  if (yo) {
    return (
      <div className="flex min-h-[40px] animate-resplandor items-center bg-oro px-1.5 py-1 text-[13px]
                      font-extrabold leading-tight text-morado-black sm:px-2.5">
        {contenido}
      </div>
    )
  }

  // La marca va en una capa encima del fondo opaco de la celda
  return (
    <div className="bg-morado-black">
      <div className={`flex h-full min-h-[40px] items-center px-1.5 py-1 text-[13px] leading-tight sm:px-2.5 ${
        marca ? `border ${marca}` : 'text-crema'
      }`}>
        {contenido}
      </div>
    </div>
  )
}

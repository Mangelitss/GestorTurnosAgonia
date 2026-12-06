// =============================================================
//  LO QUE LE INTERESA AL COSTALERO
//
//  Arriba manda el puesto: la pieza y el turno en grande, el sitio
//  exacto en la vara y la primera carga. Luego el boton del
//  recorrido en 3D y el tramo a tramo: cuando carga, con que turno
//  y que pieza, y cuando descansa con que cometido. Al final,
//  entero, cada turno en el que va.
// =============================================================

import { useEffect, useMemo, useRef } from 'react'
import {
  ordenProcesional, cargaPorCostalero, describirPosicion,
} from '@nucleo/conflictos'
import { PIEZAS } from '@nucleo/constantes'
import { colorTurno } from '@nucleo/mapa'
import CuadranteTurno from './CuadranteTurno'
import Leyenda from './Leyenda'
import { Revelar, Rotulo } from './ui'

// La Cruz Guia va en plata en todo el portal
const PLATA = '#b3b9c3'

export default function FichaCostalero({
  procesion, persona, marcas = {}, onCambiar, saltarATramos = false, onSaltado, onVer3D,
}) {
  const tramoATramo = useRef(null)

  // Recien buscado: se baja solo hasta el tramo a tramo
  useEffect(() => {
    if (!saltarATramos) return undefined
    const id = setTimeout(() => {
      const el = tramoATramo.current
      if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 12, behavior: 'smooth' })
      onSaltado?.()
    }, 350)
    return () => clearTimeout(id)
  }, [saltarATramos, onSaltado])

  const { orden, puestos, primera, nota } = useMemo(() => {
    const orden = ordenProcesional(procesion, persona.id)
    const cargas = cargaPorCostalero(procesion)[persona.id] || []

    // Un mismo turno aparece en varios tramos: el puesto es el mismo,
    // asi que se agrupa para no repetirlo tres veces.
    const vistos = new Set()
    const puestos = []
    cargas.forEach((c) => {
      const clave = `${c.pieza}-${c.turno}`
      if (vistos.has(clave)) return
      vistos.add(clave)
      puestos.push({ pieza: c.pieza, turno: c.turno, ref: c.ref, tramos: [] })
    })
    // Primero el trono y luego la cruz, cada uno por orden de turno
    puestos.sort((a, b) => (a.pieza === b.pieza
      ? String(a.turno).localeCompare(String(b.turno), 'es', { numeric: true })
      : a.pieza === 'trono' ? -1 : 1))

    // En que tramos va cada puesto (numerados desde 1)
    orden.forEach((o) => {
      if (!o.carga) return
      o.partes.forEach((pt) => {
        const p = puestos.find((x) => x.pieza === pt.pieza && x.turno === pt.turno)
        if (p) p.tramos.push(o.indice + 1)
      })
    })

    return {
      orden,
      puestos,
      primera: orden.find((o) => o.carga) || null,
      nota: procesion.notas_costalero?.[persona.id] || '',
    }
  }, [procesion, persona.id])

  return (
    <div className="animate-aparecer space-y-7">

      {/* ---- Quien es y que le toca: el puesto manda ---- */}
      <div className="cartela p-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="min-w-0 font-texto text-[17px] italic leading-snug text-oro-suave">
            {persona.nombre}
          </h2>
          <button onClick={onCambiar} className="btn-discreto -mr-2 shrink-0 px-2">
            No soy yo
          </button>
        </div>

        {puestos.length === 0 ? (
          <p className="mt-3 font-titulo text-[22px] font-semibold leading-tight text-oro-pale">
            No apareces en ningún turno
          </p>
        ) : (
          <div className="mt-3 space-y-2.5">
            {puestos.map((p, i) => <MiTurno key={i} puesto={p} />)}
          </div>
        )}

        {primera && (
          <p className="mt-4 text-[16px] leading-snug text-crema">
            <span className="font-semibold text-oro-light">Primera carga:</span>{' '}
            tramo {primera.indice + 1}, {primera.recorrido || primera.tramo.nombre}
          </p>
        )}

        {onVer3D && (
          <button onClick={onVer3D} className="btn-linea mt-4 flex w-full items-center justify-center gap-2.5">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"
                 strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 2.5 3.5 7v10L12 21.5 20.5 17V7L12 2.5ZM3.5 7 12 11.5 20.5 7M12 11.5v10" />
            </svg>
            Ver el recorrido en 3D
          </button>
        )}

        {nota && (
          <div className="mt-4 rounded-sm border border-oro/40 bg-oro/[0.08] px-3.5 py-3">
            <p className="etiqueta mb-1">Nota del cuadrillero</p>
            <p className="prosa whitespace-pre-wrap text-crema">{nota}</p>
          </div>
        )}
      </div>

      {/* ---- Tramo a tramo ---- */}
      <div ref={tramoATramo} className="scroll-mt-3">
        <Rotulo>Tramo a tramo</Rotulo>
        <ol className="relative">
          <span
            className="absolute bottom-3 left-[13px] top-3 w-px origin-top animate-descender bg-oro/35"
            aria-hidden="true"
          />
          {orden.map((o, i) => (
            <Paso key={o.tramo.id || i} paso={o} numero={i + 1} />
          ))}
        </ol>
      </div>

      {/* ---- Sus turnos al completo (todos en los que sale) ---- */}
      {puestos.length > 0 && (
        <div>
          <Rotulo>{puestos.length > 1 ? 'Tus turnos completos' : 'Tu turno completo'}</Rotulo>
          <div className="space-y-5">
            <Leyenda pub={procesion} conYo />
            {puestos.map((p, i) => {
              const cuadrante = p.pieza === 'cruz'
                ? procesion.cuadrante_cruz
                : procesion.cuadrante_trono
              const turno = (cuadrante || []).find((t) => t.id === p.turno)
              return (
                <CuadranteTurno
                  key={i}
                  turno={turno}
                  pieza={p.pieza}
                  resaltarId={persona.id}
                  marcas={marcas}
                />
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}

// Un turno tuyo, en grande. El borde y el tinte llevan el color del
// turno, el mismo que en el mapa y en el 3D; la cruz, en plata.
function MiTurno({ puesto }) {
  const cruz = puesto.pieza === 'cruz'
  const color = cruz ? PLATA : colorTurno(puesto.turno)
  return (
    <div
      className="rounded-[3px] border px-3.5 py-3"
      style={{ borderColor: `${color}aa`, background: `linear-gradient(160deg, ${color}33, ${color}0d 70%)` }}
    >
      <p className="font-titulo text-[clamp(24px,8vw,30px)] font-semibold leading-none text-crema
                    [text-shadow:0_2px_10px_rgba(0,0,0,0.5)]">
        {cruz ? 'Cruz Guía' : PIEZAS.trono.nombre} · Turno {puesto.turno}
      </p>
      <p className="mt-2 text-[16px] font-semibold leading-snug text-crema first-letter:uppercase">
        {describirPosicion(puesto.ref).replace(/, /g, ' · ')}
      </p>
      {puesto.tramos.length > 0 && (
        <p className="mt-0.5 text-[15px] leading-snug text-crema-suave">
          {puesto.tramos.length > 1 ? 'Cargas en los tramos' : 'Cargas en el tramo'} {enumerar(puesto.tramos)}
        </p>
      )}
    </div>
  )
}

// [1, 4, 7] -> "1, 4 y 7"
function enumerar(lista) {
  if (lista.length < 2) return String(lista[0] ?? '')
  return `${lista.slice(0, -1).join(', ')} y ${lista[lista.length - 1]}`
}

// Un tramo del recorrido visto desde este costalero
function Paso({ paso, numero }) {
  const carga = paso.carga
  const pieza = carga ? paso.partes[0].pieza : null

  return (
    <Revelar as="li" className="relative pb-5 pl-10 last:pb-0">
      <span
        className={`absolute left-0 top-0 flex h-[27px] w-[27px] items-center justify-center rounded-full
                    border font-sans text-xs font-semibold ${
                      carga
                        ? pieza === 'cruz'
                          ? 'border-plata-300 bg-plata-500 text-white'
                          : 'border-oro-pale bg-oro text-morado-black'
                        : 'border-oro/30 bg-morado-black text-oro-apagado'
                    }`}
      >
        {numero}
      </span>

      <p className={`pt-0.5 text-[15px] font-bold leading-snug ${carga ? 'text-crema' : 'text-crema-suave'}`}>
        {paso.tramo.nombre}
      </p>

      {paso.recorrido && (
        <p className="mt-0.5 font-texto text-[16px] italic leading-snug text-oro-suave">{paso.recorrido}</p>
      )}

      <p className={`mt-1 text-[14px] font-semibold leading-snug ${
        carga
          ? pieza === 'cruz' ? 'text-plata-200' : 'text-oro-pale'
          : 'text-oro-apagado'
      }`}>
        {carga
          ? paso.partes.map((p) => `Cargas — Turno ${p.turno} (${PIEZAS[p.pieza].nombre})`).join(' + ')
          : `Descansas — ${paso.rol}`}
      </p>

      {paso.tramo.texto && (
        <p className="prosa mt-2 whitespace-pre-wrap text-[16px] text-crema-suave">
          {paso.tramo.texto}
        </p>
      )}
    </Revelar>
  )
}

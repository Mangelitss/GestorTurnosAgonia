// =============================================================
//  LO QUE LE INTERESA AL COSTALERO
//
//  Arriba, sus turnos de trono y de cruz y el boton del recorrido
//  en 3D. Luego tramo a tramo: cuando carga, con que turno y que
//  pieza, y cuando descansa con que cometido. Al final, entero,
//  cada turno en el que va.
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

  const { orden, puestos, nota } = useMemo(() => {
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
      puestos.push({ pieza: c.pieza, turno: c.turno, ref: c.ref })
    })
    // Primero el trono y luego la cruz, cada uno por orden de turno
    puestos.sort((a, b) => (a.pieza === b.pieza
      ? String(a.turno).localeCompare(String(b.turno), 'es', { numeric: true })
      : a.pieza === 'trono' ? -1 : 1))

    return {
      orden,
      puestos,
      nota: procesion.notas_costalero?.[persona.id] || '',
    }
  }, [procesion, persona.id])

  return (
    <div className="animate-aparecer space-y-7">

      {/* ---- Quien es y que le toca ---- */}
      <div className="cartela p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="etiqueta mb-1">Tu orden procesional</p>
            <h2 className="font-titulo text-[21px] font-semibold leading-tight text-oro-pale">
              {persona.nombre}
            </h2>
          </div>
          <button onClick={onCambiar} className="btn-discreto shrink-0">
            No soy yo
          </button>
        </div>

        {puestos.length > 0 ? (
          <div className={`mt-4 grid gap-2.5 ${puestos.length > 1 ? 'grid-cols-2' : 'grid-cols-1'}`}>
            {puestos.map((p, i) => <MiTurno key={i} puesto={p} />)}
          </div>
        ) : (
          <p className="mt-4 font-texto text-[16px] italic text-oro-light/60">No apareces en ningún turno.</p>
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
          <div className="mt-3 border-l-2 border-oro pl-3.5">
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

// Un turno tuyo, en grande: la pieza, la letra o el numero y tu sitio
function MiTurno({ puesto }) {
  const cruz = puesto.pieza === 'cruz'
  const color = cruz ? '#0284c7' : colorTurno(puesto.turno)
  return (
    <div
      className="relative overflow-hidden rounded-[3px] border px-3 pb-3 pt-2.5 text-center"
      style={{ borderColor: `${color}aa`, background: `linear-gradient(160deg, ${color}40, ${color}12 70%)` }}
    >
      <p className="font-titulo text-[10.5px] font-semibold uppercase tracking-[0.16em] text-crema/85">
        {cruz ? 'Cruz guía' : PIEZAS.trono.nombre}
      </p>
      <p className="mt-0.5 font-titulo text-[13px] font-semibold uppercase tracking-[0.1em] text-oro-light/80">
        Turno
      </p>
      <p className="font-titulo text-[40px] font-semibold leading-[1.05] text-crema [text-shadow:0_2px_10px_rgba(0,0,0,0.5)]">
        {puesto.turno}
      </p>
      <p className="mt-1 font-texto text-[14.5px] italic leading-snug text-crema/80 first-letter:uppercase">
        {describirPosicion(puesto.ref)}
      </p>
    </div>
  )
}

// Un tramo del recorrido visto desde este costalero
function Paso({ paso, numero }) {
  const carga = paso.carga
  const pieza = carga ? paso.partes[0].pieza : null

  return (
    <Revelar as="li" className="relative pb-5 pl-10 last:pb-0">
      <span
        className={`absolute left-0 top-0 flex h-[27px] w-[27px] items-center justify-center rounded-full
                    border font-titulo text-[11.5px] font-semibold ${
                      carga
                        ? pieza === 'cruz'
                          ? 'border-sky-300 bg-sky-500 text-white'
                          : 'border-oro-pale bg-oro text-morado-black'
                        : 'border-oro/30 bg-morado-black text-oro-light/60'
                    }`}
      >
        {numero}
      </span>

      <p className={`pt-0.5 text-[15px] font-bold leading-snug ${carga ? 'text-crema' : 'text-crema/65'}`}>
        {paso.tramo.nombre}
      </p>

      {paso.recorrido && (
        <p className="mt-0.5 font-texto text-[16px] italic leading-snug text-oro-light/65">{paso.recorrido}</p>
      )}

      <p className={`mt-1 text-[14px] font-semibold leading-snug ${
        carga
          ? pieza === 'cruz' ? 'text-sky-300' : 'text-oro-pale'
          : 'text-oro-light/60'
      }`}>
        {carga
          ? paso.partes.map((p) => `Cargas — Turno ${p.turno} (${PIEZAS[p.pieza].nombre})`).join(' + ')
          : `Descansas — ${paso.rol}`}
      </p>

      {paso.tramo.texto && (
        <p className="prosa mt-2 whitespace-pre-wrap text-[16px] text-crema/75">
          {paso.tramo.texto}
        </p>
      )}
    </Revelar>
  )
}

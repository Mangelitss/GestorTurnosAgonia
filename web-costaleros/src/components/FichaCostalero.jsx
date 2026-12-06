// =============================================================
//  LO QUE LE INTERESA AL COSTALERO
//
//  Tramo a tramo: cuando carga, con que turno y que pieza, y
//  cuando descansa con que cometido. Debajo, su sitio exacto en
//  la vara y el cuadrante entero de su turno.
// =============================================================

import { useMemo, useState } from 'react'
import {
  ordenProcesional, cargaPorCostalero, describirPosicion,
} from '@nucleo/conflictos'
import { PIEZAS } from '@nucleo/constantes'
import CuadranteTurno from './CuadranteTurno'
import { Revelar, Rotulo } from './ui'

export default function FichaCostalero({ procesion, persona, marcas = {}, onCambiar }) {
  const [verCuadrante, setVerCuadrante] = useState(false)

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
      primera: orden.find((o) => o.carga) || null,
      puestos,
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
            No cargas en esta procesión
          </p>
        ) : (
          <div className="mt-2 divide-y divide-oro/20">
            {puestos.map((p, i) => (
              <div key={i} className="py-3 first:pt-1 last:pb-1">
                <p className={`font-titulo text-[clamp(24px,8vw,30px)] font-semibold leading-none ${
                  p.pieza === 'cruz' ? 'text-plata-100' : 'text-oro-pale'
                }`}>
                  {PIEZAS[p.pieza].nombre} · Turno {p.turno}
                </p>
                <p className="mt-2 text-[16px] font-semibold leading-snug text-crema first-letter:uppercase">
                  {describirPosicion(p.ref).replace(/, /g, ' · ')}
                </p>
                {p.tramos.length > 1 && (
                  <p className="mt-0.5 text-[15px] leading-snug text-crema-suave">
                    Cargas en los tramos {enumerar(p.tramos)}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}

        {primera && (
          <p className="mt-3 border-t border-oro/20 pt-3 text-[16px] leading-snug text-crema">
            <span className="font-semibold text-oro-light">Primera carga:</span>{' '}
            tramo {primera.indice + 1}, {primera.recorrido || primera.tramo.nombre}
          </p>
        )}

        {nota && (
          <div className="mt-4 rounded-sm border border-oro/40 bg-oro/[0.08] px-3.5 py-3">
            <p className="etiqueta mb-1">Nota del cuadrillero</p>
            <p className="prosa whitespace-pre-wrap text-crema">{nota}</p>
          </div>
        )}
      </div>

      {/* ---- Tramo a tramo ---- */}
      <div>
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

      {/* ---- Su turno al completo ---- */}
      {puestos.length > 0 && (
        <div>
          <Rotulo>Con quién vas</Rotulo>

          {!verCuadrante ? (
            <button onClick={() => setVerCuadrante(true)} className="btn-linea w-full">
              Ver {puestos.length > 1 ? 'mis turnos' : 'mi turno'}
            </button>
          ) : (
            <div className="space-y-5">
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
              <button onClick={() => setVerCuadrante(false)} className="btn-linea w-full">
                Ocultar
              </button>
            </div>
          )}
        </div>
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
          ? pieza === 'cruz' ? 'text-plata-300' : 'text-oro-pale'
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

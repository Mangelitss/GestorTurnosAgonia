// =============================================================
//  RECORRIDO OFICIAL Y NORMATIVA
//  Lo mismo que ve el cuadrillero en la pestaña Publicar, pero
//  en modo lectura.
// =============================================================

import { useMemo } from 'react'
import { tramosOrdenados, ordenProcesional } from '@nucleo/conflictos'
import { FASES, PIEZAS } from '@nucleo/constantes'
import { Revelar, Rotulo, Vacio } from './ui'
import { TenerEnCuenta } from './InfoPublicacion'

export default function Recorrido({ procesion, yo = null, onVer3D }) {
  const tramos = tramosOrdenados(procesion.tramos || [])

  // Si ya te has buscado: que piezas cargas en cada tramo
  const mio = useMemo(() => {
    const m = {}
    if (!yo) return m
    ordenProcesional(procesion, yo.id).forEach((o) => {
      if (o.carga) m[o.tramo.id] = new Set(o.partes.map((p) => p.pieza))
    })
    return m
  }, [procesion, yo])
  const cargasAlgo = Object.keys(mio).length > 0

  const tenerEnCuenta = procesion.info?.tener_en_cuenta

  if (tramos.length === 0 && !procesion.normativa && !tenerEnCuenta) {
    return <Vacio titulo="Sin recorrido publicado" texto="El cuadrillero aún no ha definido los tramos." />
  }

  // Se separa ida y regreso porque entre medias hay descanso
  const porFase = [FASES.ida, FASES.regreso]
    .map((f) => ({ fase: f, lista: tramos.filter((t) => t.fase === f.id) }))
    .filter((g) => g.lista.length > 0)

  let numero = 0

  return (
    <div className="animate-aparecer space-y-8">
      {onVer3D && (
        <button onClick={onVer3D} className="btn-linea flex w-full items-center justify-center gap-2.5">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"
               strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M12 2.5 3.5 7v10L12 21.5 20.5 17V7L12 2.5ZM3.5 7 12 11.5 20.5 7M12 11.5v10" />
          </svg>
          Ver el recorrido en 3D
        </button>
      )}

      <TenerEnCuenta texto={tenerEnCuenta} />

      {cargasAlgo && (
        <p className="flex items-center gap-2 text-[15px] text-crema-suave">
          <span className="h-3 w-3 shrink-0 rounded-full bg-oro" aria-hidden="true" />
          En dorado, los tramos en los que cargas.
        </p>
      )}

      {porFase.map(({ fase, lista }) => (
        <div key={fase.id}>
          <Rotulo>{fase.nombre}</Rotulo>
          <ol className="relative">
            <span
              className="absolute bottom-3 left-[13px] top-3 w-px origin-top animate-descender bg-oro/35"
              aria-hidden="true"
            />
            {lista.map((t) => {
              numero += 1
              return <Tramo key={t.id} tramo={t} numero={numero} mias={mio[t.id]} />
            })}
          </ol>
        </div>
      ))}

      {procesion.normativa && (
        <div>
          <Rotulo>Normativa de la cuadrilla</Rotulo>
          <p className="prosa whitespace-pre-wrap rounded-sm border border-oro/25 bg-morado-black/50 px-4 py-3">
            {procesion.normativa}
          </p>
        </div>
      )}
    </div>
  )
}

function Tramo({ tramo, numero, mias }) {
  const cargo = !!mias
  return (
    <Revelar as="li" className="relative pb-5 pl-10 last:pb-0">
      <span
        className={`absolute left-0 top-0 flex h-[27px] w-[27px] items-center justify-center rounded-full
                   border font-sans text-xs font-semibold ${
                     cargo ? 'border-oro-pale bg-oro text-morado-black' : 'border-oro/60 bg-morado-black text-oro-pale'
                   }`}
      >
        {numero}
      </span>

      <p className="pt-0.5 text-[15px] font-bold leading-snug text-crema">{tramo.nombre}</p>

      {(tramo.desde || tramo.hasta) && (
        <p className="mt-0.5 font-texto text-[16px] italic leading-snug text-oro-suave">
          {tramo.desde || '—'} — {tramo.hasta || '—'}
        </p>
      )}

      {(tramo.turno_trono || tramo.turno_cruz) && (
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {tramo.turno_trono && (
            <span className={`rounded-sm border px-2 py-0.5 text-xs font-bold ${
              mias?.has('trono')
                ? 'border-oro-pale bg-oro text-morado-black'
                : 'border-oro/45 bg-oro/15 text-oro-light'
            }`}>
              {PIEZAS.trono.nombre} {tramo.turno_trono}{mias?.has('trono') && ' · vas tú'}
            </span>
          )}
          {tramo.turno_cruz && (
            <span className={`rounded-sm border px-2 py-0.5 text-xs font-bold ${
              mias?.has('cruz')
                ? 'border-plata-100 bg-plata-200 text-plata-900'
                : 'border-plata-400/45 bg-plata-500/15 text-plata-200'
            }`}>
              Cruz {tramo.turno_cruz}{mias?.has('cruz') && ' · vas tú'}
            </span>
          )}
        </div>
      )}

      {tramo.texto && (
        <p className="prosa mt-2 whitespace-pre-wrap text-[16px] text-crema-suave">
          {tramo.texto}
        </p>
      )}
    </Revelar>
  )
}

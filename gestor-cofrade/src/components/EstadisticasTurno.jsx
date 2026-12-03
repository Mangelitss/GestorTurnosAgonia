// =============================================================
//  PANEL DE ESTADISTICAS DE UN TURNO
// =============================================================

import { useState } from 'react'
import { SECCIONES } from '../lib/constantes'
import { varasDeTurno } from '../lib/cuadrante'
import { escalaCalor, RANGO_AVISO_CM, FLEXION_VARA_CM } from '../lib/estadisticas'

// --- Resumen compacto bajo cada vara ---
export function ResumenVara({ stats, vara, seccion }) {
  const g = stats?.grupos?.[vara]?.[seccion]
  if (!g) return null

  const alerta = g.rango > RANGO_AVISO_CM

  return (
    <div className={`text-[10px] text-center px-1 py-1 rounded mt-1 ${
      alerta ? 'bg-amber-50 text-amber-800' : 'text-slate-400'
    }`}>
      {g.ocupadas > 0 ? (
        <>
          <span className="tabular-nums">{g.media.toFixed(0)} cm</span>
          {g.ocupadas > 1 && (
            <>
              {' · '}
              <span className={`tabular-nums ${alerta ? 'font-bold' : ''}`}>
                ±{g.rango}
              </span>
            </>
          )}
          {g.sinTocar > 0 && (
            <span className="block text-red-600 font-semibold">
              {g.sinTocar} sin tocar
            </span>
          )}
        </>
      ) : (
        <span>—</span>
      )}
    </div>
  )
}

// --- Panel completo desplegable ---
export default function EstadisticasTurno({ stats, turno, pieza = 'trono' }) {
  const [abierto, setAbierto] = useState(false)
  if (!stats) return null

  const varas = varasDeTurno(turno)

  return (
    <div className="border-t border-slate-200">
      <div className="flex items-center gap-2.5 px-5 py-3 flex-wrap">
        <button
          type="button"
          onClick={() => setAbierto((a) => !a)}
          aria-expanded={abierto}
          className={`btn-ghost py-2 ${abierto ? 'border-morado/50 text-morado' : ''}`}
        >
          <span>📊 {abierto ? 'Ocultar estadísticas' : 'Ver estadísticas'}</span>
          <svg
            width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
            className={`transition-transform duration-200 ${abierto ? 'rotate-180' : ''}`}
          >
            <path d="M6 9l6 6 6-6" />
          </svg>
        </button>

        {stats.avisos.length > 0 && (
          <span className="chip bg-amber-100 text-amber-800">
            ⚠️ {stats.avisos.length} aviso{stats.avisos.length === 1 ? '' : 's'}
          </span>
        )}

        <span className="flex-1" />
        <span className="text-xs text-slate-400">
          {stats.mediaGeneral.toFixed(0)} cm de media
        </span>
      </div>

      {abierto && (
        <div className="animate-subir px-5 pb-5 space-y-4 bg-slate-50/50">

          {/* ---- Avisos ---- */}
          {stats.avisos.length > 0 && (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 space-y-1">
              {stats.avisos.map((a, i) => (
                <p key={i} className="text-xs text-amber-900 flex gap-1.5">
                  <span>⚠️</span>
                  <span>{a.texto}</span>
                </p>
              ))}
              <p className="text-[10px] text-amber-700/70 pt-1">
                La vara flexiona unos {FLEXION_VARA_CM} cm: por encima de esa
                diferencia, el más bajo deja de tocarla.
              </p>
            </div>
          )}

          {/* ---- Por vara, dibujado como el trono ---- */}
          <MapaVaras stats={stats} varas={varas} pieza={pieza} />

          {/* ---- Delante contra detrás ---- */}
          <div>
            <p className="label mb-2">Mitad delantera contra trasera</p>
            <div className="grid grid-cols-2 gap-3">
              {SECCIONES.map((sec) => {
                const m = stats.porMitad[sec]
                return (
                  <div key={sec} className="bg-white rounded-lg border border-slate-200 p-3">
                    <p className="text-[10px] font-bold text-oro-dark uppercase tracking-wide mb-1.5">
                      {sec === 'Detras' ? 'Detrás' : 'Delante'}
                    </p>
                    <p className="text-xl font-bold text-morado tabular-nums leading-none">
                      {m.ocupadas ? `${m.media.toFixed(1)}` : '—'}
                      <span className="text-xs font-normal text-slate-400 ml-1">cm</span>
                    </p>
                    <p className="text-[11px] text-slate-500 mt-1.5">
                      {m.ocupadas ? `${m.min}–${m.max} cm` : 'Sin costaleros'}
                    </p>
                  </div>
                )
              })}
            </div>

            {stats.porMitad.Delante.ocupadas > 0 && stats.porMitad.Detras.ocupadas > 0 && (
              <p className="text-[11px] text-slate-500 mt-2 text-center">
                Diferencia entre mitades:{' '}
                <b className="text-slate-700">
                  {Math.abs(stats.porMitad.Delante.media - stats.porMitad.Detras.media).toFixed(1)} cm
                </b>
              </p>
            )}
          </div>

          {/* ---- Equilibrio Izq/Der por altura ---- */}
          {stats.equilibrio && <EquilibrioVaras stats={stats} />}
        </div>
      )}
    </div>
  )
}

// =============================================================
//  POR VARA: el trono visto desde arriba
//  Una columna por vara, delante arriba y detrás abajo, separadas
//  por la barra del trono, como en el cuadrante.
// =============================================================

function MapaVaras({ stats, varas, pieza }) {
  const columnas = { gridTemplateColumns: `repeat(${varas.length}, minmax(0, 1fr))` }

  const fila = (sec) => (
    <div className="grid gap-2" style={columnas}>
      {varas.map((vara) => (
        <CeldaVara key={vara} g={stats.grupos[vara][sec]} />
      ))}
    </div>
  )

  return (
    <div>
      <p className="label mb-2">Por vara</p>

      <div className="bg-white rounded-lg border border-slate-200 p-3">
        {/* Nombres de las varas */}
        <div className="grid gap-2 mb-1.5" style={columnas}>
          {varas.map((vara) => (
            <p key={vara} className="text-[10px] font-bold text-morado/60 uppercase tracking-widest text-center">
              {vara}
            </p>
          ))}
        </div>

        <p className="text-[9px] font-semibold text-oro-dark uppercase tracking-[0.3em] text-center mb-1">
          Delante
        </p>
        {fila('Delante')}

        {/* Barra del trono */}
        <div className="my-2 rounded-md bg-gradient-to-r from-morado-deep via-morado to-morado-deep py-1.5 text-center">
          <span className="text-[10px] font-bold text-oro tracking-[0.5em]">{pieza === 'cruz' ? '† C R U Z †' : '† T R O N O †'}</span>
        </div>

        {fila('Detras')}
        <p className="text-[9px] font-semibold text-oro-dark uppercase tracking-[0.3em] text-center mt-1">
          Detrás
        </p>

        {/* Vara completa */}
        <div className="grid gap-2 mt-2 pt-2 border-t border-slate-100" style={columnas}>
          {varas.map((vara) => {
            const v = stats.porVara[vara]
            return (
              <div key={vara} className="text-center rounded-md bg-slate-50 py-1.5">
                <p className="text-[9px] text-slate-400 uppercase">Vara completa</p>
                <p className="text-sm font-bold text-morado tabular-nums leading-tight">
                  {v.ocupadas ? v.media.toFixed(1) : '—'}
                  {v.ocupadas > 0 && <span className="text-[10px] font-normal text-slate-400 ml-0.5">cm</span>}
                </p>
                <p className="text-[10px] text-slate-500 tabular-nums">
                  {v.ocupadas > 1 ? `±${v.rango} cm · ` : ''}{v.ocupadas}/{v.plazas}
                </p>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

// Un grupo (vara y sección): media grande, rango y ocupación
function CeldaVara({ g }) {
  const alerta = g.ocupadas > 1 && g.rango > RANGO_AVISO_CM
  const completa = g.ocupadas === g.plazas

  return (
    <div className={`rounded-md border px-2 py-2 text-center ${
      alerta ? 'bg-amber-50 border-amber-300' : 'bg-white border-slate-200'
    }`}>
      <p className="text-lg font-bold text-slate-700 tabular-nums leading-none">
        {g.ocupadas ? g.media.toFixed(1) : '—'}
        {g.ocupadas > 0 && <span className="text-[10px] font-normal text-slate-400 ml-0.5">cm</span>}
      </p>

      <p className="text-[11px] tabular-nums mt-1 space-x-1.5">
        {g.ocupadas > 1 && (
          <span className={alerta ? 'text-amber-800 font-bold' : 'text-slate-500'}>
            ±{g.rango} cm
          </span>
        )}
        <span className={completa ? 'text-slate-400' : 'text-amber-700 font-semibold'}>
          {g.ocupadas}/{g.plazas}
        </span>
      </p>

      {g.sinTocar > 0 && (
        <p className="text-[10px] text-red-600 font-semibold mt-0.5">
          {g.sinTocar} sin tocar
        </p>
      )}
    </div>
  )
}

// =============================================================
//  EQUILIBRIO IZQUIERDA · DERECHA (por altura media)
// =============================================================

function EquilibrioVaras({ stats }) {
  const izq = stats.grupos.Izquierda
  const der = stats.grupos.Derecha
  if (!izq || !der) return null

  const filas = [
    {
      etiqueta: 'Delante',
      i: izq.Delante.media,
      d: der.Delante.media,
      hayI: izq.Delante.ocupadas > 0,
      hayD: der.Delante.ocupadas > 0,
    },
    {
      etiqueta: 'Detrás',
      i: izq.Detras.media,
      d: der.Detras.media,
      hayI: izq.Detras.ocupadas > 0,
      hayD: der.Detras.ocupadas > 0,
    },
  ]

  const totalI = stats.porVara.Izquierda.media
  const totalD = stats.porVara.Derecha.media
  const difTotal = Math.abs(totalI - totalD)

  const colorDif = (dif) =>
    dif >= 3 ? 'text-amber-700' : dif >= 1.5 ? 'text-slate-600' : 'text-emerald-600'

  return (
    <div>
      <p className="label mb-2">Equilibrio izquierda · derecha</p>

      <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
        {/* Cabecera */}
        <div className="grid grid-cols-[1fr_auto_1fr] bg-slate-50 border-b border-slate-200">
          <p className="text-[10px] font-bold text-morado uppercase tracking-wide text-center py-1.5">
            Izquierda
          </p>
          <p className="text-[10px] text-slate-400 uppercase tracking-wide text-center py-1.5 px-4">
            Diferencia
          </p>
          <p className="text-[10px] font-bold text-morado uppercase tracking-wide text-center py-1.5">
            Derecha
          </p>
        </div>

        {/* Delante y detrás */}
        {filas.map((f) => {
          const dif = Math.abs(f.i - f.d)
          const hay = f.hayI && f.hayD
          return (
            <div
              key={f.etiqueta}
              className="grid grid-cols-[1fr_auto_1fr] items-center border-b border-slate-100"
            >
              <div className="text-center py-2">
                <p className="text-[9px] text-slate-400 uppercase">{f.etiqueta}</p>
                <p className="text-base font-bold text-slate-700 tabular-nums leading-tight">
                  {f.hayI ? `${f.i.toFixed(1)}` : '—'}
                  {f.hayI && <span className="text-[10px] font-normal text-slate-400 ml-0.5">cm</span>}
                </p>
              </div>

              <div className="text-center px-4">
                <p className={`text-xs font-bold tabular-nums ${hay ? colorDif(dif) : 'text-slate-300'}`}>
                  {hay ? `${dif.toFixed(1)} cm` : '—'}
                </p>
              </div>

              <div className="text-center py-2">
                <p className="text-[9px] text-slate-400 uppercase">{f.etiqueta}</p>
                <p className="text-base font-bold text-slate-700 tabular-nums leading-tight">
                  {f.hayD ? `${f.d.toFixed(1)}` : '—'}
                  {f.hayD && <span className="text-[10px] font-normal text-slate-400 ml-0.5">cm</span>}
                </p>
              </div>
            </div>
          )
        })}

        {/* Media de la vara completa */}
        <div className="grid grid-cols-[1fr_auto_1fr] items-center bg-slate-50">
          <div className="text-center py-2">
            <p className="text-[9px] text-slate-400 uppercase">Media de la vara</p>
            <p className="text-lg font-bold text-morado tabular-nums leading-tight">
              {totalI > 0 ? totalI.toFixed(1) : '—'}
              {totalI > 0 && <span className="text-[10px] font-normal text-slate-400 ml-0.5">cm</span>}
            </p>
          </div>

          <div className="text-center px-4">
            <p className={`text-sm font-bold tabular-nums ${colorDif(difTotal)}`}>
              {difTotal.toFixed(1)} cm
            </p>
          </div>

          <div className="text-center py-2">
            <p className="text-[9px] text-slate-400 uppercase">Media de la vara</p>
            <p className="text-lg font-bold text-morado tabular-nums leading-tight">
              {totalD > 0 ? totalD.toFixed(1) : '—'}
              {totalD > 0 && <span className="text-[10px] font-normal text-slate-400 ml-0.5">cm</span>}
            </p>
          </div>
        </div>
      </div>

      {difTotal >= 3 && (
        <p className="text-[11px] text-amber-700 mt-1.5 text-center">
          ⚠️ Las dos varas se llevan {difTotal.toFixed(1)} cm: el trono puede escorarse hacia{' '}
          {totalI > totalD ? 'la izquierda' : 'la derecha'}.
        </p>
      )}
    </div>
  )
}

// --- Leyenda del mapa de calor ---
export function LeyendaCalor({ stats }) {
  if (!stats) return null
  const escala = escalaCalor(stats)

  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-2 flex-wrap text-[11px]">
        <span className="text-slate-400 font-semibold uppercase tracking-wide">
          Peso que carga:
        </span>
        <div className="flex rounded overflow-hidden border border-slate-200">
          {escala.map((e, i) => (
            <span
              key={i}
              className="px-2 py-0.5 tabular-nums"
              style={{ backgroundColor: e.fondo, color: e.texto }}
            >
              {e.etiqueta}
            </span>
          ))}
        </div>
      </div>

      <p className="text-[11px] text-slate-500">
        Mientras el mapa esté encendido, los colores de conflicto y de repetidor
        quedan ocultos para que solo se lea el peso. Al apagarlo vuelven.
      </p>
    </div>
  )
}

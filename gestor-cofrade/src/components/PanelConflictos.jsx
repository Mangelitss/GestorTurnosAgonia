// =============================================================
//  PANEL Y LEYENDA DE CONFLICTOS
// =============================================================

import { useState } from 'react'
import { LISTA_CONFLICTOS, CONFLICTOS } from '../lib/constantes'
import Icono from './Icono'
import { cuenta } from '../lib/plural'

// --- Leyenda de colores ---
export function LeyendaConflictos({ compacta = false }) {
  return (
    <div className={`flex flex-wrap items-center gap-x-4 gap-y-1.5 ${compacta ? 'text-xs' : 'text-xs'}`}>
      <span className="text-slate-500 font-semibold uppercase tracking-wide">Leyenda:</span>
      {LISTA_CONFLICTOS.map((c) => (
        <span key={c.id} className="flex items-center gap-1.5 text-slate-600" title={c.descripcion}>
          <IconoConflicto c={c} />
          {c.corto}
          {c.bloquea_publicacion && <span className="text-red-500 font-bold">*</span>}
        </span>
      ))}
      <span className="text-slate-500">
        <span className="text-red-500 font-bold">*</span> impide publicar
      </span>
    </div>
  )
}

// Cada tipo con su icono y su color: no se distinguen solo por el color
export function IconoConflicto({ c }) {
  return (
    <span className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded ${c.chip}`}>
      <Icono i={c.icono} />
    </span>
  )
}

// --- Leyenda de piezas (trono / cruz) ---
export function LeyendaPiezas() {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs">
      <span className="flex items-center gap-1.5 text-slate-600">
        <span className="w-2.5 h-2.5 rounded-full bg-morado shrink-0" /> Trono
      </span>
      <span className="flex items-center gap-1.5 text-slate-600">
        <span className="w-2.5 h-2.5 rounded-full bg-plata-500 shrink-0" /> Cruz Guía
      </span>
    </div>
  )
}

// --- Panel con el detalle de los conflictos ---
export default function PanelConflictos({ resultado, compacto = false }) {
  // Grupos desplegados (por id). Empiezan todos plegados.
  const [abiertos, setAbiertos] = useState(() => new Set())
  const alternar = (id) => setAbiertos((a) => {
    const n = new Set(a)
    if (n.has(id)) n.delete(id)
    else n.add(id)
    return n
  })

  if (!resultado) return null

  const { porTipo, total, bloqueantes, puedePublicar } = resultado
  const conAvisos = LISTA_CONFLICTOS.filter((c) => porTipo[c.id]?.length).map((c) => c.id)
  const todoAbierto = conAvisos.length > 0 && conAvisos.every((id) => abiertos.has(id))

  if (total === 0) {
    return (
      <div className="card p-4 border-emerald-200 bg-emerald-50/50">
        <p className="text-sm text-emerald-800 font-semibold flex items-center gap-2">
          <span><Icono i="tabler:check" /></span> No hay ningún conflicto. El cuadrante está limpio.
        </p>
      </div>
    )
  }

  return (
    <div className="card overflow-hidden">
      <div className={`px-5 py-3 border-b ${
        puedePublicar
          ? 'bg-amber-50 border-amber-200'
          : 'bg-red-50 border-red-200'
      }`}>
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <p className={`text-sm font-bold ${puedePublicar ? 'text-amber-800' : 'text-red-800'}`}>
            {puedePublicar
              ? `${cuenta(total, 'aviso', 'avisos')} — puedes publicar`
              : `${cuenta(bloqueantes, 'conflicto impide', 'conflictos impiden')} publicar`}
          </p>
          <div className="flex gap-1.5 flex-wrap items-center">
            {LISTA_CONFLICTOS.map((c) => {
              const n = porTipo[c.id]?.length || 0
              if (!n) return null
              return (
                <button
                  key={c.id}
                  onClick={() => alternar(c.id)}
                  aria-pressed={abiertos.has(c.id)}
                  className={`chip ${c.chip} cursor-pointer transition hover:brightness-95 ${
                    abiertos.has(c.id) ? 'ring-2 ring-offset-1 ring-current' : ''
                  }`}
                >
                  <Icono i={c.icono} /> {c.corto}: {n}
                </button>
              )
            })}
            <button
              onClick={() => setAbiertos(todoAbierto ? new Set() : new Set(conAvisos))}
              className="ml-1 text-xs font-semibold text-slate-600 hover:text-morado"
            >
              <Icono i={todoAbierto ? 'tabler:fold' : 'tabler:fold-down'} /> {todoAbierto ? 'Plegar todo' : 'Abrir todo'}
            </button>
          </div>
        </div>
      </div>

      <div className="divide-y divide-slate-100 max-h-96 overflow-y-auto">
        {LISTA_CONFLICTOS.map((c) => {
          const lista = porTipo[c.id] || []
          if (!lista.length) return null
          const desplegado = abiertos.has(c.id)

          return (
            <div key={c.id}>
              <button
                onClick={() => alternar(c.id)}
                aria-expanded={desplegado}
                className="w-full flex items-center gap-2.5 px-5 py-2.5 hover:bg-slate-50 transition text-left"
              >
                <IconoConflicto c={c} />
                <span className="font-semibold text-sm text-slate-800 flex-1">
                  {c.nombre}
                </span>
                <span className="chip bg-slate-100 text-slate-600">{lista.length}</span>
                {c.bloquea_publicacion && (
                  <span className="chip bg-red-100 text-red-700">Bloquea</span>
                )}
                <span className="text-slate-500 text-xs"><Icono i={desplegado ? 'tabler:chevron-down' : 'tabler:chevron-right'} /></span>
              </button>

              {desplegado && (
                <ul className="px-5 pb-3 space-y-1">
                  {lista.slice(0, compacto ? 5 : 50).map((i, k) => (
                    <li key={k} className="text-xs text-slate-600 flex gap-2 pl-5">
                      <span className="text-slate-500">•</span>
                      <span>
                        <b className="text-slate-800">{i.nombre}</b> — {i.detalle}
                      </span>
                    </li>
                  ))}
                  {compacto && lista.length > 5 && (
                    <li className="text-xs text-slate-500 pl-7">
                      … y {lista.length - 5} más
                    </li>
                  )}
                </ul>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

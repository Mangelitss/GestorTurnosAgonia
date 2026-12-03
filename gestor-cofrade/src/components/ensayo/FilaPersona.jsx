// =============================================================
//  FILA DE UNA PERSONA EN LAS LISTAS DEL ENSAYO
//  Se puede arrastrar a un puesto del turno.
// =============================================================

import { useState } from 'react'
import { normalizar } from '../../lib/censo'
import { preferencia, siglaHombro } from '../../lib/hombros'
import { ordenarPorAltura, ordenarPorNombre } from '../../lib/ensayos'
import { TIPO_ARRASTRE } from '../PanelCostaleros'
import Icono from '../Icono'

export default function FilaPersona({
  persona: p, censoPorId, arrastrable, estilo = 'border-slate-200 bg-white', linea, children,
}) {
  const sigla = siglaHombro(preferencia(p, censoPorId))
  const repite = censoPorId[p.costalero_id]?.puede_repetir === true

  return (
    <li
      draggable={arrastrable}
      onDragStart={(e) => {
        e.dataTransfer.setData(TIPO_ARRASTRE, p.costalero_id)
        e.dataTransfer.effectAllowed = 'copy'
      }}
      className={`group rounded-lg border px-2.5 py-1.5 transition-colors ${estilo}
                  ${arrastrable ? 'cursor-grab active:cursor-grabbing hover:border-oro' : ''}`}
    >
      <div className="flex items-center gap-1.5">
        <span className="flex-1 min-w-0 truncate text-[13px] font-medium text-slate-800" title={p.nombre}>
          {p.nombre}
        </span>
        {sigla && <span className="text-[9px] font-bold text-sky-600" title="Hombro preferido">({sigla})</span>}
        {repite && <span className="text-[9px] font-bold text-amber-700" title="Puede repetir turno">R</span>}
        <span className="text-[11px] text-slate-500 tabular-nums shrink-0">{p.altura} cm</span>
        {children}
      </div>
      {linea && <div className="text-[11px] mt-0.5 flex items-center gap-1.5 flex-wrap">{linea}</div>}
    </li>
  )
}

// Texto con los turnos en los que esta alguien
export function LineaTurnos({ letras }) {
  if (!letras?.length) {
    return <span className="text-amber-700 font-semibold">Sin colocar</span>
  }
  return <span className="text-slate-500">Turno {letras.join(', ')}</span>
}

// Buscador interno y orden de una lista
export function useFiltroLista(lista) {
  const [texto, setTexto] = useState('')
  const [orden, setOrden] = useState('altura')   // 'altura' | 'nombre'

  const q = normalizar(texto)
  const base = orden === 'altura' ? ordenarPorAltura(lista) : ordenarPorNombre(lista)
  const visibles = q ? base.filter((p) => normalizar(p.nombre).includes(q)) : base

  const controles = (
    <div className="flex items-center gap-2">
      <div className="relative flex-1 min-w-0">
        <Icono i="tabler:search" className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          className="input py-1.5 pl-8"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          placeholder="Buscar en la lista…"
        />
      </div>
      <button
        type="button"
        onClick={() => setOrden((o) => (o === 'altura' ? 'nombre' : 'altura'))}
        className="btn-ghost text-xs px-2.5 py-1.5 shrink-0"
        title={orden === 'altura' ? 'Ordenado por altura' : 'Ordenado por nombre'}
      >
        <Icono i={orden === 'altura' ? 'tabler:arrows-sort' : 'tabler:sort-a-z'} />
        {orden === 'altura' ? 'Altura' : 'Nombre'}
      </button>
    </div>
  )

  return { visibles, controles }
}

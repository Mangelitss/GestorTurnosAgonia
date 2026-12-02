// =============================================================
//  LISTA DE ASISTENCIA REAL (rojo, a la derecha)
//
//  El dia del ensayo se pasa lista: se marca a cada uno segun llega
//  (filas grandes, pensadas para tocar en la tablet) y se añade a
//  quien venga sin haber respondido que si. Al cerrar el pase se
//  propone como dejar el turno.
// =============================================================

import { useState } from 'react'
import ListaLateral from './ListaLateral'
import { LineaTurnos, useFiltroLista } from './FilaPersona'
import BuscadorCostaleros from './BuscadorCostaleros'
import { PASE, idsDe } from '../../lib/ensayos'
import { preferencia, siglaHombro } from '../../lib/hombros'
import { TIPO_ARRASTRE } from '../PanelCostaleros'
import Icono from '../Icono'

const FILTROS = [
  { id: 'todos', label: 'Todos' },
  { id: 'esperando', label: 'Por llegar' },
  { id: 'vinieron', label: 'Han venido' },
  { id: 'sorpresa', label: 'Sin avisar' },
]

const hora = (iso) => (iso
  ? new Date(iso).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })
  : '')

export default function ListaAsistencia({
  ensayo, censo, censoPorId, turnos, sePuedeColocar,
  editable, abierto, onAlternar,
  onEmpezar, onMarcar, onSinAvisar, onNoExiste, onCerrarPase, onReabrirPase,
}) {
  const [filtro, setFiltro] = useState('todos')
  const estado = ensayo.pase?.estado || PASE.SIN_EMPEZAR
  const encuesta = ensayo.encuesta || []
  const asistencia = ensayo.asistencia || []
  const vinieron = idsDe(asistencia)
  const dijeron = idsDe(encuesta)

  // Todos los que pueden aparecer: la encuesta y los que llegaron sin avisar
  const todos = [...encuesta, ...asistencia.filter((p) => !dijeron.has(p.costalero_id))]
  const cumple = {
    todos: () => true,
    esperando: (p) => !vinieron.has(p.costalero_id),
    vinieron: (p) => vinieron.has(p.costalero_id),
    sorpresa: (p) => !dijeron.has(p.costalero_id),
  }
  const { visibles, controles } = useFiltroLista(todos.filter(cumple[filtro]))

  const cuantos = (id) => todos.filter(cumple[id]).length
  const sorpresas = cuantos('sorpresa')

  return (
    <ListaLateral
      lado="der"
      tema="rojo"
      icono="tabler:user-check"
      titulo="Asistencia real"
      contador={asistencia.length}
      abierto={abierto}
      onAlternar={onAlternar}
    >
      <div className="p-3 space-y-2.5 border-b border-slate-200">
        <div>
          <h2 className="font-serif text-base font-bold text-rojo flex items-center gap-2">
            <Icono i="tabler:user-check" /> Asistencia real
            {estado === PASE.EN_CURSO && <span className="chip bg-rojo/10 text-rojo">Pasando lista</span>}
            {estado === PASE.CERRADO && (
              <span className="chip bg-slate-100 text-slate-600">Cerrado {hora(ensayo.pase?.cerrado_en)}</span>
            )}
          </h2>
          {estado !== PASE.SIN_EMPEZAR && (
            <p className="text-xs text-slate-500 mt-0.5">
              <b className="text-rojo">{asistencia.length - sorpresas}</b> de {encuesta.length} han llegado
              {sorpresas > 0 && <> · <b className="text-rojo">{sorpresas}</b> sin avisar</>}
            </p>
          )}
        </div>

        {estado !== PASE.SIN_EMPEZAR && (
          <>
            {editable && (
              <BuscadorCostaleros
                censo={censo}
                yaApuntados={vinieron}
                onElegir={onSinAvisar}
                onNoExiste={onNoExiste}
                placeholder="¿Ha llegado alguien sin avisar?"
              />
            )}
            <div className="flex flex-wrap gap-1">
              {FILTROS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFiltro(f.id)}
                  aria-pressed={filtro === f.id}
                  className={`chip border transition-colors ${
                    filtro === f.id
                      ? 'bg-rojo text-white border-rojo'
                      : 'bg-white text-slate-600 border-slate-300 hover:border-rojo'
                  }`}
                >
                  {f.label} ({cuantos(f.id)})
                </button>
              ))}
            </div>
            {todos.length > 0 && controles}
          </>
        )}
      </div>

      {estado === PASE.SIN_EMPEZAR ? (
        <div className="flex-1 p-5 text-center space-y-4">
          <Icono i="tabler:clipboard-check" className="text-5xl text-rojo/40" />
          <p className="text-sm text-slate-500">
            El día del ensayo, pasa lista aquí según vaya llegando la gente. El turno
            no cambia hasta que cierres el pase.
          </p>
          {editable && (
            <button type="button" onClick={onEmpezar} className="btn bg-rojo text-white hover:bg-rojo-light w-full min-h-[48px]">
              <Icono i="tabler:player-play" /> Empezar a pasar lista
            </button>
          )}
        </div>
      ) : (
        <>
          <ul className="flex-1 min-h-0 overflow-y-auto p-2 space-y-1.5">
            {visibles.length === 0 ? (
              <li className="text-sm text-slate-400 text-center py-8">Nadie en este filtro.</li>
            ) : visibles.map((p) => (
              <FilaAsistencia
                key={p.costalero_id}
                persona={p}
                presente={vinieron.has(p.costalero_id)}
                sorpresa={!dijeron.has(p.costalero_id)}
                letras={estado === PASE.CERRADO ? turnos[p.costalero_id] : null}
                censoPorId={censoPorId}
                editable={editable}
                arrastrable={sePuedeColocar(p.costalero_id)}
                onMarcar={onMarcar}
              />
            ))}
          </ul>

          {editable && (
            <div className="p-3 border-t border-slate-200 space-y-2">
              {estado === PASE.EN_CURSO ? (
                <>
                  <p className="text-[11px] text-slate-500 leading-snug">
                    Al cerrar el pase te propondré cómo dejar el turno con los que han venido.
                  </p>
                  <button
                    type="button"
                    onClick={onCerrarPase}
                    className="btn bg-rojo text-white hover:bg-rojo-light w-full min-h-[48px]"
                  >
                    <Icono i="tabler:lock-check" /> Cerrar el pase de lista
                  </button>
                </>
              ) : (
                <>
                  <p className="text-[11px] text-slate-500 leading-snug">
                    Si alguien llega tarde o se va, márcalo aquí y te propondré cómo dejar el turno.
                  </p>
                  <button type="button" onClick={onReabrirPase} className="text-xs font-semibold text-rojo hover:underline">
                    <Icono i="tabler:lock-open" /> Volver a pasar lista
                  </button>
                </>
              )}
            </div>
          )}
        </>
      )}
    </ListaLateral>
  )
}

function FilaAsistencia({ persona: p, presente, sorpresa, letras, censoPorId, editable, arrastrable, onMarcar }) {
  const sigla = siglaHombro(preferencia(p, censoPorId))

  return (
    <li
      draggable={arrastrable}
      onDragStart={(e) => {
        e.dataTransfer.setData(TIPO_ARRASTRE, p.costalero_id)
        e.dataTransfer.effectAllowed = 'copy'
      }}
    >
      <button
        type="button"
        aria-pressed={presente}
        disabled={!editable}
        onClick={() => onMarcar(p, !presente)}
        className={`w-full min-h-[52px] flex items-center gap-2.5 px-3 py-1.5 rounded-xl border-2 text-left
                    transition-all duration-200 active:scale-[0.985] disabled:cursor-default
                    ${presente ? 'bg-rojo/5 border-rojo/60' : 'bg-white border-slate-200 hover:border-slate-300'}
                    ${arrastrable ? 'cursor-grab' : ''}`}
      >
        <span
          aria-hidden="true"
          className={`w-7 h-7 rounded-full border-2 flex items-center justify-center shrink-0 transition-all duration-200 ${
            presente ? 'bg-rojo border-rojo text-white scale-110' : 'border-slate-300 text-transparent'
          }`}
        >
          <Icono i="tabler:check" />
        </span>
        <span className="flex-1 min-w-0">
          <span className="flex items-center gap-1.5">
            <span className="flex-1 min-w-0 truncate text-sm font-medium text-slate-800">{p.nombre}</span>
            {sigla && <span className="text-[9px] font-bold text-sky-600">({sigla})</span>}
            <span className="text-[11px] text-slate-500 tabular-nums shrink-0">{p.altura} cm</span>
          </span>
          {(sorpresa || letras) && (
            <span className="flex items-center gap-1.5 text-[11px] mt-0.5">
              {sorpresa && <span className="chip bg-amber-100 text-amber-800">Sin avisar</span>}
              {presente && letras && <LineaTurnos letras={letras} />}
            </span>
          )}
        </span>
      </button>
    </li>
  )
}

// =============================================================
//  LISTA DE LA ENCUESTA (morado, a la izquierda)
//  Quien respondio que si vendria al ensayo.
// =============================================================

import ListaLateral from './ListaLateral'
import FilaPersona, { LineaTurnos, useFiltroLista } from './FilaPersona'
import BuscadorCostaleros from './BuscadorCostaleros'
import { idsDe } from '../../lib/ensayos'
import Icono from '../Icono'

export default function ListaEncuesta({
  ensayo, censo, censoPorId, turnos, paseEmpezado, sePuedeColocar,
  editable, abierto, onAlternar, onAnadir, onNoExiste, onQuitar,
}) {
  const encuesta = ensayo.encuesta || []
  const vinieron = idsDe(ensayo.asistencia)
  const { visibles, controles } = useFiltroLista(encuesta)

  const sinColocar = encuesta.filter((p) => !turnos[p.costalero_id]?.length).length
  const faltan = paseEmpezado ? encuesta.filter((p) => !vinieron.has(p.costalero_id)).length : 0

  return (
    <ListaLateral
      lado="izq"
      tema="morado"
      icono="tabler:checklist"
      titulo="Encuesta"
      contador={encuesta.length}
      abierto={abierto}
      onAlternar={onAlternar}
    >
      <div className="p-3 space-y-2.5 border-b border-slate-200">
        <div>
          <h2 className="font-serif text-base font-bold text-morado flex items-center gap-2">
            <Icono i="tabler:checklist" /> Encuesta
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            <b className="text-morado">{encuesta.length}</b> dijeron que sí
            {' · '}<b className={sinColocar ? 'text-amber-700' : 'text-emerald-700'}>{sinColocar}</b> sin colocar
            {paseEmpezado && <> · <b className="text-rojo">{faltan}</b> faltan</>}
          </p>
        </div>

        {editable && (
          <BuscadorCostaleros
            censo={censo}
            yaApuntados={idsDe(encuesta)}
            onElegir={onAnadir}
            onNoExiste={onNoExiste}
            placeholder="Añadir a quien dijo que sí…"
          />
        )}
        {encuesta.length > 0 && controles}
      </div>

      <ul className="flex-1 min-h-0 overflow-y-auto p-2 space-y-1">
        {encuesta.length === 0 ? (
          <li className="text-sm text-slate-500 text-center py-8 px-3">
            Apunta aquí a quienes respondieron que sí vendrían al ensayo.
          </li>
        ) : visibles.length === 0 ? (
          <li className="text-sm text-slate-500 text-center py-8">Nadie con ese nombre.</li>
        ) : visibles.map((p) => {
          const falta = paseEmpezado && !vinieron.has(p.costalero_id)
          return (
            <FilaPersona
              key={p.costalero_id}
              persona={p}
              censoPorId={censoPorId}
              arrastrable={sePuedeColocar(p.costalero_id)}
              estilo={falta ? 'border-rojo/20 bg-rojo/5' : 'border-morado/15 bg-white'}
              linea={(
                <>
                  <LineaTurnos letras={turnos[p.costalero_id]} />
                  {paseEmpezado && (falta
                    ? <span className="chip bg-rojo/10 text-rojo">Falta</span>
                    : <span className="chip bg-emerald-100 text-emerald-700">Ha venido</span>)}
                </>
              )}
            >
              {editable && (
                <button
                  type="button"
                  onClick={() => onQuitar(p)}
                  className="text-slate-500 hover:text-red-500 [@media(hover:hover)]:opacity-0 group-hover:opacity-100 focus:opacity-100 transition shrink-0"
                  title="Quitar de la encuesta"
                  aria-label={`Quitar a ${p.nombre} de la encuesta`}
                >
                  <Icono i="tabler:x" />
                </button>
              )}
            </FilaPersona>
          )
        })}
      </ul>
    </ListaLateral>
  )
}

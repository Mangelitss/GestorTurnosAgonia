// =============================================================
//  PROPUESTA DE CAMBIOS EN EL TURNO
//
//  Sale al cerrar el pase de lista, cuando alguien llega tarde o se
//  va, y al volver al turno de la encuesta. No aplica nada sola:
//  el cuadrillero elige la forma, marca o desmarca a cada persona
//  que entraria y puede ver como queda el turno antes de aceptar.
// =============================================================

import { useEffect, useMemo, useState } from 'react'
import { COMO_REPETIDOR, proponerCambios } from '../../lib/asistencia'
import Trono from '../Trono'
import { Alerta, Modal } from '../ui'
import Icono from '../Icono'

export default function ModalPropuesta({
  datos,          // { titulo, intro, base, presentes } o null
  config, algoritmo, censoPorId,
  onCerrar, onAplicar,   // onAplicar(cuadrante, opcion)
}) {
  const [excluidos, setExcluidos] = useState(() => new Set())
  const [elegida, setElegida] = useState('minimo')
  const [verTurno, setVerTurno] = useState(false)
  const [repetidoresVistos, setRepetidoresVistos] = useState(() => new Map())

  useEffect(() => {
    if (!datos) return
    setExcluidos(new Set())
    setElegida('minimo')
    setVerTurno(false)
    setRepetidoresVistos(new Map())
  }, [datos])

  const propuesta = useMemo(() => {
    if (!datos?.base) return null
    return proponerCambios(datos.base, datos.presentes, { config, algoritmo, censoPorId, excluidos })
  }, [datos, config, algoritmo, censoPorId, excluidos])

  // Los repetidores que se han propuesto alguna vez siguen en la lista
  // aunque se desmarquen, para poder volver a marcarlos
  const minimo = propuesta?.opciones.find((o) => o.id === 'minimo')
  useEffect(() => {
    if (!minimo) return
    setRepetidoresVistos((m) => {
      const n = new Map(m)
      minimo.repiten.forEach((r) => n.set(r.persona.costalero_id, r.persona))
      return n.size === m.size ? m : n
    })
  }, [minimo])

  if (!datos || !propuesta) return null

  const opcion = propuesta.opciones.find((o) => o.id === elegida) || propuesta.opciones[0]
  const esMinimo = opcion.id === 'minimo'

  const alternar = (clave) => setExcluidos((s) => {
    const n = new Set(s)
    if (n.has(clave)) n.delete(clave)
    else n.add(clave)
    return n
  })

  const puestoEn = (id) => {
    const fila = [...opcion.entran, ...opcion.cambian, ...opcion.repiten]
      .find((x) => x.persona.costalero_id === id)
    return fila?.a?.join(' · ') || null
  }

  const salenBloqueados = opcion.salen.filter((s) => s.bloqueado)

  return (
    <Modal abierto={!!datos} onCerrar={onCerrar} titulo={datos.titulo} ancho="max-w-4xl">
      <div className="space-y-5">
        {datos.intro && <p className="text-sm text-slate-600">{datos.intro}</p>}

        {/* ---- Forma de dejar el turno ---- */}
        <div className={`grid gap-3 ${propuesta.opciones.length === 3 ? 'md:grid-cols-3' : 'md:grid-cols-2'}`}>
          {propuesta.opciones.map((o) => (
            <button
              key={o.id}
              type="button"
              onClick={() => setElegida(o.id)}
              aria-pressed={elegida === o.id}
              className={`text-left p-4 rounded-xl border-2 transition ${
                elegida === o.id ? 'border-oro bg-oro/5' : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <p className="font-semibold text-sm text-slate-800 flex items-center gap-2">
                <Icono i={elegida === o.id ? 'tabler:circle-check-filled' : 'tabler:circle'} className="text-oro-texto" />
                {o.titulo}
              </p>
              <p className="text-xs text-slate-500 mt-1">{o.texto}</p>
              <p className="text-xs mt-2 flex flex-wrap gap-1.5">
                <span className="chip bg-slate-100 text-slate-700">{o.total} cambio{o.total === 1 ? '' : 's'}</span>
                {o.huecos > 0 && <span className="chip bg-amber-100 text-amber-800">{o.huecos} hueco{o.huecos === 1 ? '' : 's'}</span>}
              </p>
            </button>
          ))}
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          {/* ---- Salen ---- */}
          <Bloque icono="tabler:user-minus" titulo="Salen del turno" color="text-rojo" vacio="No sale nadie.">
            {opcion.salen.map((s) => (
              <li key={s.persona.costalero_id} className="px-3 py-2 text-sm">
                <p className="font-medium text-slate-800 flex items-center gap-1.5">
                  {s.persona.nombre}
                  {s.bloqueado && <span className="chip bg-morado/10 text-morado"><Icono i="tabler:lock" /> Estaba bloqueado</span>}
                </p>
                <p className="text-xs text-slate-500">{s.de.join(' · ')}</p>
              </li>
            ))}
          </Bloque>

          {/* ---- Entran ---- */}
          <Bloque
            icono="tabler:user-plus"
            titulo="Entran (sin puesto hasta ahora)"
            color="text-emerald-700"
            vacio="No hay nadie sin puesto."
          >
            {propuesta.candidatos.map(({ persona, incluido }) => {
              const puesto = puestoEn(persona.costalero_id)
              return (
                <li key={persona.costalero_id} className="px-3 py-2 text-sm">
                  <label className="flex items-start gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      className="w-4 h-4 mt-0.5 accent-morado"
                      checked={incluido}
                      disabled={!esMinimo}
                      onChange={() => alternar(persona.costalero_id)}
                    />
                    <span className="min-w-0">
                      <span className="font-medium text-slate-800">{persona.nombre}</span>
                      <span className="text-xs text-slate-500"> · {persona.altura} cm</span>
                      <span className={`block text-xs ${puesto ? 'text-slate-500' : 'text-amber-700'}`}>
                        {puesto || (incluido ? 'No cabe sin romper alturas u hombros' : 'Se queda sin colocar')}
                      </span>
                    </span>
                  </label>
                </li>
              )
            })}
          </Bloque>
        </div>

        {/* ---- Repetidores (solo en "tocar lo minimo") ---- */}
        {esMinimo && repetidoresVistos.size > 0 && (
          <Bloque icono="tabler:repeat" titulo="Repiten turno para cubrir huecos" color="text-amber-700">
            {[...repetidoresVistos.values()].map((persona) => {
              const clave = COMO_REPETIDOR + persona.costalero_id
              const fila = opcion.repiten.find((r) => r.persona.costalero_id === persona.costalero_id)
              return (
                <li key={clave} className="px-3 py-2 text-sm">
                  <label className="flex items-start gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      className="w-4 h-4 mt-0.5 accent-morado"
                      checked={!excluidos.has(clave)}
                      onChange={() => alternar(clave)}
                    />
                    <span className="min-w-0">
                      <span className="font-medium text-slate-800">{persona.nombre}</span>
                      <span className="block text-xs text-slate-500">
                        {fila ? `Además en ${fila.a.filter((x) => !fila.de.includes(x)).join(' · ')}` : 'No repite'}
                      </span>
                    </span>
                  </label>
                </li>
              )
            })}
          </Bloque>
        )}

        {!esMinimo && (
          <p className="text-xs text-slate-500">
            Marcar o desmarcar personas solo funciona en «Tocar lo mínimo». Esta forma reparte a todos los presentes.
          </p>
        )}

        {opcion.dejanDeRepetir.length > 0 && (
          <p className="text-sm text-slate-600 flex items-start gap-2">
            <Icono i="tabler:repeat-off" className="text-amber-700 mt-0.5" />
            <span>
              Dejan de repetir para hacer sitio:{' '}
              {opcion.dejanDeRepetir.map((d) => (
                <b key={d.persona.costalero_id} className="text-slate-700">
                  {d.persona.nombre} ({d.de.filter((x) => !d.a.includes(x)).join(' · ')})
                </b>
              )).reduce((acc, el, i) => (i ? [...acc, ', ', el] : [el]), [])}
            </span>
          </p>
        )}

        {opcion.cambian.length > 0 && (
          <details className="text-sm">
            <summary className="cursor-pointer text-slate-600">
              <b>{opcion.cambian.length}</b> se corren de sitio para mantener el orden de alturas. Pulsa para ver quién.
            </summary>
            <ul className="mt-2 max-h-48 overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-xl">
              {opcion.cambian.map((c) => (
                <li key={c.persona.costalero_id} className="px-3 py-1.5 text-xs">
                  <b className="text-slate-700">{c.persona.nombre}</b>:{' '}
                  <span className="text-slate-500">{c.de.join(' · ')}</span>{' '}
                  <Icono i="tabler:arrow-right" className="text-slate-500" />{' '}
                  <span className="text-slate-700">{c.a.join(' · ')}</span>
                </li>
              ))}
            </ul>
          </details>
        )}

        {salenBloqueados.length > 0 && (
          <Alerta tipo="aviso">
            {salenBloqueados.map((s) => s.persona.nombre).join(', ')}{' '}
            {salenBloqueados.length === 1 ? 'estaba bloqueado, pero sale' : 'estaban bloqueados, pero salen'} porque no {salenBloqueados.length === 1 ? 'está' : 'están'}.
          </Alerta>
        )}
        {opcion.huecos > 0 && (
          <Alerta tipo="aviso">
            Quedarían <b>{opcion.huecos}</b> hueco{opcion.huecos === 1 ? '' : 's'} sin cubrir. Podrás rellenarlos a mano.
          </Alerta>
        )}

        {/* ---- Vista del turno ---- */}
        <div>
          <button type="button" onClick={() => setVerTurno((v) => !v)} className="btn-ghost text-xs">
            <Icono i={verTurno ? 'tabler:eye-off' : 'tabler:eye'} />
            {verTurno ? 'Ocultar el turno' : 'Ver cómo queda el turno'}
          </button>
          {verTurno && (
            <div className="mt-3">
              <p className="text-xs text-slate-500 mb-2 flex flex-wrap gap-3">
                <span className="flex items-center gap-1.5"><i className="w-3 h-3 rounded ring-2 ring-emerald-500" /> Entra</span>
                <span className="flex items-center gap-1.5"><i className="w-3 h-3 rounded ring-2 ring-sky-500" /> Cambia de sitio</span>
              </p>
              <Trono
                cuadrante={opcion.cuadrante}
                censoPorId={censoPorId}
                soloLectura
                resaltadas={opcion.resaltadas}
              />
            </div>
          )}
        </div>

        <div className="flex gap-2 justify-end flex-wrap pt-1">
          <button type="button" onClick={onCerrar} className="btn-ghost">
            {datos.textoCancelar || 'Ahora no, dejarlo como está'}
          </button>
          <button type="button" onClick={() => onAplicar(opcion.cuadrante, opcion)} className="btn-morado">
            <Icono i="tabler:check" /> Aplicar
          </button>
        </div>
      </div>
    </Modal>
  )
}

function Bloque({ icono, titulo, color, vacio, children }) {
  const hay = Array.isArray(children) ? children.length > 0 : !!children
  return (
    <div>
      <h3 className={`text-xs font-bold uppercase tracking-wide mb-2 flex items-center gap-1.5 ${color}`}>
        <Icono i={icono} className="text-base" /> {titulo}
      </h3>
      {hay ? (
        <ul className="max-h-56 overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-xl">
          {children}
        </ul>
      ) : (
        <p className="text-sm text-slate-500 border border-dashed border-slate-200 rounded-xl px-3 py-4 text-center">{vacio}</p>
      )}
    </div>
  )
}

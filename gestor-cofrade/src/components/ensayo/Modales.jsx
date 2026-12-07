// =============================================================
//  MODALES DEL ENSAYO
// =============================================================

import { useEffect, useState } from 'react'
import {
  turnosRecomendados, plazasTotales, configPorDefecto,
} from '../../lib/cuadrante'
import { costaleroVacio, normalizar } from '../../lib/censo'
import {
  VARAS, SECCIONES, OPCIONES_HOMBRO, ALGORITMO_POR_DEFECTO, letraTurno,
} from '../../lib/constantes'
import SelectorAlgoritmo from '../SelectorAlgoritmo'
import { Modal, Alerta } from '../ui'
import Icono from '../Icono'
import { plural } from '../../lib/plural'

// =============================================================
//  MODAL: GENERAR TURNOS
// =============================================================

export function ModalGenerar({
  abierto, numAsistentes, configActual, turnosActuales, algoritmoActual,
  hayBloqueos, origen, onCerrar, onGenerar,
}) {
  const [numTurnos, setNumTurnos] = useState(1)
  const [config, setConfig] = useState(configPorDefecto())
  const [algoritmo, setAlgoritmo] = useState(ALGORITMO_POR_DEFECTO)

  useEffect(() => {
    if (!abierto) return
    const cfg = configActual || configPorDefecto()
    setConfig(JSON.parse(JSON.stringify(cfg)))
    setNumTurnos(turnosActuales || turnosRecomendados(numAsistentes, cfg))
    setAlgoritmo(algoritmoActual || ALGORITMO_POR_DEFECTO)
  }, [abierto, configActual, turnosActuales, numAsistentes, algoritmoActual])

  const plazas = plazasTotales(config)
  const capacidad = plazas * numTurnos
  const recomendado = turnosRecomendados(numAsistentes, config)

  const setVara = (vara, seccion, valor) => {
    const n = Math.max(0, Math.min(20, Number(valor) || 0))
    setConfig((c) => ({ ...c, [vara]: { ...c[vara], [seccion]: n } }))
  }

  return (
    <Modal abierto={abierto} onCerrar={onCerrar} titulo="Generar turnos" ancho="max-w-2xl">
      <div className="space-y-5">
        <Alerta tipo="info">
          Se repartirá a {origen} <b>por altura de hombro</b>, de mayor a menor.
          El Turno A se lleva a los más altos, y dentro de cada turno los más altos van delante.
        </Alerta>

        {hayBloqueos && (
          <Alerta tipo="aviso">
            Hay posiciones <b>bloqueadas</b>. Se mantendrán tal cual están al regenerar.
          </Alerta>
        )}

        <SelectorAlgoritmo valor={algoritmo} onCambiar={setAlgoritmo} />

        {/* Turnos */}
        <div>
          <label className="label">Número de turnos</label>
          <div className="flex items-center gap-3">
            <input
              type="number" min={1} max={12} className="input w-24"
              value={numTurnos}
              onChange={(e) => setNumTurnos(Math.max(1, Number(e.target.value) || 1))}
            />
            {numTurnos !== recomendado && (
              <button
                onClick={() => setNumTurnos(recomendado)}
                className="btn-ghost text-xs"
              >
                Usar recomendado ({recomendado})
              </button>
            )}
          </div>
        </div>

        {/* Estructura */}
        <div>
          <label className="label">Costaleros por vara</label>
          <div className="grid grid-cols-3 gap-3">
            {VARAS.map((v) => (
              <div key={v} className="border border-slate-200 rounded-lg p-3">
                <p className="text-xs font-bold text-morado text-center mb-2.5 uppercase tracking-wide">
                  {v}
                </p>
                {SECCIONES.map((s) => (
                  <div key={s} className="flex items-center justify-between gap-2 mb-2 last:mb-0">
                    <span className="text-xs text-slate-500">
                      {s === 'Detras' ? 'Detrás' : s}
                    </span>
                    <input
                      type="number" min={0} max={20}
                      className="input w-16 text-center py-1"
                      value={config[v]?.[s] ?? 0}
                      onChange={(e) => setVara(v, s, e.target.value)}
                    />
                  </div>
                ))}
              </div>
            ))}
          </div>
          <button
            onClick={() => setConfig(configPorDefecto())}
            className="btn-ghost text-xs mt-2"
          >
            Restaurar 6 + 6 estándar
          </button>
        </div>

        {/* Resumen */}
        <div className="bg-slate-50 rounded-lg p-4 grid grid-cols-3 gap-4 text-center">
          <div>
            <p className="text-2xl font-bold text-morado">{numAsistentes}</p>
            <p className="text-xs text-slate-500 mt-0.5">Personas</p>
          </div>
          <div>
            <p className="text-2xl font-bold text-morado">{plazas}</p>
            <p className="text-xs text-slate-500 mt-0.5">Plazas por turno</p>
          </div>
          <div>
            <p className={`text-2xl font-bold ${capacidad < numAsistentes ? 'text-red-600' : 'text-emerald-600'}`}>
              {capacidad}
            </p>
            <p className="text-xs text-slate-500 mt-0.5">Capacidad total</p>
          </div>
        </div>

        {capacidad < numAsistentes && (
          <Alerta tipo="aviso">
            La capacidad ({capacidad}) es menor que las personas ({numAsistentes}).
            Quedarán <b>{numAsistentes - capacidad}</b> sin colocar.
          </Alerta>
        )}
        {capacidad > numAsistentes && (
          <Alerta tipo="aviso">
            Faltan <b>{capacidad - numAsistentes}</b> {plural(capacidad - numAsistentes, 'persona', 'personas')} para llenar todos los turnos.
            Se completarán con los <b>más bajos del turno anterior</b>, marcados con <b>(R)</b>.
          </Alerta>
        )}

        <div className="flex gap-2 justify-end pt-1">
          <button onClick={onCerrar} className="btn-ghost">Cancelar</button>
          <button
            onClick={() => onGenerar({ numTurnos, config, algoritmo })}
            className="btn-morado"
          >
            Generar cuadrante
          </button>
        </div>
      </div>
    </Modal>
  )
}

// =============================================================
//  MODAL: RELLENAR UN HUECO
// =============================================================

export function ModalRellenarHueco({ hueco, candidatos, censo, onCerrar, onElegir }) {
  const [texto, setTexto] = useState('')

  useEffect(() => { if (hueco) setTexto('') }, [hueco])

  if (!hueco) return null

  const q = normalizar(texto)

  // Primero los asistentes sin colocar, luego el resto del censo
  const lista = q.length >= 2
    ? censo
        .filter((c) => !c.baja && normalizar(c.nombre).includes(q))
        .slice(0, 10)
        .map((c) => ({ costalero_id: c.id, nombre: c.nombre, altura: c.altura }))
    : candidatos

  return (
    <Modal
      abierto={!!hueco}
      onCerrar={onCerrar}
      titulo={`Turno ${letraTurno(hueco.t)} · ${hueco.vara} · ${hueco.seccion === 'Detras' ? 'Detrás' : hueco.seccion} #${hueco.i + 1}`}
    >
      <input
        className="input mb-4"
        autoFocus
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        placeholder="Buscar en todo el censo…"
      />

      {q.length < 2 && (
        <p className="text-xs text-slate-500 mb-3">
          Disponibles que todavía no están colocados:
        </p>
      )}

      <div className="space-y-1 max-h-80 overflow-y-auto">
        {lista.length === 0 ? (
          <p className="text-sm text-slate-500 text-center py-8">
            {q.length >= 2 ? 'Sin resultados.' : 'Todos los disponibles están colocados.'}
          </p>
        ) : (
          lista.map((p) => (
            <button
              key={p.costalero_id}
              onClick={() => onElegir(p)}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg border border-slate-200
                         hover:border-oro hover:bg-oro/5 transition text-left"
            >
              <span className="flex-1 min-w-0 truncate font-medium text-sm">{p.nombre}</span>
              <span className="text-xs text-slate-500 shrink-0">{p.altura} cm</span>
            </button>
          ))
        )}
      </div>
    </Modal>
  )
}

// =============================================================
//  MODAL: ALTA RAPIDA EN EL CENSO
// =============================================================

export function ModalAltaRapida({ nombre, onCerrar, onCrear }) {
  const [f, setF] = useState(costaleroVacio())
  const [error, setError] = useState('')

  useEffect(() => {
    if (nombre) { setF({ ...costaleroVacio(), nombre }); setError('') }
  }, [nombre])

  if (!nombre) return null

  const set = (k, v) => setF((x) => ({ ...x, [k]: v }))

  const enviar = (e) => {
    e.preventDefault()
    if (!f.nombre.trim()) return setError('El nombre es obligatorio.')
    const altura = Number(f.altura)
    if (!altura || altura < 80 || altura > 220) {
      return setError('La altura de hombro es obligatoria y debe estar entre 80 y 220 cm.')
    }
    onCrear({ ...f, nombre: f.nombre.trim(), altura })
  }

  return (
    <Modal abierto={!!nombre} onCerrar={onCerrar} titulo="Añadir al censo">
      <p className="text-sm text-slate-500 mb-5">
        Esta persona no está en el censo. Rellena sus datos para darla de alta
        y apuntarla a la lista. Los campos con * son obligatorios.
      </p>

      <form onSubmit={enviar} className="space-y-4">
        <div>
          <label className="label">Nombre y apellidos *</label>
          <input
            className="input" autoFocus value={f.nombre}
            onChange={(e) => set('nombre', e.target.value)}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">Altura de hombro (cm) *</label>
            <input
              type="number" className="input" value={f.altura || ''}
              onChange={(e) => set('altura', e.target.value)}
              placeholder="145" min={80} max={220}
            />
          </div>
          <div>
            <label className="label">Hombro preferido</label>
            <select
              className="input" value={f.pref_hombro}
              onChange={(e) => set('pref_hombro', e.target.value)}
            >
              {OPCIONES_HOMBRO.map((o) => (
                <option key={o} value={o}>{o || 'Indiferente'}</option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="label">Teléfono</label>
          <input
            className="input" value={f.telefono}
            onChange={(e) => set('telefono', e.target.value)}
            placeholder="600 000 000"
          />
        </div>

        <div className="bg-slate-50 rounded-lg p-4 space-y-2.5">
          <p className="label mb-1">Participación</p>
          {[
            ['miercoles_santo', <><Icono i="tabler:candle" /> Sale en Miércoles Santo</>],
            ['viernes_santo', <><Icono i="tabler:cross" /> Sale en Viernes Santo</>],
            ['puede_repetir', <><Icono i="tabler:repeat" /> Puede repetir turno</>],
          ].map(([k, label]) => (
            <label key={k} className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox" checked={!!f[k]}
                onChange={(e) => set(k, e.target.checked)}
                className="w-4 h-4 accent-morado cursor-pointer"
              />
              <span className="text-sm text-slate-700">{label}</span>
            </label>
          ))}
        </div>

        {error && <Alerta tipo="error">{error}</Alerta>}

        <div className="flex gap-2 justify-end pt-2">
          <button type="button" onClick={onCerrar} className="btn-ghost">Cancelar</button>
          <button type="submit" className="btn-oro">Crear y apuntar</button>
        </div>
      </form>
    </Modal>
  )
}

// =============================================================
//  MODAL: DATOS DEL ENSAYO
// =============================================================

export function ModalDatos({ abierto, ensayo, lugares, onCerrar, onGuardar }) {
  const [f, setF] = useState({})
  const vinculado = !!ensayo?.evento_id

  useEffect(() => {
    if (abierto && ensayo) {
      setF({
        fecha_iso: ensayo.fecha_iso,
        hora: ensayo.hora,
        lugar: ensayo.lugar,
        notas: ensayo.notas || '',
      })
    }
  }, [abierto, ensayo])

  const set = (k, v) => setF((x) => ({ ...x, [k]: v }))

  return (
    <Modal abierto={abierto} onCerrar={onCerrar} titulo="Datos del ensayo">
      <form
        onSubmit={(e) => { e.preventDefault(); onGuardar(f) }}
        className="space-y-4"
      >
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">Día</label>
            <input
              type="date" className="input"
              value={f.fecha_iso || ''} onChange={(e) => set('fecha_iso', e.target.value)}
            />
          </div>
          <div>
            <label className="label">Hora</label>
            <input
              type="time" className="input"
              value={f.hora || ''} onChange={(e) => set('hora', e.target.value)}
            />
          </div>
        </div>

        <div>
          <label className="label">Lugar</label>
          <select className="input" value={f.lugar || ''} onChange={(e) => set('lugar', e.target.value)}>
            {lugares.map((l) => <option key={l} value={l}>{l}</option>)}
          </select>
        </div>

        <div>
          <label className="label">Notas</label>
          <textarea
            className="input min-h-[90px] resize-y"
            value={f.notas || ''} onChange={(e) => set('notas', e.target.value)}
          />
        </div>

        {vinculado && (
          <Alerta tipo="info">
            Este ensayo está unido a una convocatoria del calendario.
            Los cambios se aplicarán también allí.
          </Alerta>
        )}

        <div className="flex gap-2 justify-end pt-2">
          <button type="button" onClick={onCerrar} className="btn-ghost">Cancelar</button>
          <button type="submit" className="btn-morado">Guardar</button>
        </div>
      </form>
    </Modal>
  )
}

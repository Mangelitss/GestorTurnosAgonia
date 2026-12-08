// =============================================================
//  DETALLE DE UNA PROCESION
//  Pestañas:  Tramos · Turnos · Revisión
//  El PDF y la publicación están en el módulo Publicación.
// =============================================================

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  leerProcesion, leerProcesiones, guardarProcesion, indexarCenso, esArchivada,
  validarNombreEditado, archivarProcesion, reabrirProcesion,
} from '../lib/procesiones'
import { regenerarPortal } from '../lib/publicacion'
import { leerCenso } from '../lib/censo'
import { procesionAlDia } from '../lib/alDia'
import AvisoCambiosCenso from '../components/AvisoCambiosCenso'
import { detectarConflictos } from '../lib/conflictos'
import { TIPOS_PROCESION, estadoPublicacion } from '../lib/constantes'
import { COL } from '../lib/firebase'
import { useEdicionProtegida } from '../lib/useEdicionProtegida'
import { P } from '../lib/roles'
import { useAuth, nombreConComa } from '../context/AuthContext'
import PestanaTramos from '../components/PestanaTramos'
import PestanaTurnos from '../components/PestanaTurnos'
import PestanaPublicar from '../components/PestanaPublicar'
import { LeyendaConflictos } from '../components/PanelConflictos'
import { AvisoBloqueo, EstadoGuardado } from '../components/AvisoBloqueo'
import { Page, Cargando, Modal, Alerta, Toast, Segmentado } from '../components/ui'
import Icono from '../components/Icono'
import { cuenta } from '../lib/plural'

const PESTANAS = [
  { id: 'tramos', label: 'Tramos', icono: 'tabler:map' },
  { id: 'turnos', label: 'Turnos', icono: 'tabler:users' },
  { id: 'revision', label: 'Revisión', icono: 'tabler:search' },
]

export default function ProcesionDetalle() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { puede, perfil } = useAuth()

  const [procesion, setProcesion] = useState(null)
  const [censo, setCenso] = useState([])
  const [cambiosCenso, setCambiosCenso] = useState([])
  const [cargando, setCargando] = useState(true)
  const [pestana, setPestana] = useState('tramos')
  const [modalDatos, setModalDatos] = useState(false)
  const [toast, setToast] = useState(null)

  const avisar = (mensaje, tipo = 'exito') => setToast({ mensaje, tipo })

  // --- Carga ---
  useEffect(() => {
    let vivo = true
    async function cargar() {
      setCargando(true)
      try {
        const [p, c] = await Promise.all([leerProcesion(id), leerCenso()])
        if (!vivo) return
        if (!p) { avisar('Esa procesión no existe.', 'error'); navigate('/procesiones'); return }
        // Cada persona toma del censo, por su ID, sus datos de ahora.
        // Lo archivado se queda como estaba: es el registro de lo que pasó.
        if (esArchivada(p)) {
          setProcesion(p)
          setCambiosCenso([])
        } else {
          const { datos, cambios } = procesionAlDia(p, indexarCenso(c))
          setProcesion(datos)
          setCambiosCenso(cambios)
        }
        setCenso(c)
      } catch (e) {
        console.error(e)
        avisar('No se ha podido cargar la procesión.', 'error')
      } finally {
        if (vivo) setCargando(false)
      }
    }
    cargar()
    return () => { vivo = false }
  }, [id, navigate])

  const censoPorId = useMemo(() => indexarCenso(censo), [censo])

  // Si algo llegó en vivo antes que el censo, se pone al día al tenerlo
  useEffect(() => {
    if (!censo.length) return
    setProcesion((p) => (p && !esArchivada(p) ? procesionAlDia(p, censoPorId).datos : p))
  }, [censo, censoPorId])

  // --- Edición protegida: bloqueo, guardado automático y aviso al salir ---
  const guardarEnServidor = useCallback(
    (cambios) => guardarProcesion(id, cambios),
    [id]
  )

  const {
    soloLectura, bloqueo, comprobando,
    sinGuardar, guardando, ultimoGuardado,
    cambiar, guardarAhora, forzarEntrada, reintentar,
  } = useEdicionProtegida({
    tipo: 'procesion',
    id,
    coleccion: COL.PROCESIONES,
    usuario: { uid: perfil?.id, nombre: nombreConComa(perfil) },
    // Archivada = solo lectura, como los ensayos
    puedeEditar: puede(P.PROC_EDITAR) && !!procesion && !esArchivada(procesion),
    datos: procesion,
    setDatos: setProcesion,
    guardarEnServidor,
    activo: !!procesion,
    // Lo que llega en vivo tambien se pone al día con el censo
    preparar: (d) => (esArchivada(d) ? d : procesionAlDia(d, censoPorId).datos),
  })

  const guardar = useCallback(async (extra = null, mensaje = 'Cambios guardados.') => {
    if (extra) cambiar(extra)
    const r = await guardarAhora()
    if (r?.ok) avisar(mensaje)
    else if (r && !r.ok) avisar('No se ha podido guardar.', 'error')
  }, [cambiar, guardarAhora])

  // --- Datos derivados ---

  const conflictos = useMemo(
    () => (procesion ? detectarConflictos(procesion, censoPorId) : null),
    [procesion, censoPorId]
  )

  // --- Archivar / reabrir ---
  const cambiarArchivo = async () => {
    const usuario = nombreConComa(perfil) || null
    try {
      if (esArchivada(procesion)) {
        if (!confirm('¿Reabrir esta procesión para seguir editándola?')) return
        await reabrirProcesion(id)
        // Vuelve al trabajo: se pone al día con el censo de ahora
        const { datos, cambios } = procesionAlDia({ ...procesion, archivada: false }, censoPorId)
        setProcesion(datos)
        setCambiosCenso(cambios)
        avisar('Procesión reabierta.')
      } else {
        if (sinGuardar) await guardarAhora()
        const aviso = procesion.publicado
          ? '¿Archivar esta procesión?\n\nSe retirará de la web de costaleros y no se podrá editar. Podrás reabrirla cuando quieras.'
          : '¿Archivar esta procesión?\n\nNo se podrá editar ni publicar. Podrás reabrirla cuando quieras.'
        if (!confirm(aviso)) return
        await archivarProcesion(id)
        if (procesion.publicado) await regenerarPortal(usuario)
        setProcesion((p) => ({ ...p, archivada: true, publicado: false, estado: 'borrador' }))
        avisar(procesion.publicado ? 'Procesión archivada y retirada de la web.' : 'Procesión archivada.')
      }
    } catch (e) {
      console.error(e)
      avisar('No se ha podido completar.', 'error')
    }
  }

  if (cargando) return <Page><Cargando texto="Cargando procesión…" /></Page>
  if (!procesion) return null
  const archivada = esArchivada(procesion)

  const tipo = TIPOS_PROCESION[procesion.tipo] || TIPOS_PROCESION.extraordinaria
  const estado = estadoPublicacion(procesion)
  const esLetra = tipo.icono.length === 1 && /[A-Z]/.test(tipo.icono)

  return (
    <Page>
      {/* ---------- CABECERA ---------- */}
      <div className="flex items-start justify-between gap-4 mb-5 flex-wrap">
        <div className="min-w-0">
          <Link to="/procesiones" className="text-sm text-slate-500 hover:text-morado mb-1 inline-block">
            <Icono i="tabler:arrow-left" /> Volver a procesiones
          </Link>
          <h1 className="font-serif text-2xl font-bold text-morado flex items-center gap-3 flex-wrap">
            <Icono i={tipo.icono} className={esLetra ? 'font-serif' : ''} />
            {procesion.nombre}
            {archivada
              ? <span className="chip bg-slate-100 text-slate-600 border border-slate-300">Archivada</span>
              : <span className={`chip ${estado.chip}`}>{estado.nombre}</span>}
          </h1>
          <p className="text-slate-500 text-sm mt-1 flex items-center gap-3 flex-wrap">
            {tipo.nombre} · {procesion.anio}
            {!soloLectura && (
              <button
                onClick={() => setModalDatos(true)}
                className="inline-flex items-center gap-1.5 rounded-full border border-oro
                           bg-oro/15 px-3 py-1 text-xs font-semibold text-oro-texto shadow-sm
                           transition hover:bg-oro hover:text-morado-dark"
              >
                <Icono i="tabler:pencil" /> Editar datos
              </button>
            )}
          </p>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <EstadoGuardado
            sinGuardar={sinGuardar}
            guardando={guardando}
            ultimoGuardado={ultimoGuardado}
            onGuardar={() => guardar()}
          />
          {conflictos && conflictos.total > 0 && (
            <button
              onClick={() => setPestana('revision')}
              className={`chip cursor-pointer ${
                conflictos.puedePublicar
                  ? 'bg-amber-100 text-amber-800 border border-amber-300'
                  : 'bg-red-100 text-red-800 border border-red-300 animate-pulse-fast'
              }`}
            >
              {conflictos.puedePublicar
                ? cuenta(conflictos.total, 'aviso', 'avisos')
                : cuenta(conflictos.bloqueantes, 'conflicto', 'conflictos')}
            </button>
          )}
          {puede(P.PROC_EDITAR) && (
            <button onClick={cambiarArchivo} className="btn-ghost text-xs">
              {archivada
                ? <><Icono i="tabler:lock-open" /> Reabrir</>
                : <><Icono i="tabler:archive" /> Archivar</>}
            </button>
          )}
        </div>
      </div>

      {/* ---------- AVISO DE BLOQUEO ---------- */}
      <AvisoBloqueo
        bloqueo={bloqueo}
        onForzar={async () => {
          const r = await forzarEntrada()
          avisar(r.ok ? 'Has tomado el control de la edición.' : 'No se ha podido.', r.ok ? 'exito' : 'error')
        }}
        onReintentar={async () => {
          const r = await reintentar()
          if (r.ok) avisar('Ya puedes editarla.')
        }}
      />

      {/* ---------- AVISO DE ARCHIVADA ---------- */}
      {archivada && (
        <div className="mb-5">
          <Alerta tipo="aviso">
            Esta procesión está <b>archivada</b>: no se puede editar ni publicar.
            Pulsa «Reabrir» si necesitas seguir trabajando en ella.
          </Alerta>
        </div>
      )}

      {/* ---------- AVISO: EL CENSO HA CAMBIADO ---------- */}
      {!archivada && (
        <AvisoCambiosCenso
          cambios={cambiosCenso}
          soloLectura={soloLectura}
          // Guarda la copia ya al día para no volver a avisar de lo mismo
          onEntendido={() => cambiar({
            cuadrante_trono: procesion.cuadrante_trono,
            cuadrante_cruz: procesion.cuadrante_cruz,
          })}
        />
      )}

      {/* ---------- PESTAÑAS ---------- */}
      <Segmentado
        className="mb-5"
        valor={pestana}
        onCambiar={setPestana}
        opciones={PESTANAS.map((p) => ({ id: p.id, label: <><Icono i={p.icono} /> {p.label}</> }))}
      />

      <div key={pestana} className="animate-subir">
      {/* Leyenda visible en la pestaña de turnos */}
      {pestana === 'turnos' && (
        <div className="card p-3 mb-4">
          <LeyendaConflictos compacta />
        </div>
      )}

      {/* ---------- CONTENIDO ---------- */}
      {pestana === 'tramos' && (
        <PestanaTramos
          procesion={procesion}
          soloLectura={soloLectura}
          onCambiar={cambiar}
          avisar={avisar}
        />
      )}

      {pestana === 'turnos' && (
        <PestanaTurnos
          procesion={procesion}
          censo={censo}
          censoPorId={censoPorId}
          conflictos={conflictos}
          soloLectura={soloLectura}
          onCambiar={cambiar}
          avisar={avisar}
        />
      )}

      {pestana === 'revision' && (
        <PestanaPublicar
          procesion={procesion}
          conflictos={conflictos}
          soloLectura={soloLectura}
          onCambiar={cambiar}
          avisar={avisar}
        />
      )}

      </div>

      <ModalDatos
        abierto={modalDatos}
        procesion={procesion}
        onCerrar={() => setModalDatos(false)}
        onGuardar={(d) => { cambiar(d); setModalDatos(false) }}
      />

      <Toast mensaje={toast?.mensaje} tipo={toast?.tipo} onCerrar={() => setToast(null)} />
    </Page>
  )
}

// =============================================================
//  MODAL: DATOS GENERALES
// =============================================================

function ModalDatos({ abierto, procesion, onCerrar, onGuardar }) {
  const [f, setF] = useState({})
  const [otras, setOtras] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (abierto && procesion) {
      setF({
        nombre: procesion.nombre || '',
        anio: procesion.anio || new Date().getFullYear(),
        fecha_iso: procesion.fecha_iso || '',
        lleva_cruz: procesion.lleva_cruz !== false,
      })
      setError('')
    }
  }, [abierto, procesion])

  // Las demás procesiones, para no repetir nombre
  useEffect(() => {
    if (!abierto) return
    let vivo = true
    setOtras(null)
    leerProcesiones()
      .then((lista) => { if (vivo) setOtras(lista) })
      .catch(() => { if (vivo) setOtras([]) })
    return () => { vivo = false }
  }, [abierto])

  const set = (k, v) => { setF((x) => ({ ...x, [k]: v })); setError('') }

  const guardar = (e) => {
    e.preventDefault()
    const fallo = validarNombreEditado(f.nombre, procesion.id, otras || [])
    if (fallo) return setError(fallo)
    onGuardar({ ...f, nombre: f.nombre.trim() })
  }

  return (
    <Modal abierto={abierto} onCerrar={onCerrar} titulo="Datos de la procesión">
      <form onSubmit={guardar} className="space-y-4">
        <div>
          <label className="label">Nombre</label>
          <input
            className="input" value={f.nombre || ''}
            onChange={(e) => set('nombre', e.target.value)}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">Año</label>
            <input
              type="number" className="input" min={2000} max={2100}
              value={f.anio || ''} onChange={(e) => set('anio', Number(e.target.value))}
            />
          </div>
          <div>
            <label className="label">Fecha de salida</label>
            <input
              type="date" className="input"
              value={f.fecha_iso || ''} onChange={(e) => set('fecha_iso', e.target.value)}
            />
          </div>
        </div>

        <label className="flex items-start gap-2.5 cursor-pointer bg-plata-50 border border-plata-200 rounded-lg p-3">
          <input
            type="checkbox" checked={!!f.lleva_cruz}
            onChange={(e) => set('lleva_cruz', e.target.checked)}
            className="w-4 h-4 accent-morado mt-0.5"
          />
          <span className="text-sm text-plata-900">
            <b>Lleva Cruz Guía</b>
            <span className="block text-xs text-plata-700 mt-0.5">
              Si lo desmarcas, desaparecen los turnos de cruz de esta procesión.
            </span>
          </span>
        </label>

        {error && <Alerta tipo="error">{error}</Alerta>}

        <div className="flex gap-2 justify-end pt-2">
          <button type="button" onClick={onCerrar} className="btn-ghost">Cancelar</button>
          <button type="submit" className="btn-morado" disabled={otras === null}>
            {otras === null ? 'Comprobando…' : 'Guardar'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

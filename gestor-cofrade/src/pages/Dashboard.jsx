// =============================================================
//  DASHBOARD — pantalla de inicio del cuadrillero
//
//  Arriba, "Lo siguiente": la proxima convocatoria y lo que esta
//  a medias (procesiones sin publicar, ensayos sin cerrar). El
//  censo va resumido al lado; la navegacion ya esta en el menu.
// =============================================================

import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { collection, getDocs, query, orderBy, limit } from 'firebase/firestore'
import { db, COL } from '../lib/firebase'
import { useAuth, nombreConComa } from '../context/AuthContext'
import { Page, Cargando } from '../components/ui'
import { TIPOS_PROCESION, estadoPublicacion } from '../lib/constantes'
import { fechaBonita, hoyISO } from '../lib/calendario'
import { cuenta, plural } from '../lib/plural'
import { P } from '../lib/roles'
import Icono from '../components/Icono'

export default function Dashboard() {
  const { perfil, infoRol, puede } = useAuth()
  const [cargando, setCargando] = useState(true)
  const [censo, setCenso] = useState({ total: 0, miercoles: 0, viernes: 0 })
  const [procesiones, setProcesiones] = useState([])
  const [ensayos, setEnsayos] = useState([])
  const [proximoEvento, setProximoEvento] = useState(null)

  useEffect(() => {
    let vivo = true

    async function cargar() {
      try {
        const hoy = hoyISO()

        // --- Censo ---
        const censoSnap = await getDocs(collection(db, COL.COSTALEROS))
        const lista = censoSnap.docs.map((d) => d.data())

        // --- Procesiones ---
        let procs = []
        try {
          const q = query(collection(db, COL.PROCESIONES), orderBy('actualizado', 'desc'), limit(5))
          const snap = await getDocs(q)
          procs = snap.docs.map((d) => ({ id: d.id, ...d.data() }))
        } catch {
          // Si aun no existe el indice o la coleccion, seguimos sin romper
          const snap = await getDocs(collection(db, COL.PROCESIONES))
          procs = snap.docs.map((d) => ({ id: d.id, ...d.data() })).slice(0, 5)
        }

        // --- Proximo evento del calendario ---
        let evento = null
        try {
          const snap = await getDocs(collection(db, COL.CALENDARIO))
          const eventos = snap.docs
            .map((d) => ({ id: d.id, ...d.data() }))
            .filter((e) => e.fecha_iso && e.fecha_iso >= hoy)
            .sort((a, b) => a.fecha_iso.localeCompare(b.fecha_iso))
          evento = eventos[0] || null
        } catch { /* coleccion aun vacia */ }

        // --- Ensayos sin archivar ---
        let abiertos = []
        try {
          const snap = await getDocs(collection(db, COL.ENSAYOS))
          abiertos = snap.docs
            .map((d) => ({ id: d.id, ...d.data() }))
            .filter((e) => e.estado !== 'archivado')
        } catch { /* coleccion aun vacia */ }

        if (!vivo) return

        setCenso({
          total: lista.length,
          miercoles: lista.filter((c) => c.miercoles_santo).length,
          viernes: lista.filter((c) => c.viernes_santo).length,
        })
        setProcesiones(procs)
        setEnsayos(abiertos)
        setProximoEvento(evento)
      } catch (e) {
        console.error('Error cargando el dashboard:', e)
      } finally {
        if (vivo) setCargando(false)
      }
    }

    cargar()
    return () => { vivo = false }
  }, [])

  const nombreCompleto = nombreConComa(perfil)
  const hora = new Date().getHours()
  const saludo = hora < 14 ? 'Buenos días' : hora < 21 ? 'Buenas tardes' : 'Buenas noches'

  // ---- Lo que esta a medias ----
  const hoy = hoyISO()
  const sinPublicar = procesiones.filter((p) => !p.publicado)
  const ensayosPasados = ensayos.filter((e) => e.fecha_iso && e.fecha_iso < hoy)
  const ensayosAbiertos = ensayos.length - ensayosPasados.length

  const pendientes = [
    puede(P.PROC_VER) && sinPublicar.length > 0 && {
      to: sinPublicar.length === 1 ? `/procesiones/${sinPublicar[0].id}` : '/procesiones',
      icono: 'tabler:cloud-upload',
      texto: sinPublicar.length === 1
        ? `${sinPublicar[0].nombre || 'Una procesión'} está sin publicar`
        : `${cuenta(sinPublicar.length, 'procesión', 'procesiones')} sin publicar`,
      tono: 'oro',
    },
    puede(P.ENSAYOS_VER) && ensayosPasados.length > 0 && {
      to: '/ensayos',
      icono: 'tabler:archive',
      texto: `${cuenta(ensayosPasados.length, 'ensayo pasado', 'ensayos pasados')} sin archivar`,
      tono: 'ambar',
    },
    puede(P.ENSAYOS_VER) && ensayosAbiertos > 0 && {
      to: '/ensayos',
      icono: 'tabler:clipboard-list',
      texto: `${cuenta(ensayosAbiertos, 'ensayo abierto', 'ensayos abiertos')} para pasar lista`,
      tono: 'verde',
    },
  ].filter(Boolean)

  return (
    <Page>
      {/* --- Bienvenida --- */}
      <div className="animate-subir bg-gradient-to-r from-morado-deep to-morado rounded-2xl p-8 mb-8 border border-oro/40 overflow-hidden shadow-suave">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-oro-apagado text-sm">{saludo},</p>
            <h1 className="font-serif text-3xl font-bold text-white mt-1">
              {nombreCompleto || 'Cuadrillero'}
            </h1>
          </div>
          <span className={`chip shrink-0 ${infoRol.chip} !bg-white/10 !text-oro-light !border-oro/30`}>
            {infoRol.nombre}
          </span>
        </div>
        <p className="text-oro-suave text-xs mt-3 whitespace-nowrap overflow-hidden text-ellipsis">
          Tercio del Cristo de la Agonía y María Magdalena · M.I. Mayordomía de Ntro. Padre Jesús Nazareno de Orihuela
        </p>
      </div>

      {cargando ? (
        <Cargando texto="Cargando datos del tercio…" />
      ) : (
        <div className="escalonar grid grid-cols-1 lg:grid-cols-3 gap-5">

          {/* --- Lo siguiente --- */}
          <section className="card p-6 lg:col-span-2">
            <h2 className="font-serif text-lg font-bold text-morado mb-4">Lo siguiente</h2>

            {proximoEvento ? (
              <Link
                to="/calendario"
                className="group block rounded-xl border border-oro/40 bg-oro/10 p-5 transition-colors duration-300
                           hover:bg-oro/15"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                  <p className="font-serif text-2xl font-bold text-morado">
                    {fechaBonita(proximoEvento.fecha_iso)}
                    {proximoEvento.hora && <span className="text-oro-texto"> · {proximoEvento.hora}</span>}
                  </p>
                  <span className="text-sm font-semibold text-oro-texto">
                    {cuandoEs(proximoEvento.fecha_iso, hoy)}
                  </span>
                </div>
                <p className="mt-1 text-sm font-semibold text-slate-700">
                  {proximoEvento.tipo || proximoEvento.motivo}
                  {proximoEvento.lugar && <span className="font-normal text-slate-600"> · {proximoEvento.lugar}</span>}
                </p>
                {proximoEvento.indicaciones && (
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{proximoEvento.indicaciones}</p>
                )}
              </Link>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-slate-300 p-5">
                <p className="text-sm text-slate-600">No hay convocatorias próximas.</p>
                <Link to="/calendario" className="btn-ghost text-xs">Añadir al calendario</Link>
              </div>
            )}

            {pendientes.length > 0 ? (
              <ul className="mt-4 divide-y divide-slate-100">
                {pendientes.map((p) => (
                  <li key={p.texto}>
                    <Link
                      to={p.to}
                      className="group flex items-center gap-3 rounded-lg px-2 py-3 transition-colors duration-300 hover:bg-slate-50"
                    >
                      <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-lg ${TONOS[p.tono]}`}>
                        <Icono i={p.icono} />
                      </span>
                      <span className="flex-1 text-sm font-semibold text-slate-800">{p.texto}</span>
                      <Icono i="tabler:chevron-right" className="text-slate-500 transition-transform duration-300 group-hover:translate-x-1" />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-4 flex items-center gap-2 text-sm text-slate-600">
                <Icono i="tabler:circle-check" className="text-emerald-600" />
                Nada a medias: todo publicado y los ensayos cerrados.
              </p>
            )}
          </section>

          {/* --- Censo, resumido --- */}
          <section className="card p-6">
            <h2 className="font-serif text-lg font-bold text-morado mb-4">Censo</h2>
            <dl className="divide-y divide-slate-100">
              <Fila texto="Costaleros" valor={censo.total} />
              <Fila texto="Miércoles Santo" valor={censo.miercoles} />
              <Fila texto="Viernes Santo" valor={censo.viernes} />
            </dl>
            {puede(P.CENSO_VER) && (
              <Link to="/censo" className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-oro-texto hover:underline">
                Abrir el censo <Icono i="tabler:arrow-right" />
              </Link>
            )}
          </section>

          {/* --- Procesiones recientes --- */}
          {puede(P.PROC_VER) && (
            <section className="card p-6 lg:col-span-3">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-serif text-lg font-bold text-morado">Procesiones recientes</h2>
                <Link to="/procesiones" className="text-sm text-oro-texto font-semibold hover:underline">
                  Ver todas
                </Link>
              </div>

              {procesiones.length === 0 ? (
                <p className="text-slate-500 text-sm py-8 text-center">
                  Todavía no has creado ninguna procesión.
                </p>
              ) : (
                <div className="grid gap-2 md:grid-cols-2">
                  {procesiones.map((p) => {
                    const tipo = TIPOS_PROCESION[p.tipo] || TIPOS_PROCESION.extraordinaria
                    const estado = estadoPublicacion(p)
                    return (
                      <Link
                        key={p.id}
                        to={`/procesiones/${p.id}`}
                        className="flex items-center gap-3 p-3 rounded-lg border border-slate-200
                                   hover:border-oro hover:bg-oro/5 transition-colors duration-300"
                      >
                        <Icono i={tipo.icono} className="text-xl" />
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-sm text-slate-800 truncate">
                            {p.nombre || tipo.nombre}
                          </p>
                          <p className="text-xs text-slate-500">
                            {tipo.nombre} · {p.anio || '—'}
                          </p>
                        </div>
                        <span className={`chip ${estado.chip}`}>{estado.nombre}</span>
                      </Link>
                    )
                  })}
                </div>
              )}
            </section>
          )}
        </div>
      )}
    </Page>
  )
}

const TONOS = {
  oro: 'bg-oro/15 text-oro-texto',
  ambar: 'bg-amber-100 text-amber-800',
  verde: 'bg-emerald-50 text-emerald-700',
}

function Fila({ texto, valor }) {
  return (
    <div className="flex items-baseline justify-between py-2.5">
      <dt className="text-sm text-slate-600">{texto}</dt>
      <dd className="font-serif text-xl font-bold tabular-nums text-morado">{valor}</dd>
    </div>
  )
}

// "Hoy", "Mañana", "En 5 días"
function cuandoEs(iso, hoy) {
  const dias = Math.round((new Date(`${iso}T12:00`) - new Date(`${hoy}T12:00`)) / 86400000)
  if (dias <= 0) return 'Hoy'
  if (dias === 1) return 'Mañana'
  return `En ${dias} ${plural(dias, 'día', 'días')}`
}

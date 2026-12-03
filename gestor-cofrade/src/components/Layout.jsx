// =============================================================
//  LAYOUT PRINCIPAL — menu lateral + area de contenido
//
//  En el ordenador el menu se puede plegar: entonces solo quedan
//  los iconos y, arriba, el escudo de la Mayordomia. La eleccion
//  se recuerda en este navegador.
//
//  El cambio de pantalla se anima sobre el contenido ya montado
//  (no se vuelve a crear), asi no se pierde lo que hubiera a medias.
// =============================================================

import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { useAuth, nombreConComa } from '../context/AuthContext'
import { P } from '../lib/roles'
import Icono from './Icono'

const MENU = [
  { to: '/', label: 'Inicio', icono: 'tabler:home', exact: true },
  { to: '/censo', label: 'Censo', icono: 'tabler:users', permiso: P.CENSO_VER },
  { to: '/procesiones', label: 'Procesiones', icono: 'tabler:cross', permiso: P.PROC_VER },
  { to: '/ensayos', label: 'Ensayos', icono: 'tabler:clipboard-list', permiso: P.ENSAYOS_VER },
  { to: '/calendario', label: 'Calendario', icono: 'tabler:calendar', permiso: P.CAL_VER },
  { to: '/publicacion', label: 'Web costaleros', icono: 'tabler:world', permiso: P.PROC_PUBLICAR },
  { to: '/licencias', label: 'Cuadrilleros', icono: 'tabler:key', permiso: P.LIC_VER },
]

// Menu plegado o desplegado, recordado en este navegador
const CLAVE_PLEGADO = 'gestor.menuPlegado'

function leerPlegado() {
  try { return localStorage.getItem(CLAVE_PLEGADO) === '1' } catch { return false }
}

function guardarPlegado(v) {
  try { localStorage.setItem(CLAVE_PLEGADO, v ? '1' : '0') } catch { /* modo privado */ }
}

export default function Layout({ children }) {
  const { perfil, infoRol, esSupremo, puede, cerrarSesion } = useAuth()
  const navigate = useNavigate()
  const { pathname } = useLocation()

  const principal = useRef(null)
  const contenido = useRef(null)
  const menu = useRef(null)
  const [marca, setMarca] = useState(null)
  const [menuAbierto, setMenuAbierto] = useState(false)
  const [plegadoPref, setPlegadoPref] = useState(leerPlegado)

  // En el movil el menu sale entero; plegarlo solo tiene sentido en pantalla grande
  const plegado = plegadoPref && !menuAbierto

  const alternarPlegado = () => {
    setPlegadoPref((v) => {
      guardarPlegado(!v)
      return !v
    })
  }

  const salir = async () => {
    if (confirm('¿Quieres cerrar la sesión?')) {
      await cerrarSesion()
      navigate('/')
    }
  }

  const iniciales = [perfil?.nombre, perfil?.apellidos]
    .filter(Boolean)
    .map((p) => p.trim()[0])
    .join('')
    .toUpperCase() || '?'

  const visibles = MENU.filter((m) => !m.permiso || puede(m.permiso))

  // ---- La marca dorada del menu se desliza hasta la seccion activa ----
  useLayoutEffect(() => {
    const medir = () => {
      const el = menu.current?.querySelector('[aria-current="page"]')
      setMarca(el ? { y: el.offsetTop, h: el.offsetHeight } : null)
    }
    medir()
    window.addEventListener('resize', medir)
    return () => window.removeEventListener('resize', medir)
  }, [pathname, visibles.length, menuAbierto, plegado])

  // ---- Al cambiar de pantalla: arriba del todo y entrada suave ----
  useEffect(() => {
    if (principal.current) principal.current.scrollTop = 0
    setMenuAbierto(false)
    contenido.current?.animate?.(
      [
        { opacity: 0, transform: 'translateY(14px)' },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 420, easing: 'cubic-bezier(0.22, 0.75, 0.2, 1)' }
    )
  }, [pathname])

  return (
    <div className="h-dvh flex flex-col md:flex-row bg-slate-100 overflow-hidden">

      {/* ---------- BARRA SUPERIOR EN EL MOVIL ---------- */}
      <div className="md:hidden flex items-center justify-between px-4 h-14 shrink-0 bg-morado text-oro">
        <span className="font-serif font-bold">GESTOR TURNOS</span>
        <button
          type="button"
          onClick={() => setMenuAbierto(true)}
          aria-label="Abrir el menú"
          className="w-11 h-11 flex items-center justify-center text-2xl"
        >
          <Icono i="tabler:menu-2" />
        </button>
      </div>

      {menuAbierto && (
        <div
          className="md:hidden fixed inset-0 z-30 bg-black/50 animate-aparecer"
          onClick={() => setMenuAbierto(false)}
          aria-hidden="true"
        />
      )}

      {/* ---------- MENU LATERAL ---------- */}
      <aside
        className={`${plegado ? 'w-64 md:w-[84px]' : 'w-64'} bg-gradient-to-b from-morado to-morado-dark
                    flex-col shrink-0 md:flex md:static transition-[width] duration-300 ease-posarse
                    max-md:fixed max-md:inset-y-0 max-md:left-0 max-md:z-40 ${menuAbierto ? 'flex animate-subir' : 'hidden'}`}
      >
        {/* Cabecera: titulo (o escudo si esta plegado) y boton de plegar */}
        <div
          className={`border-b border-morado-light/30 transition-[padding] duration-300 ${
            plegado ? 'px-3 py-5 flex flex-col items-center gap-3' : 'px-6 py-7 flex items-start justify-between gap-3'
          }`}
        >
          {plegado ? (
            <img
              src="/escudo.png"
              alt="Escudo de la Mayordomía de Ntro. Padre Jesús Nazareno"
              className="w-14 h-auto drop-shadow-[0_2px_6px_rgba(0,0,0,0.35)] animate-aparecer"
            />
          ) : (
            <div className="min-w-0 animate-aparecer">
              <h1 className="font-serif text-xl font-bold text-oro leading-tight">
                GESTOR
                <br />
                TURNOS
              </h1>
              <p className="text-oro-light/50 text-[11px] mt-1.5 leading-snug">
                Cristo de la Agonía y María Magdalena
              </p>
            </div>
          )}

          <button
            type="button"
            onClick={alternarPlegado}
            aria-label={plegado ? 'Desplegar el menú' : 'Plegar el menú'}
            aria-expanded={!plegado}
            title={plegado ? 'Desplegar el menú' : 'Plegar el menú'}
            className="hidden md:flex w-9 h-9 shrink-0 items-center justify-center rounded-lg text-xl
                       text-oro-light/70 ring-1 ring-oro/25 hover:text-morado-dark hover:bg-oro hover:ring-oro
                       transition-colors duration-300"
          >
            <Icono i={plegado ? 'tabler:layout-sidebar-left-expand' : 'tabler:layout-sidebar-left-collapse'} />
          </button>
        </div>

        <nav ref={menu} className="relative flex-1 py-4 px-3 space-y-1 overflow-y-auto overflow-x-hidden">
          {marca && (
            <span
              className="absolute left-3 right-3 top-0 rounded-xl bg-oro shadow-md
                         transition-[transform,height] duration-500 ease-posarse"
              style={{ height: marca.h, transform: `translateY(${marca.y}px)` }}
              aria-hidden="true"
            />
          )}
          {visibles.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.exact}
              title={plegado ? item.label : undefined}
              aria-label={plegado ? item.label : undefined}
              className={({ isActive }) =>
                `relative flex items-center gap-3 py-3 rounded-xl text-sm font-semibold group
                 transition-[color,background-color] duration-300 ${plegado ? 'justify-center px-0' : 'px-4'} ${
                  isActive
                    ? 'text-morado-dark'
                    : 'text-white/80 hover:bg-white/10 hover:text-white'
                }`
              }
            >
              <Icono
                i={item.icono}
                className="text-xl transition-transform duration-300 ease-posarse group-hover:scale-125"
              />
              {!plegado && (
                <span className="whitespace-nowrap transition-transform duration-300 ease-posarse group-hover:translate-x-0.5">
                  {item.label}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Usuario + salir */}
        <div className="p-3 border-t border-morado-light/30">
          <div
            className={`flex items-center gap-3 py-2.5 mb-2 ${plegado ? 'justify-center px-0' : 'px-2'}`}
            title={plegado ? `${nombreConComa(perfil) || 'Cuadrillero'} · ${infoRol.nombre}` : undefined}
          >
            <div
              className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs shrink-0
                          ${esSupremo ? 'bg-white text-morado ring-2 ring-oro' : 'bg-oro text-morado-dark'}`}
            >
              {iniciales}
            </div>
            {!plegado && (
              <div className="min-w-0">
                <p className="text-white text-xs font-semibold truncate">
                  {nombreConComa(perfil) || 'Cuadrillero'}
                </p>
                <p className="text-oro-light/60 text-[10px] truncate">
                  {infoRol.nombre}
                </p>
              </div>
            )}
          </div>
          <button
            onClick={salir}
            title={plegado ? 'Cerrar sesión' : undefined}
            aria-label="Cerrar sesión"
            className={`w-full flex items-center gap-2.5 py-2.5 rounded-xl text-sm font-semibold
                       text-red-200 hover:bg-red-600 hover:text-white transition-colors duration-300
                       ${plegado ? 'justify-center px-0' : 'px-4'}`}
          >
            <Icono i="tabler:logout" className="text-lg" />
            {!plegado && 'Cerrar sesión'}
          </button>
        </div>
      </aside>

      {/* ---------- CONTENIDO ---------- */}
      <main ref={principal} className="flex-1 min-w-0 overflow-y-auto">
        <div ref={contenido}>{children}</div>
      </main>
    </div>
  )
}

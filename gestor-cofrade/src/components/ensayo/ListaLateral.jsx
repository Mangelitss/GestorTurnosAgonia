// =============================================================
//  LISTA LATERAL PLEGABLE DEL ENSAYO
//
//  La encuesta va a la izquierda en morado y la asistencia real a
//  la derecha en rojo, para distinguirlas de un vistazo. En pantalla
//  grande se pliegan hacia el borde; en el movil van una encima de
//  otra antes del turno.
// =============================================================

import Icono from '../Icono'

export const TEMAS = {
  morado: {
    pestana: 'bg-morado text-oro-light hover:bg-morado-light',
    borde: 'border-morado/25',
    cabecera: 'bg-morado text-white',
    acento: 'text-morado',
  },
  rojo: {
    pestana: 'bg-rojo text-white hover:bg-rojo-light',
    borde: 'border-rojo/25',
    cabecera: 'bg-rojo text-white',
    acento: 'text-rojo',
  },
}

export default function ListaLateral({
  lado = 'izq',          // 'izq' | 'der'
  tema = 'morado',
  icono,
  titulo,
  contador,
  abierto,
  onAlternar,
  children,
}) {
  const t = TEMAS[tema]
  const izq = lado === 'izq'

  const pestana = (
    <button
      type="button"
      onClick={onAlternar}
      aria-expanded={abierto}
      title={abierto ? `Ocultar ${titulo.toLowerCase()}` : `Mostrar ${titulo.toLowerCase()}`}
      className={`hidden md:flex w-8 min-h-[170px] items-center justify-center gap-2 text-xs font-semibold
                  shadow-suave transition-colors [writing-mode:vertical-rl] ${t.pestana}
                  ${izq ? 'rounded-r-xl rotate-180' : 'rounded-l-xl'}`}
    >
      <Icono i={icono} className="rotate-90" />
      {titulo} ({contador})
    </button>
  )

  return (
    <aside
      className={`md:sticky md:top-4 shrink-0 flex flex-col md:flex-row items-stretch md:max-h-[calc(100vh-2rem)]
                  ${izq ? 'md:order-first' : 'md:order-last'}`}
    >
      {/* Cabecera en el movil */}
      <button
        type="button"
        onClick={onAlternar}
        aria-expanded={abierto}
        className={`md:hidden flex items-center gap-2 px-4 py-3 rounded-xl text-sm font-semibold ${t.cabecera}`}
      >
        <Icono i={icono} className="text-lg" />
        <span className="flex-1 text-left">{titulo} ({contador})</span>
        <Icono i={abierto ? 'tabler:chevron-up' : 'tabler:chevron-down'} />
      </button>

      {!izq && pestana}

      <div
        className={`overflow-hidden transition-[width,opacity] duration-300 ease-posarse
                    ${abierto ? 'md:w-[300px] opacity-100' : 'max-md:hidden md:w-0 opacity-0'}`}
        aria-hidden={!abierto}
      >
        <div
          className={`md:w-[300px] h-full md:max-h-[calc(100vh-2rem)] flex flex-col bg-white border shadow-suave
                      max-md:mt-2 max-md:rounded-xl max-md:max-h-[70vh] ${t.borde}
                      ${izq ? 'md:border-r-0 md:rounded-l-2xl' : 'md:border-l-0 md:rounded-r-2xl'}`}
        >
          {children}
        </div>
      </div>

      {izq && pestana}
    </aside>
  )
}

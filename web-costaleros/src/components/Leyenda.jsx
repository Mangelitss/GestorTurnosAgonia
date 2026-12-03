// =============================================================
//  LEYENDA DE COLORES DEL CUADRANTE
//  Va siempre encima de los turnos, con todos los colores posibles,
//  para que cada uno sepa de un vistazo que significa el suyo.
// =============================================================

import { marcasPosibles } from '@nucleo/portal'

// Colores de cada marca sobre el fondo morado del portal
export const ESTILO_MARCA = {
  repite: 'border-yellow-300/80 bg-yellow-400/30 text-yellow-50',
  trono_y_cruz: 'border-sky-400/70 bg-sky-500/25 text-sky-50',
  tramos_seguidos: 'border-orange-400/90 bg-orange-600/45 text-orange-50',
}

export const ESTILO_NORMAL = 'border-oro/15 bg-morado-black/60 text-crema/90'

export default function Leyenda({ pub, conYo = false }) {
  return (
    <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 border-y border-oro/15
                    px-2 py-2.5 text-[11.5px] font-semibold">
      <Muestra clase="border-oro/25 bg-morado-black/60" texto="Un solo turno" />
      {marcasPosibles(pub).map((m) => (
        <Muestra key={m.id} clase={ESTILO_MARCA[m.id]} texto={m.nombre} titulo={m.descripcion} />
      ))}
      {conYo && <Muestra clase="border-transparent bg-transparent outline outline-2 outline-oro-pale" texto="Tú" />}
    </div>
  )
}

function Muestra({ clase, texto, titulo }) {
  return (
    <span className="flex items-center gap-1.5 text-crema/85" title={titulo}>
      <span className={`h-3.5 w-5 shrink-0 rounded-[2px] border ${clase}`} />
      {texto}
    </span>
  )
}

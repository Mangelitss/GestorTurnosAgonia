// =============================================================
//  AVISO: CAMBIOS EN EL CENSO
//  Al abrir una procesion o un ensayo, cada persona se pone al dia
//  con su ficha del censo. Si algo ha cambiado desde que se coloco
//  (altura, nombre, baja...), se avisa aqui. No se recoloca a nadie.
// =============================================================

import { useState } from 'react'
import { Alerta } from './ui'
import Icono from './Icono'
import { cuenta } from '../lib/plural'

const MAX = 6

function Lista({ items, texto }) {
  const vistos = items.slice(0, MAX)
  return (
    <>
      {vistos.map(texto).join(', ')}
      {items.length > MAX && ` y ${items.length - MAX} más`}
    </>
  )
}

export default function AvisoCambiosCenso({ cambios = [], soloLectura, onEntendido }) {
  const [oculto, setOculto] = useState(false)
  if (oculto || !cambios.length) return null

  const alturas = cambios.filter((c) => c.tipo === 'altura')
  const nombres = cambios.filter((c) => c.tipo === 'nombre')
  const bajas = cambios.filter((c) => c.tipo === 'baja')
  const sinFicha = cambios.filter((c) => c.tipo === 'sin_ficha')

  const entendido = () => {
    setOculto(true)
    if (!soloLectura) onEntendido?.()
  }

  return (
    <div className="mb-5">
      <Alerta tipo="aviso">
        <p className="font-semibold">El censo ha cambiado desde que se colocó a esta gente</p>
        <ul className="mt-1.5 space-y-1 text-sm">
          {alturas.length > 0 && (
            <li>
              <Icono i="tabler:ruler-measure" className="mr-1" />
              {cuenta(alturas.length, 'altura distinta', 'alturas distintas')}:{' '}
              <Lista items={alturas} texto={(c) => `${c.nombre} ${c.antes} → ${c.ahora} cm`} />.
            </li>
          )}
          {nombres.length > 0 && (
            <li>
              <Icono i="tabler:pencil" className="mr-1" />
              {cuenta(nombres.length, 'nombre cambiado', 'nombres cambiados')}:{' '}
              <Lista items={nombres} texto={(c) => `${c.antes} → ${c.ahora}`} />.
            </li>
          )}
          {bajas.length > 0 && (
            <li>
              <Icono i="tabler:user-off" className="mr-1" />
              {cuenta(bajas.length, 'está de baja', 'están de baja')} y {bajas.length === 1 ? 'sigue' : 'siguen'} aquí:{' '}
              <Lista items={bajas} texto={(c) => c.nombre} />.
            </li>
          )}
          {sinFicha.length > 0 && (
            <li>
              <Icono i="tabler:user-question" className="mr-1" />
              {cuenta(sinFicha.length, 'ya no tiene', 'ya no tienen')} ficha en el censo:{' '}
              <Lista items={sinFicha} texto={(c) => c.nombre || 'Sin nombre'} />.
            </li>
          )}
        </ul>
        <p className="mt-2 text-xs">
          Ya se ven con los datos de ahora, pero nadie se ha movido de su sitio.
          {alturas.length > 0 && ' Revisa si el reparto sigue cuadrando.'}
          {(bajas.length > 0 || sinFicha.length > 0) && ' Quita o sustituye a quien ya no sale.'}
        </p>
        <button onClick={entendido} className="btn-ghost text-xs mt-2">
          <Icono i="tabler:check" /> Entendido
        </button>
      </Alerta>
    </div>
  )
}

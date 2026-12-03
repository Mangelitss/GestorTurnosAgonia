// =============================================================
//  ICONO — iconos de Iconify (coleccion Tabler), sin conexion
//
//    <Icono i="tabler:users" />
//
//  Los iconos que se usan se empaquetan en lib/iconos.json
//  (lo genera scripts/iconos.mjs). Si "i" no es un nombre de
//  icono (por ejemplo la letra "M" de Miercoles) se pinta tal cual.
// =============================================================

import { Icon, addCollection } from '@iconify/react'
import iconos from '../lib/iconos.json'

addCollection(iconos)

const ES_ICONO = /^[a-z0-9-]+:[a-z0-9-]+$/

export const esIcono = (i) => typeof i === 'string' && ES_ICONO.test(i)

export default function Icono({ i, className = '', ...resto }) {
  if (!i) return null
  if (!esIcono(i)) return <span className={className} {...resto}>{i}</span>
  return (
    <Icon
      icon={i}
      className={`inline-block shrink-0 align-[-0.125em] ${className}`}
      aria-hidden="true"
      {...resto}
    />
  )
}

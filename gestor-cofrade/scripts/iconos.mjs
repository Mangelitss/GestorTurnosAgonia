// =============================================================
//  ICONOS (Iconify · Tabler)
//
//  Busca en src/ todos los nombres "tabler:..." y guarda SOLO
//  esos iconos en src/lib/iconos.json. Asi la app no descarga
//  la coleccion entera ni pide nada a la API de Iconify.
//
//  Se ejecuta solo antes de "dev" y "build" (npm run iconos).
//  Catalogo: https://icon-sets.iconify.design/tabler/
// =============================================================

import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { getIcons } from '@iconify/utils'

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..', 'src')
const salida = join(raiz, 'lib', 'iconos.json')
const coleccion = JSON.parse(
  readFileSync(new URL(import.meta.resolve('@iconify-json/tabler/icons.json')), 'utf8')
)

function archivos(dir) {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n)
    if (statSync(p).isDirectory()) return archivos(p)
    return /\.(jsx?|tsx?)$/.test(n) ? [p] : []
  })
}

const nombres = new Set()
for (const f of archivos(raiz)) {
  for (const m of readFileSync(f, 'utf8').matchAll(/tabler:([a-z0-9]+(?:-[a-z0-9]+)*)/g)) {
    nombres.add(m[1])
  }
}

const lista = [...nombres].sort()
const datos = getIcons(coleccion, lista)
const faltan = lista.filter((n) => !datos?.icons[n] && !datos?.aliases?.[n])
if (faltan.length) {
  console.error(`Iconos que no existen en Tabler: ${faltan.join(', ')}`)
  process.exit(1)
}

writeFileSync(salida, JSON.stringify(datos) + '\n')
console.log(`iconos.json: ${lista.length} iconos de Tabler`)

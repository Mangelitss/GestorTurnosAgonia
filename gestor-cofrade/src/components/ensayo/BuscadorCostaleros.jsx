import { useMemo, useRef, useState } from 'react'
import { normalizar } from '../../lib/censo'
import Icono from '../Icono'

// =============================================================
//  BUSCADOR DE COSTALEROS
//  Busca en el censo para apuntar a alguien a una lista. Si no
//  existe, ofrece darlo de alta.
// =============================================================

export default function BuscadorCostaleros({ censo, yaApuntados, onElegir, onNoExiste, placeholder = 'Escribe un nombre para apuntar…' }) {
  const [texto, setTexto] = useState('')
  const [abierto, setAbierto] = useState(false)
  const cajaRef = useRef(null)

  const q = normalizar(texto)
  const resultados = useMemo(() => {
    if (q.length < 2) return []
    return censo
      .filter((c) => normalizar(c.nombre).includes(q))
      .slice(0, 8)
  }, [censo, q])

  const elegir = (c) => {
    onElegir(c)
    setTexto('')
    setAbierto(false)
  }

  const enviar = (e) => {
    e.preventDefault()
    if (resultados.length === 1) return elegir(resultados[0])
    if (texto.trim().length >= 3 && resultados.length === 0) {
      onNoExiste(texto.trim())
      setTexto('')
      setAbierto(false)
    }
  }

  return (
    <div className="relative" ref={cajaRef}>
      <form onSubmit={enviar}>
        <input
          className="input"
          value={texto}
          onChange={(e) => { setTexto(e.target.value); setAbierto(true) }}
          onFocus={() => setAbierto(true)}
          placeholder={placeholder}
        />
      </form>

      {abierto && q.length >= 2 && (
        <div className="absolute z-30 left-0 right-0 mt-1 bg-white border border-slate-200
                        rounded-lg shadow-lg max-h-64 overflow-y-auto">
          {resultados.length === 0 ? (
            <div className="p-3">
              <p className="text-sm text-slate-500 mb-2">
                No hay nadie con ese nombre en el censo.
              </p>
              <button
                onClick={() => { onNoExiste(texto.trim()); setTexto(''); setAbierto(false) }}
                className="btn-oro text-xs w-full"
              >
                <Icono i="tabler:plus" /> Crear «{texto.trim()}» en el censo
              </button>
            </div>
          ) : (
            resultados.map((c) => {
              const apuntado = yaApuntados.has(c.id)
              return (
                <button
                  key={c.id}
                  onClick={() => !apuntado && elegir(c)}
                  disabled={apuntado}
                  className={`w-full text-left px-3 py-2 text-sm border-b border-slate-100 last:border-0
                              flex items-center gap-2 transition
                              ${apuntado ? 'opacity-40 cursor-not-allowed' : 'hover:bg-oro/10'}`}
                >
                  <span className="flex-1 min-w-0 truncate font-medium">{c.nombre}</span>
                  <span className="text-xs text-slate-500 shrink-0">{c.altura} cm</span>
                  {apuntado && <span className="text-xs text-emerald-600 shrink-0"><Icono i="tabler:check" /></span>}
                </button>
              )
            })
          )}
        </div>
      )}
    </div>
  )
}

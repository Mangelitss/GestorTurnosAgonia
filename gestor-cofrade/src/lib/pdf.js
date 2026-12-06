// =============================================================
//  EXPORTACION A PDF
//  Genera un documento HTML con el diseno cofrade y lo manda a
//  la ventana de impresion del navegador (Guardar como PDF).
//  No necesita librerias externas.
// =============================================================

import { VARAS } from './constantes'
import { fechaBonita, MESES, rejillaMes, agruparPorFecha, DIAS_SEMANA } from './calendario'
import { mediaAltura } from './cuadrante'
import { tramosOrdenados } from './conflictos'
import { marcasDe, MARCAS } from './portal'
import iconos from './iconos.json'
import { cuenta } from './plural'

// Iconos de Tabler (Iconify) como SVG en linea: los PDF son HTML
// suelto, sin React, asi que no pueden usar el componente Icono.
function svgIcono(nombre, color = 'currentColor') {
  const ic = iconos.icons[nombre.replace(/^tabler:/, '')]
  if (!ic) return ''
  const w = ic.width || iconos.width || 24
  const h = ic.height || iconos.height || 24
  const cuerpo = ic.body.replaceAll('currentColor', color)
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 ${w} ${h}" style="vertical-align:-0.125em">${cuerpo}</svg>`
}

const CRUZ = svgIcono('tabler:cross')

// La ventana del PDF es about:blank: las imagenes necesitan la
// direccion completa del panel.
const imagen = (nombre) => `${window.location.origin}/${nombre}`

const CABECERA = () => `
  <div class="fondo"><img src="${imagen('cristo_agonia.jpg')}" alt=""></div>
  <div class="cab">
    <img class="escudo" src="${imagen('escudo.png')}" alt="Escudo de la cofradía">
    <div>
      <h1>TERCIO DEL CRISTO DE LA AGONÍA Y MARÍA MAGDALENA</h1>
      <p>M.I. Mayordomía de Ntro. Padre Jesús Nazareno · Orihuela</p>
    </div>
  </div>
`

const ESTILOS = `
  <style>
    @page { size: A4 landscape; margin: 12mm; }
    * { box-sizing: border-box; }
    body {
      font-family: Georgia, 'Times New Roman', serif;
      color: #1a1a1a; margin: 0; padding: 0;
      -webkit-print-color-adjust: exact; print-color-adjust: exact;
    }
    .cab {
      display: flex; align-items: center; gap: 14px;
      border-bottom: 3px solid #D1B514; padding-bottom: 10px; margin-bottom: 16px;
    }
    .cab .escudo { width: 44px; height: auto; display: block; }

    /* --- El Cristo de fondo, en todas las páginas --- */
    .fondo {
      position: fixed; inset: 0; z-index: -1;
      display: flex; align-items: center; justify-content: center;
    }
    .fondo img { height: 92%; width: auto; opacity: .09; }
    .cab h1 { font-size: 14px; margin: 0; color: #4F1243; letter-spacing: 1px; }
    .cab p  { font-size: 10px; margin: 3px 0 0; color: #666; }

    .titulo { font-size: 19px; color: #4F1243; margin: 0 0 4px; }
    .subtitulo { font-size: 11px; color: #555; margin: 0 0 16px; }

    .turno { page-break-inside: avoid; margin-bottom: 22px; }
    .turno h2 {
      font-size: 13px; color: #fff; background: #4F1243;
      padding: 6px 12px; margin: 0 0 10px; letter-spacing: 2px;
      border-left: 4px solid #D1B514;
    }

    /* --- Etiquetas DELANTE / DETRAS --- */
    .etiqueta {
      display: flex; align-items: center; gap: 10px; margin: 6px 0;
    }
    .etiqueta span {
      font-size: 9px; font-weight: bold; color: #97820B;
      letter-spacing: 4px; text-transform: uppercase; white-space: nowrap;
    }
    .etiqueta i { flex: 1; height: 1px; background: #e2d9a8; display: block; }

    /* --- Barra del trono --- */
    .barra-trono {
      background: #4F1243; border-top: 2px solid #D1B514; border-bottom: 2px solid #D1B514;
      color: #D1B514; text-align: center; padding: 8px;
      font-size: 11px; font-weight: bold; letter-spacing: 8px;
      margin: 8px 0; border-radius: 3px;
    }

    /* --- Rejilla de varas --- */
    .rejilla { display: flex; gap: 8px; justify-content: center; }
    .col { flex: 1; min-width: 0; }
    .col h3 {
      font-size: 8px; margin: 0 0 4px; text-align: center;
      color: #4F1243; letter-spacing: 2px; text-transform: uppercase;
    }
    table.p { width: 100%; border-collapse: collapse; font-size: 9px; table-layout: fixed; }
    table.p td {
      padding: 3px 4px; border: 1px solid #ddd; background: rgba(255,255,255,.8); text-align: center;
    }
    table.p td.n { width: 16px; color: #888; font-size: 7.5px; }
    table.p td.a { color: #555; width: 30px; white-space: nowrap; }
    table.p td.nom { white-space: nowrap; overflow: hidden; }
    tr.libre td { color: #999; font-style: italic; background: #f4f4f4; }

    /* --- Colores de cada costalero (los de la leyenda) --- */
    tr.m-repite td { background: #fef9c3; }
    tr.m-trono_y_cruz td { background: #e0f2fe; }
    tr.m-tramos_seguidos td { background: #ffedd5; }
    tr.m-repite td.nom { color: #713f12; }
    tr.m-trono_y_cruz td.nom { color: #0c4a6e; }
    tr.m-tramos_seguidos td.nom { color: #7c2d12; font-weight: bold; }

    .leyenda {
      display: flex; flex-wrap: wrap; justify-content: center; gap: 6px 18px;
      font-size: 9px; color: #333; margin: 0 0 14px; padding: 7px 10px;
      border: 1px solid #e2d9a8; border-radius: 4px; background: #fff;
    }
    .leyenda span { display: inline-flex; align-items: center; gap: 6px; }
    .leyenda i { width: 18px; height: 11px; border: 1px solid; border-radius: 2px; display: inline-block; }
    .medias { display: flex; gap: 8px; margin-top: 4px; }
    .medias div { flex: 1; text-align: center; font-size: 7.5px; color: #999; }

    /* --- Bloques de la procesion --- */
    .bloque { margin-bottom: 20px; page-break-inside: avoid; }
    .seccion {
      font-size: 12px; color: #4F1243; margin: 0 0 8px;
      border-bottom: 2px solid #D1B514; padding-bottom: 4px;
      letter-spacing: 1px; text-transform: uppercase;
    }
    .turno h2.cruz { background: #075985; }
    .barra-cruz { background: #075985 !important; }
    .tramos-turno {
      float: right; font-size: 8px; font-weight: normal;
      opacity: .85; letter-spacing: 0; text-transform: none;
    }

    table.lista { width: 100%; border-collapse: collapse; font-size: 10px; }
    table.lista th {
      background: #4F1243; color: #fff; padding: 6px 8px; text-align: left;
      font-size: 9px; letter-spacing: 1px; text-transform: uppercase;
    }
    table.lista td { padding: 5px 8px; border-bottom: 1px solid #eee; }
    table.lista tr:nth-child(even) td { background: #faf8fa; }

    .pie {
      margin-top: 14px; padding-top: 8px; border-top: 1px solid #ddd;
      font-size: 8px; color: #999; display: flex; justify-content: space-between;
    }
    .nota {
      background: #fdfaf0; border-left: 3px solid #D1B514;
      padding: 8px 12px; font-size: 10px; margin-bottom: 14px;
    }

    /* --- Calendario --- */
    table.cal { width: 100%; border-collapse: collapse; table-layout: fixed; }
    table.cal th {
      background: #4F1243; color: #fff; padding: 6px; font-size: 10px;
      letter-spacing: 1px; text-transform: uppercase;
    }
    table.cal td {
      border: 1px solid #ddd; height: 78px; vertical-align: top;
      padding: 4px; font-size: 9px;
    }
    td.fuera { background: #fafafa; color: #ccc; }
    .dia { font-weight: bold; color: #4F1243; font-size: 10px; margin-bottom: 3px; }
    td.fuera .dia { color: #ccc; }
    .ev {
      background: #f4f0f3; border-left: 2px solid #D1B514;
      padding: 2px 4px; margin-bottom: 2px; font-size: 8px; line-height: 1.3;
    }
    .ev b { color: #4F1243; }
  </style>
`

// Abre la ventana de impresion con el documento montado
function imprimir(titulo, cuerpo, orientacion = 'landscape') {
  const html = `
    <!DOCTYPE html>
    <html lang="es">
      <head>
        <meta charset="utf-8">
        <title>${titulo}</title>
        ${ESTILOS}
        <style>@page { size: A4 ${orientacion}; margin: 12mm; }</style>
      </head>
      <body>
        ${CABECERA()}
        ${cuerpo}
        <div class="pie">
          <span>Gestor Turnos · Cristo de la Agonía y María Magdalena</span>
          <span>Generado el ${new Date().toLocaleDateString('es-ES')}</span>
        </div>
      </body>
    </html>
  `

  const win = window.open('', '_blank')
  if (!win) {
    alert('El navegador ha bloqueado la ventana emergente.\n\nPermite las ventanas emergentes de esta página para poder exportar el PDF.')
    return false
  }
  win.document.write(html)
  win.document.close()
  win.focus()

  // Espera a que carguen el escudo y el Cristo (como mucho 3 s)
  const imagenes = [...win.document.images].map((img) => (img.complete
    ? Promise.resolve()
    : new Promise((ok) => { img.onload = ok; img.onerror = ok })))
  const tope = new Promise((ok) => setTimeout(ok, 3000))

  Promise.race([Promise.all(imagenes), tope]).then(() => {
    ajustarNombres(win.document)
    setTimeout(() => win.print(), 150)
  })
  return true
}

// Un nombre largo baja de tamaño hasta caber en su celda, sin cortarse
function ajustarNombres(documento) {
  documento.querySelectorAll('td.nom').forEach((td) => {
    let tam = parseFloat(documento.defaultView.getComputedStyle(td).fontSize)
    while (td.scrollWidth > td.clientWidth && tam > 5.5) {
      tam -= 0.25
      td.style.fontSize = `${tam}px`
    }
  })
}

function escapar(s) {
  return String(s ?? '').replace(/[&<>"]/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])
  )
}

// =============================================================
//  PDF DEL CUADRANTE
// =============================================================

//  titulo: 'Turno real' o 'Turno de la encuesta'
export function pdfCuadrante(ensayo, cuadrante, titulo = 'Turno real') {
  if (!cuadrante?.length) {
    alert('Este ensayo todavía no tiene un cuadrante generado.')
    return
  }

  // Pinta la mitad (Delante o Detras) de las tres varas en columnas
  const mitad = (turno, seccion, conTitulo) => `
    <div class="rejilla">
      ${VARAS.map((vara) => {
        const lista = turno.varas[vara]?.[seccion] || []
        const filas = lista.map((p, i) => {
          if (!p) {
            return `<tr class="libre"><td class="n">${i + 1}</td><td>Libre</td><td class="a">—</td></tr>`
          }
          return `<tr>
            <td class="n">${i + 1}</td>
            <td class="nom">${escapar(p.nombre)}</td>
            <td class="a">${p.altura || '—'}</td>
          </tr>`
        }).join('')

        return `<div class="col">
          ${conTitulo ? `<h3>${vara}</h3>` : ''}
          <table class="p">${filas}</table>
        </div>`
      }).join('')}
    </div>
  `

  const turnosHTML = cuadrante.map((turno) => {
    const medias = `
      <div class="medias">
        ${VARAS.map((vara) => {
          const todos = [
            ...(turno.varas[vara]?.Delante || []),
            ...(turno.varas[vara]?.Detras || []),
          ]
          const m = mediaAltura(todos)
          const ocup = todos.filter(Boolean).length
          return `<div>${ocup}/${todos.length} · media ${m > 0 ? `${m.toFixed(0)} cm` : '—'}</div>`
        }).join('')}
      </div>
    `

    return `
      <div class="turno">
        <h2>TURNO ${turno.id}</h2>
        <div class="etiqueta"><i></i><span>Delante</span><i></i></div>
        ${mitad(turno, 'Delante', true)}
        <div class="barra-trono">${CRUZ} &nbsp; T R O N O &nbsp; ${CRUZ}</div>
        ${mitad(turno, 'Detras', false)}
        ${medias}
        <div class="etiqueta"><i></i><span>Detrás</span><i></i></div>
      </div>
    `
  }).join('')

  const cuerpo = `
    <h2 class="titulo">Ensayo · ${escapar(titulo)}</h2>
    <p class="subtitulo">
      ${fechaBonita(ensayo.fecha_iso)} · ${escapar(ensayo.hora)} · ${escapar(ensayo.lugar)}
    </p>
    ${ensayo.notas ? `<div class="nota"><b>Indicaciones:</b> ${escapar(ensayo.notas)}</div>` : ''}
    ${turnosHTML}
  `

  imprimir(`${titulo} ensayo ${fechaBonita(ensayo.fecha_iso)}`, cuerpo, 'landscape')
}

// =============================================================
//  PDF DE LA ASISTENCIA
//  Quien respondio que si a la encuesta y, si ya se ha pasado
//  lista, quien vino, quien falto y quien llego sin avisar.
// =============================================================

const ordenAlfabetico = (lista) => [...lista].sort((a, b) =>
  a.nombre.localeCompare(b.nombre, 'es', { sensitivity: 'base' })
)

function tablaPersonas(titulo, personas, nota = () => '') {
  if (!personas.length) return ''
  return `
    <h3 style="margin:18px 0 6px;color:#4F1243;font-size:13px">${titulo} (${personas.length})</h3>
    <table class="lista">
      <thead><tr><th>#</th><th>Costalero</th><th>Altura</th><th></th></tr></thead>
      <tbody>${ordenAlfabetico(personas).map((p, i) => `
        <tr>
          <td style="width:30px;color:#999">${i + 1}</td>
          <td><b>${escapar(p.nombre)}</b></td>
          <td style="width:80px">${p.altura || '—'} cm</td>
          <td style="width:120px;color:#A10709">${nota(p)}</td>
        </tr>
      `).join('')}</tbody>
    </table>
  `
}

export function pdfAsistencia(ensayo, { encuesta = [], asistencia = [], paseEmpezado = false } = {}) {
  if (!encuesta.length && !asistencia.length) {
    alert('Este ensayo todavía no tiene a nadie en la encuesta ni en la asistencia.')
    return
  }

  const dijeron = new Set(encuesta.map((p) => p.costalero_id))
  const vinieron = new Set(asistencia.map((p) => p.costalero_id))
  const faltaron = encuesta.filter((p) => !vinieron.has(p.costalero_id))

  const resumen = paseEmpezado
    ? `<b>${encuesta.length}</b> dijeron que sí · <b>${asistencia.length}</b> vinieron ·
       <b>${faltaron.length}</b> faltaron · <b>${asistencia.filter((p) => !dijeron.has(p.costalero_id)).length}</b> sin avisar`
    : `<b>${encuesta.length}</b> dijeron que sí · todavía no se ha pasado lista`

  const cuerpo = `
    <h2 class="titulo">Asistencia al ensayo</h2>
    <p class="subtitulo">
      ${fechaBonita(ensayo.fecha_iso)} · ${escapar(ensayo.hora)} · ${escapar(ensayo.lugar)}
      &nbsp;·&nbsp; ${resumen}
    </p>
    ${paseEmpezado
      ? tablaPersonas('Vinieron', asistencia, (p) => (dijeron.has(p.costalero_id) ? '' : 'Sin avisar'))
        + tablaPersonas('Dijeron que sí y faltaron', faltaron)
      : tablaPersonas('Respondieron que sí a la encuesta', encuesta)}
  `

  imprimir(`Asistencia ensayo ${fechaBonita(ensayo.fecha_iso)}`, cuerpo, 'portrait')
}

// =============================================================
//  PDF DE UNA PROCESION
//  Cuadrante completo: trono, cruz y tramos.
// =============================================================

export function pdfProcesion(procesion) {
  const {
    nombre, tramos = [], cuadrante_trono, cuadrante_cruz,
    lleva_cruz, normativa,
  } = procesion || {}

  if (!cuadrante_trono && !cuadrante_cruz) {
    alert('Esta procesión todavía no tiene ningún cuadrante generado.')
    return
  }

  const orden = tramosOrdenados(tramos)
  const marcas = marcasDe(procesion)

  // ---- Leyenda de colores ----
  const muestra = (fondo, borde, texto) =>
    `<span><i style="background:${fondo};border-color:${borde}"></i>${texto}</span>`
  const leyenda = `
    <div class="leyenda">
      ${muestra('#fff', '#bbb', 'Un solo turno')}
      ${muestra('#fef9c3', '#eab308', MARCAS.repite.nombre)}
      ${lleva_cruz ? muestra('#e0f2fe', '#0ea5e9', MARCAS.trono_y_cruz.nombre) : ''}
      ${muestra('#ffedd5', '#f97316', MARCAS.tramos_seguidos.nombre)}
      ${muestra('#f4f4f4', '#ccc', 'Hueco libre')}
    </div>
  `

  // ---- Tabla de tramos ----
  const filasTramos = orden.map((t, i) => `
    <tr>
      <td style="width:26px;color:#999;text-align:center">${i + 1}</td>
      <td><b>${escapar(t.nombre || `Tramo ${i + 1}`)}</b></td>
      <td>${escapar(t.desde || '—')} → ${escapar(t.hasta || '—')}</td>
      <td style="width:70px;text-align:center">${t.fase === 'regreso' ? 'Regreso' : 'Ida'}</td>
      <td style="width:60px;text-align:center"><b>${escapar(t.turno_trono || '—')}</b></td>
      ${lleva_cruz ? `<td style="width:60px;text-align:center">${escapar(t.turno_cruz || '—')}</td>` : ''}
    </tr>
  `).join('')

  const tablaTramos = orden.length ? `
    <div class="bloque">
      <h3 class="seccion">Tramos del recorrido</h3>
      <table class="lista">
        <thead>
          <tr>
            <th>#</th><th>Tramo</th><th>Recorrido</th><th>Fase</th>
            <th>Trono</th>${lleva_cruz ? '<th>Cruz</th>' : ''}
          </tr>
        </thead>
        <tbody>${filasTramos}</tbody>
      </table>
    </div>
  ` : ''

  // ---- Cuadrantes ----
  const bloqueCuadrante = (cuadrante, titulo, esCruz) => {
    if (!cuadrante?.length) return ''
    const varas = Object.keys(cuadrante[0].varas || {})

    const mitad = (turno, seccion, conTitulo) => `
      <div class="rejilla">
        ${varas.map((vara) => {
          const lista = turno.varas[vara]?.[seccion] || []
          const filas = lista.map((p, i) => {
            if (!p) return `<tr class="libre"><td class="n">${i + 1}</td><td>Libre</td><td class="a">—</td></tr>`
            const marca = p.costalero_id && marcas[p.costalero_id]
            return `<tr class="${marca ? `m-${marca}` : ''}">
              <td class="n">${i + 1}</td>
              <td class="nom">${escapar(p.nombre)}</td>
              <td class="a">${p.altura || '—'}</td>
            </tr>`
          }).join('')
          return `<div class="col">${conTitulo ? `<h3>${vara}</h3>` : ''}<table class="p">${filas}</table></div>`
        }).join('')}
      </div>
    `

    const turnos = cuadrante.map((turno) => {
      const susTramos = orden.filter(
        (t) => String(esCruz ? t.turno_cruz : t.turno_trono) === String(turno.id)
      )
      const etiqueta = susTramos.length
        ? susTramos.map((t) => escapar(t.nombre)).join(' · ')
        : 'Sin tramo asignado'

      return `
        <div class="turno">
          <h2 class="${esCruz ? 'cruz' : ''}">
            TURNO ${turno.id}
            <span class="tramos-turno">${etiqueta}</span>
          </h2>
          <div class="etiqueta"><i></i><span>Delante</span><i></i></div>
          ${mitad(turno, 'Delante', true)}
          <div class="barra-trono ${esCruz ? 'barra-cruz' : ''}">
            ${CRUZ} &nbsp; ${esCruz ? 'C R U Z' : 'T R O N O'} &nbsp; ${CRUZ}
          </div>
          ${mitad(turno, 'Detras', false)}
          <div class="etiqueta"><i></i><span>Detrás</span><i></i></div>
        </div>
      `
    }).join('')

    return `<div class="bloque"><h3 class="seccion">${titulo}</h3>${turnos}</div>`
  }

  // ---- Textos de los tramos ----
  const textos = orden.filter((t) => t.texto?.trim())
  const bloqueTextos = textos.length ? `
    <div class="bloque">
      <h3 class="seccion">Indicaciones por tramo</h3>
      ${textos.map((t) => `
        <div class="nota">
          <b>${escapar(t.nombre)}</b> — ${escapar(t.desde || '—')} → ${escapar(t.hasta || '—')}
          <div style="margin-top:4px">${escapar(t.texto)}</div>
        </div>
      `).join('')}
    </div>
  ` : ''

  const bloqueNormativa = normativa?.trim() ? `
    <div class="bloque">
      <h3 class="seccion">Normativa de la cuadrilla</h3>
      <div class="nota" style="white-space:pre-wrap">${escapar(normativa)}</div>
    </div>
  ` : ''

  const cuerpo = `
    <h2 class="titulo">${escapar(nombre || 'Procesión')}</h2>
    <p class="subtitulo">Cuadrante oficial de costaleros</p>
    ${tablaTramos}
    ${leyenda}
    ${bloqueCuadrante(cuadrante_trono, 'Trono', false)}
    ${lleva_cruz ? bloqueCuadrante(cuadrante_cruz, 'Cruz Guía', true) : ''}
    ${bloqueTextos}
    ${bloqueNormativa}
  `

  imprimir(`Cuadrante ${nombre || 'procesion'}`, cuerpo, 'landscape')
}

// =============================================================
//  PDF DEL CALENDARIO (mes)
// =============================================================

export function pdfCalendarioMes(anio, mes, eventos) {
  const celdas = rejillaMes(anio, mes)
  const porFecha = agruparPorFecha(eventos)

  let filas = ''
  for (let s = 0; s < 6; s++) {
    const semana = celdas.slice(s * 7, s * 7 + 7)
    if (semana.every((c) => !c.delMes)) continue

    filas += '<tr>' + semana.map((c) => {
      const evs = (porFecha[c.iso] || []).map((e) => `
        <div class="ev"><b>${escapar(e.hora)}</b> ${escapar(e.tipo)}<br>${escapar(e.lugar)}</div>
      `).join('')
      return `<td class="${c.delMes ? '' : 'fuera'}">
        <div class="dia">${c.dia}</div>${c.delMes ? evs : ''}
      </td>`
    }).join('') + '</tr>'
  }

  const cabeceras = DIAS_SEMANA.map((d) => `<th>${d}</th>`).join('')

  const cuerpo = `
    <h2 class="titulo">Calendario · ${MESES[mes]} ${anio}</h2>
    <p class="subtitulo">Convocatorias, ensayos y citas del tercio</p>
    <table class="cal">
      <thead><tr>${cabeceras}</tr></thead>
      <tbody>${filas}</tbody>
    </table>
  `

  imprimir(`Calendario ${MESES[mes]} ${anio}`, cuerpo, 'landscape')
}

// =============================================================
//  PDF DEL LISTADO DE EVENTOS
// =============================================================

export function pdfCalendarioListado(eventos, titulo = 'Listado de convocatorias') {
  if (!eventos?.length) {
    alert('No hay eventos que exportar.')
    return
  }

  const filas = eventos.map((e) => `
    <tr>
      <td style="width:110px"><b>${fechaBonita(e.fecha_iso)}</b></td>
      <td style="width:60px">${escapar(e.hora)}</td>
      <td style="width:170px">${escapar(e.tipo)}</td>
      <td style="width:160px">${escapar(e.lugar)}</td>
      <td>${escapar(e.indicaciones || '—')}</td>
    </tr>
  `).join('')

  const cuerpo = `
    <h2 class="titulo">${escapar(titulo)}</h2>
    <p class="subtitulo">${cuenta(eventos.length, 'convocatoria', 'convocatorias')}</p>
    <table class="lista">
      <thead>
        <tr><th>Día</th><th>Hora</th><th>Motivo</th><th>Lugar</th><th>Indicaciones</th></tr>
      </thead>
      <tbody>${filas}</tbody>
    </table>
  `

  imprimir(titulo, cuerpo, 'landscape')
}

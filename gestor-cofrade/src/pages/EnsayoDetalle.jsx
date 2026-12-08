// =============================================================
//  EDITOR DE UN ENSAYO
//
//   Encuesta (morado)   ·   Turno   ·   Asistencia real (rojo)
//
//  Antes del ensayo se apunta en la encuesta a quien dijo que si y
//  se hace el turno con ellos. Cuando el turno esta listo se guarda
//  como "turno de la encuesta", una copia fija que se puede consultar
//  o recuperar despues.
//
//  El dia del ensayo se pasa lista en la asistencia real. El turno
//  no cambia hasta cerrar el pase: entonces se propone como dejarlo
//  con los que han venido, tocando lo menos posible.
// =============================================================

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  leerEnsayo, archivarEnsayo, reabrirEnsayo, estadoEnsayo, PASE,
  esFormatoAntiguo, comoPersona, anadirPersona, quitarPersona, estaEn, idsDe,
  estadoPase, paseEmpezado as paseEmpezadoDe,
  disponibles, faltan as faltanDe, sinAvisar as sinAvisarDe,
  turnosPorPersona, sacarDelCuadrante, copiaTurnoEncuesta,
} from '../lib/ensayos'
import { hayQueProponer } from '../lib/asistencia'
import { guardarEnsayoSincronizado } from '../lib/sincro'
import {
  generarConAvisos, configPorDefecto, detectarDuplicados, intercambiar, quitarDe, alternarBloqueo, colocarEn,
  anadirHueco, quitarHueco, anadirTurno, quitarTurno, resumen, huecos,
  limpiarTurno, contarLimpieza, ocupantes, alternarBloqueoTurno, leerPos,
  clonar, claveRef,
} from '../lib/cuadrante'
import { completarHuecos } from '../lib/completarHuecos'
import { leerCenso, crearCostalero, normalizar, activos } from '../lib/censo'
import { ensayoAlDia } from '../lib/alDia'
import AvisoCambiosCenso from '../components/AvisoCambiosCenso'

const porId = (censo) => Object.fromEntries(censo.map((c) => [c.id, c]))
import { fechaBonita, diaSemana, leerOpciones } from '../lib/calendario'
import { pdfCuadrante, pdfAsistencia } from '../lib/pdf'
import { ALGORITMOS, ALGORITMO_POR_DEFECTO } from '../lib/constantes'
import {
  corregirHombros, mapaHombros, clavesMalColocadas, resumenHombros,
} from '../lib/hombros'
import { COL } from '../lib/firebase'
import { useEdicionProtegida } from '../lib/useEdicionProtegida'
import { P } from '../lib/roles'
import { useAuth, nombreConComa } from '../context/AuthContext'
import { estadisticasTurno, FLEXION_VARA_CM } from '../lib/estadisticas'
import Trono from '../components/Trono'
import { ModalCompletar } from '../components/PanelCostaleros'
import { LeyendaCalor } from '../components/EstadisticasTurno'
import { AvisoBloqueo, EstadoGuardado } from '../components/AvisoBloqueo'
import ListaEncuesta from '../components/ensayo/ListaEncuesta'
import ListaAsistencia from '../components/ensayo/ListaAsistencia'
import ModalPropuesta from '../components/ensayo/ModalPropuesta'
import {
  ModalGenerar, ModalRellenarHueco, ModalAltaRapida, ModalDatos,
} from '../components/ensayo/Modales'
import { Page, Cargando, Vacio, Alerta, Toast } from '../components/ui'
import Icono from '../components/Icono'

const fechaHora = (iso) => (iso
  ? new Date(iso).toLocaleString('es-ES', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
  : '')

export default function EnsayoDetalle() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { puede, perfil } = useAuth()

  const [ensayo, setEnsayo] = useState(null)
  const [censo, setCenso] = useState([])
  const [cambiosCenso, setCambiosCenso] = useState([])
  const [lugares, setLugares] = useState([])
  const [cargando, setCargando] = useState(true)
  const [toast, setToast] = useState(null)

  const [modalGenerar, setModalGenerar] = useState(false)
  const [modalDatos, setModalDatos] = useState(false)
  const [huecoDestino, setHuecoDestino] = useState(null)   // ref del hueco a rellenar
  const [altaRapida, setAltaRapida] = useState(null)       // { nombre, lista: 'encuesta' | 'asistencia' }
  const [mapaCalor, setMapaCalor] = useState(false)
  const [propuesta, setPropuesta] = useState(null)         // datos para ModalPropuesta
  const [completar, setCompletar] = useState(null)         // { conRepetidores }
  const [viendoEncuesta, setViendoEncuesta] = useState(false)
  const [abiertas, setAbiertas] = useState(null)           // { encuesta, asistencia }

  const avisar = (mensaje, tipo = 'exito') => setToast({ mensaje, tipo })

  // --- Carga ---
  useEffect(() => {
    let vivo = true
    async function cargar() {
      setCargando(true)
      try {
        const [e, c, ops] = await Promise.all([leerEnsayo(id), leerCenso(), leerOpciones()])
        if (!vivo) return
        if (!e) { avisar('Ese ensayo no existe.', 'error'); navigate('/ensayos'); return }
        // Cada persona toma del censo, por su ID, sus datos de ahora.
        // Lo archivado se queda como estaba: es el registro de lo que pasó.
        if (e.estado === 'archivado' || esFormatoAntiguo(e)) {
          setEnsayo(e)
          setCambiosCenso([])
        } else {
          const { datos, cambios } = ensayoAlDia(e, porId(c))
          setEnsayo(datos)
          setCambiosCenso(cambios)
        }
        setCenso(c)
        setLugares(ops.lugares)

        // Antes del ensayo se trabaja con la encuesta; el dia del ensayo,
        // con la asistencia. En pantalla grande, las dos a la vez.
        const ancho = window.innerWidth >= 1600
        const empezado = paseEmpezadoDe(e)
        setAbiertas({ encuesta: ancho || !empezado, asistencia: ancho || empezado })
      } catch (err) {
        console.error(err)
        avisar('No se ha podido cargar el ensayo.', 'error')
      } finally {
        if (vivo) setCargando(false)
      }
    }
    cargar()
    return () => { vivo = false }
  }, [id, navigate])

  // --- Edición protegida: bloqueo, guardado automático y aviso al salir ---
  // Al guardar propagamos fecha/hora/lugar/notas a la cita del calendario
  const guardarEnServidor = useCallback(
    (cambios) => guardarEnsayoSincronizado(id, cambios, ensayo?.evento_id),
    [id, ensayo?.evento_id]
  )

  const antiguo = esFormatoAntiguo(ensayo)
  const censoPorId = useMemo(() => porId(censo), [censo])

  // Si algo llegó en vivo antes que el censo, se pone al día al tenerlo
  useEffect(() => {
    if (!censo.length) return
    setEnsayo((e) => (e && e.estado !== 'archivado' && !esFormatoAntiguo(e) ? ensayoAlDia(e, censoPorId).datos : e))
  }, [censo, censoPorId])

  const {
    soloLectura: bloqueado, bloqueo,
    sinGuardar, guardando, ultimoGuardado,
    cambiar, guardarAhora, forzarEntrada, reintentar,
  } = useEdicionProtegida({
    tipo: 'ensayo',
    id,
    coleccion: COL.ENSAYOS,
    usuario: { uid: perfil?.id, nombre: nombreConComa(perfil) },
    puedeEditar: puede(P.ENSAYOS_EDITAR),
    datos: ensayo,
    setDatos: setEnsayo,
    guardarEnServidor,
    activo: !!ensayo && ensayo.estado !== 'archivado' && !antiguo,
    // Lo que llega en vivo tambien se pone al día con el censo
    preparar: (d) => (d.estado === 'archivado' || esFormatoAntiguo(d) ? d : ensayoAlDia(d, censoPorId).datos),
  })

  const archivado = ensayo?.estado === 'archivado'
  const soloLectura = archivado || bloqueado || antiguo

  const guardar = useCallback(async (cambios, mensaje) => {
    if (cambios) cambiar(cambios)
    const r = await guardarAhora()
    if (r?.ok && mensaje) avisar(mensaje)
    else if (r && !r.ok) avisar('No se ha podido guardar.', 'error')
  }, [cambiar, guardarAhora])

  // Cambios del turno: se guardan solos a los pocos segundos
  const setCuadranteLocal = (nuevo) => cambiar({ cuadrante: nuevo })

  // --- Datos derivados ---
  const encuesta = ensayo?.encuesta || []
  const asistencia = ensayo?.asistencia || []
  const cuadrante = ensayo?.cuadrante || null
  const config = ensayo?.config || configPorDefecto()
  const algoritmo = ensayo?.algoritmo || ALGORITMO_POR_DEFECTO
  const turnoEncuesta = ensayo?.turno_encuesta || null
  const estado = estadoPase(ensayo)
  const paseEmpezado = estado !== PASE.SIN_EMPEZAR
  const paseCerrado = estado === PASE.CERRADO

  // Con quien se hace el turno ahora mismo
  const pool = useMemo(() => (ensayo ? disponibles(ensayo) : []), [ensayo])
  const idsPool = useMemo(() => idsDe(pool), [pool])
  const turnos = useMemo(() => turnosPorPersona(cuadrante), [cuadrante])
  const sinColocar = useMemo(() => pool.filter((p) => !turnos[p.costalero_id]), [pool, turnos])

  const censoActivo = useMemo(() => activos(censo), [censo])

  const { conflictivas, detalle: duplicados } = useMemo(
    () => (cuadrante ? detectarDuplicados(cuadrante) : { conflictivas: new Set(), detalle: [] }),
    [cuadrante]
  )
  const hombros = useMemo(() => (cuadrante ? mapaHombros(cuadrante, censoPorId) : {}), [cuadrante, censoPorId])
  const malHombro = useMemo(
    () => (cuadrante ? clavesMalColocadas(cuadrante, censoPorId) : new Set()),
    [cuadrante, censoPorId]
  )
  const statsHombro = useMemo(
    () => (cuadrante ? resumenHombros(cuadrante, censoPorId) : null),
    [cuadrante, censoPorId]
  )

  // Duplicados y hombros mal, ambos en rojo
  const marcasTodas = useMemo(() => {
    const m = new Map()
    conflictivas.forEach((clave) => m.set(clave, 'DUPLICADO'))
    malHombro.forEach((clave) => m.set(clave, 'DUPLICADO'))
    return m
  }, [conflictivas, malHombro])

  const stats = useMemo(() => (cuadrante ? resumen(cuadrante) : null), [cuadrante])

  // En la consulta del turno de la encuesta, quien falta se ve tachado
  const faltanIds = useMemo(() => idsDe(ensayo ? faltanDe(ensayo) : []), [ensayo])
  const resaltadasEncuesta = useMemo(() => {
    const m = new Map()
    if (!turnoEncuesta || !paseEmpezado) return m
    ocupantes(turnoEncuesta.cuadrante).forEach(({ ref, p }) => {
      if (faltanIds.has(p.costalero_id)) m.set(claveRef(ref), 'falta')
    })
    return m
  }, [turnoEncuesta, paseEmpezado, faltanIds])

  const sePuedeColocar = (idCostalero) =>
    !soloLectura && !!cuadrante && !viendoEncuesta && idsPool.has(idCostalero)

  // =============================================================
  //  ENCUESTA
  // =============================================================

  const anadirAEncuesta = (costalero) => {
    const persona = comoPersona(costalero)
    if (estaEn(encuesta, persona.costalero_id)) return avisar('Ya está en la encuesta.', 'error')
    cambiar({ encuesta: anadirPersona(encuesta, persona) })
    avisar(cuadrante && !paseCerrado
      ? `${persona.nombre} añadido. Está sin colocar: arrástralo al turno o usa «Completar huecos».`
      : `${persona.nombre} añadido a la encuesta.`)
  }

  const quitarDeEncuesta = (p) => {
    const colocado = !paseCerrado && !!turnos[p.costalero_id]
    const texto = colocado
      ? `¿Quitar a ${p.nombre} de la encuesta?\n\nTambién saldrá del turno (Turno ${turnos[p.costalero_id].join(', ')}).`
      : `¿Quitar a ${p.nombre} de la encuesta?`
    if (!confirm(texto)) return
    const cambios = { encuesta: quitarPersona(encuesta, p.costalero_id) }
    if (colocado) cambios.cuadrante = sacarDelCuadrante(cuadrante, p.costalero_id)
    cambiar(cambios)
  }

  // =============================================================
  //  PASE DE LISTA
  // =============================================================

  const empezarPase = () => {
    cambiar({ pase: { estado: PASE.EN_CURSO, cerrado_en: null } })
    setAbiertas((a) => ({ ...a, asistencia: true }))
  }

  // Abre la propuesta si hay algo que cambiar en el turno
  const proponer = (presentes, titulo, intro) => {
    if (!cuadrante || !hayQueProponer(cuadrante, presentes)) return false
    setPropuesta({ titulo, intro, base: cuadrante, presentes })
    return true
  }

  const marcar = (persona, presente) => {
    const sorpresa = !estaEn(encuesta, persona.costalero_id)
    if (!presente && sorpresa
      && !confirm(`${persona.nombre} llegó sin avisar.\n\n¿Quitarlo de la asistencia?`)) return

    const nueva = presente
      ? anadirPersona(asistencia, persona)
      : quitarPersona(asistencia, persona.costalero_id)
    cambiar({ asistencia: nueva })

    // Con el pase cerrado, cada llegada o salida se trata una a una
    if (paseCerrado) {
      const hecho = proponer(
        nueva,
        presente ? `Ha llegado ${persona.nombre}` : `${persona.nombre} ya no está`,
        presente
          ? `${persona.nombre} ha llegado con el pase de lista cerrado. Así podría entrar en el turno.`
          : `${persona.nombre} sale del turno. Así se podría cubrir su sitio.`,
      )
      if (!hecho) avisar(presente ? `${persona.nombre} ha llegado.` : `${persona.nombre} quitado de la asistencia.`)
    }
  }

  const llegaSinAvisar = (costalero) => marcar(comoPersona(costalero), true)

  const cerrarPase = () => {
    const f = faltanDe(ensayo).length
    const s = sinAvisarDe(ensayo).length
    if (!confirm(`¿Cerrar el pase de lista?\n\nHan venido ${asistencia.length}${f ? `, faltan ${f}` : ''}${s ? ` y ${s} sin avisar` : ''}.`)) return

    guardar({ pase: { estado: PASE.CERRADO, cerrado_en: new Date().toISOString() } })
    const hecho = proponer(
      asistencia,
      'Pase de lista cerrado',
      `Han venido ${asistencia.length}${f ? `, faltan ${f}` : ''}${s ? ` y ${s} llegaron sin avisar` : ''}. Así se podría dejar el turno con los que hay.`,
    )
    if (!hecho) avisar(cuadrante ? 'Pase cerrado. El turno no necesita cambios.' : 'Pase cerrado. Ya puedes hacer el turno con los que han venido.')
  }

  const reabrirPase = () => {
    if (!confirm('¿Volver a pasar lista?\n\nEl turno no cambia. Al cerrar de nuevo el pase te propondré los cambios.')) return
    cambiar({ pase: { estado: PASE.EN_CURSO, cerrado_en: null } })
  }

  const aplicarPropuesta = (nuevo, opcion) => {
    const extra = propuesta?.extra || {}
    setPropuesta(null)
    guardar({ cuadrante: nuevo, ...extra }, `${opcion.titulo}: turno actualizado.`)
  }

  // =============================================================
  //  TURNO DE LA ENCUESTA
  // =============================================================

  const guardarTurnoEncuesta = () => {
    if (!cuadrante) return
    if (turnoEncuesta && !confirm(
      `Ya hay un turno de la encuesta guardado (${fechaHora(turnoEncuesta.guardado_en)}).\n\n¿Sustituirlo por el turno actual?`
    )) return
    guardar({ turno_encuesta: copiaTurnoEncuesta(ensayo) }, 'Turno de la encuesta guardado.')
  }

  const volverATurnoEncuesta = () => {
    if (!turnoEncuesta) return
    if (!confirm('¿Volver al turno de la encuesta?\n\nSustituirá al turno actual.')) return
    setViendoEncuesta(false)

    const extra = { config: turnoEncuesta.config, algoritmo: turnoEncuesta.algoritmo }
    const base = clonar(turnoEncuesta.cuadrante)

    if (paseCerrado && hayQueProponer(base, asistencia)) {
      setPropuesta({
        titulo: 'Volver al turno de la encuesta',
        intro: 'Se recupera el turno de la encuesta y se ajusta a los que han venido de verdad.',
        base,
        presentes: asistencia,
        extra,
        textoCancelar: 'Cancelar, seguir con el turno actual',
      })
      return
    }
    guardar({ cuadrante: base, ...extra }, 'Has vuelto al turno de la encuesta.')
  }

  // =============================================================
  //  TURNO
  // =============================================================

  const generar = async ({ numTurnos, config: cfg, algoritmo: alg }) => {
    const { cuadrante: generado, avisos } = generarConAvisos(pool, {
      numTurnos,
      config: cfg,
      algoritmo: alg,
      cuadranteAnterior: cuadrante,   // respeta los bloqueos
      censoPorId,
      rellenarConAnterior: true,      // si falta gente, entran repetidores
    })
    const rh = corregirHombros(generado, censoPorId)
    setModalGenerar(false)

    const partes = []
    const repetidores = ocupantes(rh.cuadrante).filter((x) => x.p.repetidor).length
    if (repetidores) partes.push(`${repetidores} repetidor(es)`)
    if (avisos.length) partes.push(`faltan ${avisos.reduce((n, a) => n + a.faltan, 0)} por cubrir`)
    if (rh.corregidos) partes.push(`${rh.corregidos} hombro(s) corregidos`)
    if (rh.sinResolver.length) partes.push(`${rh.sinResolver.length} hombro(s) sin resolver`)

    await guardar(
      { cuadrante: rh.cuadrante, config: cfg, algoritmo: alg },
      `Turno generado con el ${ALGORITMOS[alg].nombre}${partes.length ? ` · ${partes.join(' · ')}` : ''}.`
    )
  }

  const conResultado = (r) => {
    if (r.error) return avisar(r.error, 'error')
    setCuadranteLocal(r.cuadrante)
  }

  const opIntercambiar = (a, b) => conResultado(intercambiar(cuadrante, a, b))
  const opQuitar = (ref) => conResultado(quitarDe(cuadrante, ref))
  const opBloquear = (ref) => conResultado(alternarBloqueo(cuadrante, ref))
  const opAnadirHueco = (t, vara, seccion) => setCuadranteLocal(anadirHueco(cuadrante, t, vara, seccion))
  const opQuitarHueco = (t, vara, seccion) => conResultado(quitarHueco(cuadrante, t, vara, seccion))
  const opAnadirTurno = () => setCuadranteLocal(anadirTurno(cuadrante, config))
  const opQuitarTurno = () => conResultado(quitarTurno(cuadrante))

  // Coloca a alguien en un puesto. Si venia del censo y no estaba en
  // la lista con la que se trabaja, se apunta tambien a esa lista.
  const colocar = (persona, ref, { preguntar = true } = {}) => {
    if (!cuadrante) return
    const actual = leerPos(cuadrante, ref)
    if (actual?.costalero_id === persona.costalero_id) return
    if (actual?.bloqueado) return avisar('Esa posición está bloqueada.', 'error')

    const enEsteTurno = ocupantes(cuadrante).some(
      (x) => x.ref.t === ref.t && x.p.costalero_id === persona.costalero_id
    )
    if (enEsteTurno) return avisar(`${persona.nombre} ya está en este turno.`, 'error')
    if (preguntar && actual && !confirm(`¿Sustituir a ${actual.nombre} por ${persona.nombre}?`)) return

    const otros = turnos[persona.costalero_id] || []
    const r = colocarEn(cuadrante, ref, otros.length ? { ...persona, repetidor: true } : persona)
    if (r.error) return avisar(r.error, 'error')

    const cambios = { cuadrante: r.cuadrante }
    if (!idsPool.has(persona.costalero_id)) {
      if (paseCerrado) cambios.asistencia = anadirPersona(asistencia, persona)
      else cambios.encuesta = anadirPersona(encuesta, persona)
    }
    cambiar(cambios)
    if (otros.length) avisar(`${persona.nombre} ya estaba en Turno ${otros.join(', ')}: entra como repetidor.`, 'info')
  }

  const opSoltarCostalero = (idCostalero, ref) => {
    const persona = pool.find((p) => p.costalero_id === idCostalero)
    if (persona) colocar(persona, ref)
  }

  const opElegirParaHueco = (elegido) => {
    const ref = huecoDestino
    setHuecoDestino(null)
    const c = censoPorId[elegido.costalero_id]
    colocar(c ? comoPersona(c) : elegido, ref, { preguntar: false })
  }

  const opRevisarHombros = () => {
    if (!cuadrante) return
    const r = corregirHombros(cuadrante, censoPorId)
    if (!r.corregidos && !r.sinResolver.length) return avisar('Todos los costaleros llevan el hombro correcto.')
    if (r.corregidos) setCuadranteLocal(r.cuadrante)
    const partes = []
    if (r.corregidos) partes.push(`${r.corregidos} corregido(s)`)
    if (r.sinResolver.length) partes.push(`${r.sinResolver.length} sin resolver`)
    avisar(`Hombros: ${partes.join(' · ')}.`, r.sinResolver.length ? 'error' : 'exito')
  }

  const opLimpiarTurno = (t) => {
    const { quitables, bloqueados } = contarLimpieza(cuadrante, t)
    if (!quitables) {
      return avisar(
        bloqueados ? 'Todas las posiciones ocupadas de ese turno están bloqueadas.' : 'Ese turno ya está vacío.',
        'error'
      )
    }
    const texto = `¿Vaciar el Turno ${cuadrante[t].id}?\n\nSe quitarán ${quitables} costalero(s).`
      + (bloqueados ? `\n${bloqueados} bloqueado(s) se mantendrán.` : '')
    if (!confirm(texto)) return
    const r = limpiarTurno(cuadrante, t)
    setCuadranteLocal(r.cuadrante)
    avisar(`Turno ${cuadrante[t].id} vaciado: ${r.quitados} quitado(s)${r.conservados ? `, ${r.conservados} conservado(s)` : ''}.`)
  }

  // --- Completar huecos con los que no tienen puesto ---
  const vistaCompletar = useMemo(() => {
    if (!completar || !cuadrante) return null
    const vistos = new Set()
    const repetidores = completar.conRepetidores
      ? ocupantes(cuadrante)
        .map((x) => x.p)
        .filter((p) => p.costalero_id && !p.repetidor)
        .filter((p) => censoPorId[p.costalero_id]?.puede_repetir !== false)
        .filter((p) => !vistos.has(p.costalero_id) && vistos.add(p.costalero_id))
      : []
    return completarHuecos(cuadrante, sinColocar, { censoPorId, repetidores })
  }, [completar, cuadrante, sinColocar, censoPorId])

  // =============================================================
  //  ALTA RAPIDA AL CENSO
  // =============================================================

  const crearYApuntar = async (datos) => {
    const destino = altaRapida?.lista
    try {
      const nuevoId = await crearCostalero(datos)
      const costalero = { id: nuevoId, ...datos }
      setCenso((c) => [...c, costalero].sort((a, b) =>
        normalizar(a.nombre).localeCompare(normalizar(b.nombre))
      ))
      setAltaRapida(null)
      if (destino === 'asistencia') llegaSinAvisar(costalero)
      else anadirAEncuesta(costalero)
    } catch (e) {
      console.error(e)
      avisar('No se ha podido crear el costalero.', 'error')
    }
  }

  // =============================================================
  //  ESTADO
  // =============================================================

  const cambiarEstado = async () => {
    if (archivado) {
      if (!confirm('¿Reabrir este ensayo para seguir editándolo?')) return
      await reabrirEnsayo(id)
      // Vuelve al trabajo: se pone al día con el censo de ahora
      const { datos, cambios } = ensayoAlDia({ ...ensayo, estado: 'abierto' }, censoPorId)
      setEnsayo(datos)
      setCambiosCenso(cambios)
      avisar('Ensayo reabierto.')
    } else {
      if (sinGuardar && !confirm('Tienes cambios sin guardar que se perderán.\n\n¿Archivar de todas formas?')) return
      if (!confirm('¿Archivar este ensayo?\n\nQuedará guardado y podrás reabrirlo cuando quieras.')) return
      await archivarEnsayo(id)
      setEnsayo((e) => ({ ...e, estado: 'archivado' }))
      avisar('Ensayo archivado.')
    }
  }

  // =============================================================
  //  RENDER
  // =============================================================

  if (cargando) return <Page><Cargando texto="Cargando ensayo…" /></Page>
  if (!ensayo || !abiertas) return null

  const est = estadoEnsayo(ensayo)
  const faltanPlazas = cuadrante ? stats.libres : 0
  const origen = paseCerrado ? 'los que han venido' : 'los de la encuesta'
  const alternar = (lista) => setAbiertas((a) => ({ ...a, [lista]: !a[lista] }))

  return (
    <Page>
      {/* ---------- CABECERA ---------- */}
      <div className="flex items-start justify-between gap-4 mb-5 flex-wrap">
        <div className="min-w-0">
          <Link to="/ensayos" className="text-sm text-slate-500 hover:text-morado mb-1 inline-flex items-center gap-1">
            <Icono i="tabler:arrow-left" /> Volver a ensayos
          </Link>
          <h1 className="font-serif text-2xl font-bold text-morado flex items-center gap-3 flex-wrap">
            <Icono i="tabler:clipboard-list" /> Ensayo del {fechaBonita(ensayo.fecha_iso)}
            <span className={`chip ${est.chip}`}>{est.nombre}</span>
          </h1>
          <p className="text-slate-500 text-sm mt-1 flex items-center gap-3 flex-wrap">
            <span className="inline-flex items-center gap-1.5">
              <Icono i="tabler:clock" /> {diaSemana(ensayo.fecha_iso)} · {ensayo.hora}
            </span>
            <span className="inline-flex items-center gap-1.5"><Icono i="tabler:map-pin" /> {ensayo.lugar}</span>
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
          {ensayo.evento_id && (
            <Link to="/calendario" className="text-xs text-slate-500 hover:text-morado mt-1 inline-flex items-center gap-1">
              <Icono i="tabler:link" /> Unido a una convocatoria del calendario
            </Link>
          )}
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <EstadoGuardado
            sinGuardar={sinGuardar}
            guardando={guardando}
            ultimoGuardado={ultimoGuardado}
            onGuardar={() => guardar(null, 'Cambios guardados.')}
          />
          <button onClick={() => pdfCuadrante(ensayo, cuadrante, 'Turno real')} className="btn-ghost text-xs" disabled={!cuadrante}>
            <Icono i="tabler:file-type-pdf" /> PDF turno
          </button>
          {turnoEncuesta && (
            <button onClick={() => pdfCuadrante(ensayo, turnoEncuesta.cuadrante, 'Turno de la encuesta')} className="btn-ghost text-xs">
              <Icono i="tabler:file-type-pdf" /> PDF encuesta
            </button>
          )}
          <button
            onClick={() => pdfAsistencia(ensayo, { encuesta, asistencia, paseEmpezado })}
            className="btn-ghost text-xs"
          >
            <Icono i="tabler:file-type-pdf" /> PDF asistencia
          </button>
          {puede(P.ENSAYOS_EDITAR) && !antiguo && (
            <button onClick={cambiarEstado} className="btn-ghost text-xs">
              {archivado ? <><Icono i="tabler:lock-open" /> Reabrir</> : <><Icono i="tabler:archive" /> Archivar</>}
            </button>
          )}
        </div>
      </div>

      <AvisoBloqueo
        bloqueo={bloqueo}
        onForzar={async () => {
          const r = await forzarEntrada()
          avisar(r.ok ? 'Has tomado el control de la edición.' : 'No se ha podido.', r.ok ? 'exito' : 'error')
        }}
        onReintentar={async () => {
          const r = await reintentar()
          if (r.ok) avisar('Ya puedes editarlo.')
        }}
      />

      {/* ---------- AVISOS ---------- */}
      <div className="space-y-3 mb-5 empty:hidden">
        {antiguo && (
          <Alerta tipo="aviso">
            Este ensayo es del <b>formato antiguo</b>, de antes de separar la encuesta y la asistencia.
            Se puede ver, pero no editar. Bórralo desde la lista de ensayos y créalo de nuevo.
          </Alerta>
        )}
        {archivado && (
          <Alerta tipo="aviso">
            Este ensayo está <b>archivado</b> y no se puede modificar. Pulsa «Reabrir» si necesitas seguir trabajando en él.
          </Alerta>
        )}
        {!archivado && !antiguo && (
          <AvisoCambiosCenso
            cambios={cambiosCenso}
            soloLectura={soloLectura}
            // Guarda la copia ya al día para no volver a avisar de lo mismo
            onEntendido={() => cambiar({
              encuesta: ensayo.encuesta || [],
              asistencia: ensayo.asistencia || [],
              cuadrante: ensayo.cuadrante || null,
              turno_encuesta: ensayo.turno_encuesta || null,
            })}
          />
        )}
        {ensayo.notas && <Alerta tipo="info">{ensayo.notas}</Alerta>}
        {duplicados.length > 0 && (
          <Alerta tipo="error">
            <b>Hay {duplicados.length} costalero(s) duplicados en el mismo turno:</b>
            <ul className="mt-1.5 space-y-0.5">
              {duplicados.map((d, i) => (
                <li key={i}>{d.nombre} aparece {d.veces} veces en el Turno {d.turno}</li>
              ))}
            </ul>
          </Alerta>
        )}
      </div>

      {/* ---------- CUERPO: encuesta · turno · asistencia ---------- */}
      <div className="flex flex-col md:flex-row gap-4 items-stretch md:items-start">
        <ListaEncuesta
          ensayo={ensayo}
          censo={censo}
          censoPorId={censoPorId}
          turnos={turnos}
          paseEmpezado={paseEmpezado}
          sePuedeColocar={sePuedeColocar}
          editable={!soloLectura}
          abierto={abiertas.encuesta}
          onAlternar={() => alternar('encuesta')}
          onAnadir={anadirAEncuesta}
          onNoExiste={(nombre) => setAltaRapida({ nombre, lista: 'encuesta' })}
          onQuitar={quitarDeEncuesta}
        />

        <main className="flex-1 min-w-0 max-md:order-last space-y-4">
          {/* ---- Turno de la encuesta ---- */}
          <BarraTurnoEncuesta
            turnoEncuesta={turnoEncuesta}
            hayCuadrante={!!cuadrante}
            viendo={viendoEncuesta}
            soloLectura={soloLectura}
            onGuardar={guardarTurnoEncuesta}
            onConsultar={() => setViendoEncuesta((v) => !v)}
            onVolver={volverATurnoEncuesta}
          />

          {viendoEncuesta && turnoEncuesta ? (
            <ConsultaTurnoEncuesta
              turnoEncuesta={turnoEncuesta}
              censoPorId={censoPorId}
              resaltadas={resaltadasEncuesta}
              faltan={paseEmpezado ? faltanIds.size : null}
              mapaCalor={mapaCalor}
              onMapaCalor={() => setMapaCalor((m) => !m)}
              onCerrar={() => setViendoEncuesta(false)}
            />
          ) : !cuadrante ? (
            <div className="card">
              <Vacio
                icono="tabler:users-group"
                titulo="Todavía no hay turno"
                texto={pool.length === 0
                  ? (paseCerrado
                    ? 'Marca en la asistencia real a los que han venido para poder hacer el turno.'
                    : 'Apunta en la encuesta a quienes respondieron que sí vendrían.')
                  : `Genera el turno automáticamente con ${origen} (${pool.length}) y luego ajústalo a mano.`}
              >
                {!soloLectura && pool.length > 0 && (
                  <button onClick={() => setModalGenerar(true)} className="btn-oro">
                    <Icono i="tabler:wand" /> Generar turnos
                  </button>
                )}
              </Vacio>
            </div>
          ) : (
            <>
              {/* ---- Barra de control ---- */}
              <div className="card p-3 flex items-center justify-between flex-wrap gap-3">
                <div className="flex items-center gap-2 text-sm flex-wrap">
                  <span className="chip bg-morado/10 text-morado">
                    {stats.turnos} turno{stats.turnos === 1 ? '' : 's'}
                  </span>
                  <span className="text-slate-500">{stats.ocupadas}/{stats.plazas} plazas</span>
                  <span className={`chip ${paseCerrado ? 'bg-rojo/10 text-rojo' : 'bg-morado/10 text-morado'}`}>
                    Con {origen}
                  </span>
                  {sinColocar.length > 0 && (
                    <span className="chip bg-amber-100 text-amber-800">{sinColocar.length} sin colocar</span>
                  )}
                  {stats.bloqueadas > 0 && (
                    <span className="chip bg-morado/10 text-morado"><Icono i="tabler:lock" /> {stats.bloqueadas}</span>
                  )}
                  {statsHombro?.mal > 0 && (
                    <span className="chip bg-red-100 text-red-700 animate-pulse-fast">
                      <Icono i="tabler:alert-triangle" /> {statsHombro.mal} hombro(s) mal
                    </span>
                  )}
                </div>

                <div className="flex gap-2 flex-wrap">
                  <button
                    onClick={() => setMapaCalor((m) => !m)}
                    className={mapaCalor ? 'btn-oro text-xs' : 'btn-ghost text-xs'}
                    title="Colorea a cada costalero según los kilos que soporta"
                  >
                    {mapaCalor ? <><Icono i="tabler:flame" /> Mapa de peso: ON</> : <><Icono i="tabler:flame-off" /> Mapa de peso</>}
                  </button>
                  {!soloLectura && (
                    <>
                      <button onClick={opRevisarHombros} className="btn-ghost text-xs">
                        <Icono i="tabler:barbell" /> Comprobar hombros
                      </button>
                      <button
                        onClick={() => setCompletar({ conRepetidores: false })}
                        disabled={huecos(cuadrante).length === 0}
                        className="btn-ghost text-xs"
                        title={huecos(cuadrante).length ? 'Mete en los huecos a los que no tienen puesto' : 'No hay huecos libres'}
                      >
                        <Icono i="tabler:layout-grid-add" /> Completar huecos
                      </button>
                      <button onClick={opAnadirTurno} className="btn-ghost text-xs">
                        <Icono i="tabler:plus" /> Turno
                      </button>
                      <button onClick={opQuitarTurno} className="btn-ghost text-xs">
                        <Icono i="tabler:minus" /> Turno
                      </button>
                      <button onClick={() => setModalGenerar(true)} className="btn-morado text-xs" disabled={!pool.length}>
                        <Icono i="tabler:refresh" /> Regenerar
                      </button>
                    </>
                  )}
                </div>
              </div>

              {faltanPlazas > 0 && (
                <Alerta tipo="aviso">
                  Faltan <b>{faltanPlazas} costalero(s)</b> para completar todas las posiciones
                  {sinColocar.length > 0 && ` · hay ${sinColocar.length} sin colocar`}.
                </Alerta>
              )}

              {mapaCalor && (
                <div className="card p-3">
                  <LeyendaCalor stats={estadisticasTurno(cuadrante[0], 'trono')} />
                  <p className="text-xs text-slate-500 mt-2">
                    La vara flexiona unos {FLEXION_VARA_CM} cm. Quien esté por debajo de esa
                    diferencia respecto al más alto de su vara no llega a tocarla.
                  </p>
                </div>
              )}

              <Trono
                cuadrante={cuadrante}
                conflictivas={marcasTodas}
                hombros={hombros}
                censoPorId={censoPorId}
                soloLectura={soloLectura}
                mapaCalor={mapaCalor}
                onIntercambiar={opIntercambiar}
                onQuitar={opQuitar}
                onBloquear={opBloquear}
                onPedirCostalero={setHuecoDestino}
                onAnadirHueco={opAnadirHueco}
                onQuitarHueco={opQuitarHueco}
                onLimpiarTurno={opLimpiarTurno}
                onBloquearTurno={(t) => setCuadranteLocal(alternarBloqueoTurno(cuadrante, t).cuadrante)}
                onSoltarCostalero={opSoltarCostalero}
              />
            </>
          )}
        </main>

        <ListaAsistencia
          ensayo={ensayo}
          censo={censo}
          censoPorId={censoPorId}
          turnos={turnos}
          sePuedeColocar={sePuedeColocar}
          editable={!soloLectura}
          abierto={abiertas.asistencia}
          onAlternar={() => alternar('asistencia')}
          onEmpezar={empezarPase}
          onMarcar={marcar}
          onSinAvisar={llegaSinAvisar}
          onNoExiste={(nombre) => setAltaRapida({ nombre, lista: 'asistencia' })}
          onCerrarPase={cerrarPase}
          onReabrirPase={reabrirPase}
        />
      </div>

      {/* ---------- MODALES ---------- */}

      <ModalPropuesta
        datos={propuesta}
        config={config}
        algoritmo={algoritmo}
        censoPorId={censoPorId}
        onCerrar={() => setPropuesta(null)}
        onAplicar={aplicarPropuesta}
      />

      <ModalCompletar
        resultado={vistaCompletar}
        cuadrante={vistaCompletar?.cuadrante}
        nombrePieza="Trono"
        extra={(
          <label className="flex items-center gap-2 text-sm text-slate-600 cursor-pointer">
            <input
              type="checkbox"
              className="w-4 h-4 accent-morado"
              checked={!!completar?.conRepetidores}
              onChange={(e) => setCompletar({ conRepetidores: e.target.checked })}
            />
            Usar también repetidores si no hay gente suficiente
          </label>
        )}
        onCerrar={() => setCompletar(null)}
        onAplicar={() => {
          setCuadranteLocal(vistaCompletar.cuadrante)
          avisar(`${vistaCompletar.colocados.length} costalero(s) colocados.`)
          setCompletar(null)
        }}
      />

      <ModalGenerar
        abierto={modalGenerar}
        numAsistentes={pool.length}
        origen={origen}
        configActual={config}
        turnosActuales={cuadrante?.length}
        algoritmoActual={algoritmo}
        hayBloqueos={stats?.bloqueadas > 0}
        onCerrar={() => setModalGenerar(false)}
        onGenerar={generar}
      />

      <ModalDatos
        abierto={modalDatos}
        ensayo={ensayo}
        lugares={lugares}
        onCerrar={() => setModalDatos(false)}
        onGuardar={async (d) => { await guardar(d, 'Datos actualizados.'); setModalDatos(false) }}
      />

      <ModalRellenarHueco
        hueco={huecoDestino}
        candidatos={sinColocar}
        censo={censoActivo}
        onCerrar={() => setHuecoDestino(null)}
        onElegir={opElegirParaHueco}
      />

      <ModalAltaRapida
        nombre={altaRapida?.nombre}
        onCerrar={() => setAltaRapida(null)}
        onCrear={crearYApuntar}
      />

      <Toast mensaje={toast?.mensaje} tipo={toast?.tipo} onCerrar={() => setToast(null)} />
    </Page>
  )
}

// =============================================================
//  BARRA DEL TURNO DE LA ENCUESTA
// =============================================================

function BarraTurnoEncuesta({ turnoEncuesta, hayCuadrante, viendo, soloLectura, onGuardar, onConsultar, onVolver }) {
  return (
    <div className="card p-3 border-morado/20 bg-morado/[0.03] flex items-center justify-between gap-3 flex-wrap">
      <div className="flex items-center gap-2.5 min-w-0">
        <span className="w-9 h-9 rounded-lg bg-morado/10 text-morado flex items-center justify-center shrink-0">
          <Icono i="tabler:bookmark" className="text-lg" />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-morado">Turno de la encuesta</p>
          <p className="text-xs text-slate-500">
            {turnoEncuesta
              ? `Guardado el ${fechaHora(turnoEncuesta.guardado_en)}. Es fijo: solo se consulta o se recupera.`
              : 'Cuando el turno esté listo, guárdalo para poder consultarlo o recuperarlo el día del ensayo.'}
          </p>
        </div>
      </div>
      <div className="flex gap-2 flex-wrap">
        {turnoEncuesta && (
          <button onClick={onConsultar} className={viendo ? 'btn-morado text-xs' : 'btn-ghost text-xs'}>
            <Icono i={viendo ? 'tabler:eye-off' : 'tabler:eye'} /> {viendo ? 'Dejar de consultar' : 'Consultar'}
          </button>
        )}
        {turnoEncuesta && !soloLectura && (
          <button onClick={onVolver} className="btn-ghost text-xs">
            <Icono i="tabler:arrow-back-up" /> Volver a este turno
          </button>
        )}
        {!soloLectura && (
          <button onClick={onGuardar} disabled={!hayCuadrante || viendo} className="btn-ghost text-xs">
            <Icono i="tabler:device-floppy" /> {turnoEncuesta ? 'Guardar de nuevo' : 'Guardar como turno de la encuesta'}
          </button>
        )}
      </div>
    </div>
  )
}

// =============================================================
//  CONSULTA DEL TURNO DE LA ENCUESTA (solo lectura)
// =============================================================

function ConsultaTurnoEncuesta({ turnoEncuesta, censoPorId, resaltadas, faltan, mapaCalor, onMapaCalor, onCerrar }) {
  return (
    <>
      <div className="card p-3 border-morado bg-morado text-white flex items-center justify-between gap-3 flex-wrap">
        <p className="text-sm flex items-center gap-2">
          <Icono i="tabler:eye" className="text-lg text-oro" />
          <span>
            Estás <b>consultando</b> el turno de la encuesta. No cambia nada.
            {faltan !== null && <> {faltan ? <>Tachados, los <b>{faltan}</b> que faltan.</> : 'Han venido todos.'}</>}
          </span>
        </p>
        <div className="flex gap-2">
          <button
            onClick={onMapaCalor}
            className={`btn text-xs ${mapaCalor ? 'bg-oro text-morado-dark' : 'bg-white/10 text-white hover:bg-white/20'}`}
          >
            <Icono i={mapaCalor ? 'tabler:flame' : 'tabler:flame-off'} /> Mapa de peso
          </button>
          <button onClick={onCerrar} className="btn text-xs bg-white text-morado hover:bg-oro-light">
            <Icono i="tabler:x" /> Volver al turno real
          </button>
        </div>
      </div>
      <Trono
        cuadrante={turnoEncuesta.cuadrante}
        censoPorId={censoPorId}
        hombros={mapaHombros(turnoEncuesta.cuadrante, censoPorId)}
        soloLectura
        mapaCalor={mapaCalor}
        resaltadas={resaltadas}
      />
    </>
  )
}

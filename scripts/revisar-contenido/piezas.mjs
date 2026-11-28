/**
 * Convierte los JSON de contenido en «piezas»: lo que VE el niño, aparte de la clave.
 * Ver la skill `revisar-contenido`.
 *
 * La separación es por lista blanca: de cada tipo se copia a `ver` solo lo que su
 * componente enseña antes de contestar. Un campo nuevo no se cuela solo, y un tipo
 * nuevo sale como «sin extractor» en vez de darse por revisado.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { esRespuestaCorrecta, seleccionOM, valorDeOpcion } from '../../chuy-react-app/src/utils/calificar.js'

export const REPO = fileURLToPath(new URL('../../', import.meta.url))

/** Estos se revisan con `cuentas.mjs`, no a ciegas. */
export const POR_CODIGO = [
  'criptoaritmetica', 'area-constructor','numberblocks-constructor', 'angulo-explorer',
  'fraccion-explorer', 'fraccion-operaciones', 'kakooma', 'identifica-nota', 'word-scramble',
  'arma-la-palabra', 'letra-quiz',
  // Peques
  'cual-es-diferente', 'relaciona-sombras', 'contar', 'que-sigue', 'tamanos', 'mas-menos', 'formas',
]
/** No tienen una respuesta que pueda estar mal. */
const SIN_CLAVE = [
  'colorear', 'dibujo-libre', 'dibujo-guiado', 'mezclador-colores', 'piano-prompter', 'lienzo-dibujo',
  'palabra-del-dia', 'listen-and-type', 'abecedario', 'silabas', 'pinta-bandera', 'tap-and-celebrate',
]
/** Tienen clave, pero ni el código ni la hoja ciega la alcanzan. */
const A_MANO = {
  'navegacion-mapa': 'la ruta la comprueba el validador de la materia',
  'sistema-solar': 'reto dentro de la escena 3D: jugarlo',
}
const MATERIAS_CON_DATOS = ['_geografia', '_ciencias', '_piano']

/** Cuenta con + − × ÷ y paréntesis; null si trae otra cosa. */
export function calcular(texto) {
  const cuenta = String(texto)
    .replace(/[=¿?\s]|_+/g, '')
    .replace(/[×·]|(?<=[\d)])x(?=[\d(])/gi, '*')
    .replace(/÷|:/g, '/')
    .replace(/[−–]/g, '-')
  if (!/^[\d+\-*/().]+$/.test(cuenta)) return null
  try { return Function(`"use strict"; return (${cuenta})`)() } catch { return null }
}

export function archivos(rutas) {
  const lista = []
  const visitar = (ruta, directa) => {
    const nombre = path.basename(ruta)
    if (fs.statSync(ruta).isDirectory()) {
      if (nombre !== 'docs') for (const n of fs.readdirSync(ruta).sort()) visitar(path.join(ruta, n), false)
    } else if (nombre.endsWith('.json') && (directa || nombre === '_lote-peques.json' // en Peques el lote es la única fuente
      || (!nombre.startsWith('_') && nombre !== 'manifest.json'))) {
      lista.push(ruta)
    }
  }
  for (const r of rutas) visitar(path.resolve(r), true)
  return [...new Set(lista)]
}

/** Cada misión (o problema) de cada documento de los archivos dados. */
export function* misiones(rutas) {
  for (const ruta of archivos(rutas)) {
    const archivo = path.relative(REPO, ruta).replaceAll('\\', '/')
    const json = JSON.parse(fs.readFileSync(ruta, 'utf8'))
    for (const doc of Array.isArray(json) ? json : [json]) {
      const lista = doc.misiones || doc.problemas || (doc.mision ? [doc.mision] : doc.tipo ? [doc] : [])
      for (const [i, m] of lista.entries()) {
        const tipo = m.tipo || doc.tipo
        yield { archivo, doc, m, tipo, donde: `${archivo} · ${m.id || `misión ${i + 1}`}` }
      }
    }
  }
}

/** Texto visible de un trozo con HTML; los dibujos que traiga pasan a `figuras`. */
function plano(valor, figuras) {
  return String(valor ?? '')
    .replace(/<svg[\s\S]*?<\/svg>/gi, svg => `[figura ${figuras.push({ svg })}]`)
    .replace(/<img[^>]*?src=["']([^"']+)["'][^>]*>/gi, (_, url) => `[figura ${figuras.push({ url })}]`)
    .replace(/<br\s*\/?>/gi, ' / ')
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}
// data:image = SVG de las lecturas de mate (mini-story usa <img src>, no SVG en línea)
const esDibujo = v => typeof v === 'string' && /^\s*(<svg|https?:\/\/|\/|data:image\/)/i.test(v)
const dibujo = v => (/^\s*<svg/i.test(v) ? { svg: v } : { url: v })
const bandera = codigo => `https://flagcdn.com/w320/${codigo}.png`
/** Orden revuelto pero siempre igual (la hoja se puede regenerar). */
const revuelto = lista => lista
  .map((x, i) => ({ x, i, peso: [...String(i + 7 + JSON.stringify(x))].reduce((a, c) => (a * 31 + c.codePointAt(0)) % 100003, 7) }))
  .sort((a, b) => a.peso - b.peso)

function indiceCorrecto(m, opciones) {
  const om = { ...m, opciones, tipo: 'opcion-multiple' }
  const aciertos = opciones.map((o, i) => (esRespuestaCorrecta(om, seleccionOM(om, o, i)) ? i : -1)).filter(i => i >= 0)
  return aciertos.length === 1 ? aciertos[0] : null
}

/**
 * Preguntas de una misión. Devuelve [] si no aplica y null si el tipo no se conoce.
 * Cada pregunta: { contexto[], pregunta, opciones?, figuras[], responde, clave, revueltas }
 * `revueltas` = el juego ya cambia el orden de las opciones al niño.
 */
export function preguntasDe(m, tipo) {
  if (SIN_CLAVE.includes(tipo) || tipo in A_MANO) return []
  const salida = []
  const nueva = (datos) => {
    const p = { contexto: [], figuras: [], opciones: null, revueltas: false, ...datos }
    for (const t of [m.titulo, m.instruccion].reverse()) if (t) p.contexto.unshift(plano(t, p.figuras))
    p.contexto = p.contexto.map(c => plano(c, p.figuras))
    p.pregunta = plano(p.pregunta, p.figuras)
    if (p.opciones) {
      p.opciones = p.opciones.map(o => {
        if (esDibujo(o)) return `[figura ${p.figuras.push(dibujo(o))}]`
        return plano(typeof o === 'object' ? (o.texto ?? o.label ?? o.palabra ?? o.valor) : o, p.figuras)
      })
    }
    salida.push(p)
    return p
  }
  const conImagen = (p, ...valores) => {
    for (const v of valores) {
      if (!v) continue
      if (esDibujo(v)) p.figuras.push(dibujo(v))
      else p.contexto.push(String(v))
    }
  }
  const retos = m.retos || []
  const ejercicios = m.ejercicios || [m]

  switch (tipo) {
    case 'operaciones':
      // Las cuentas las revisa cuentas.mjs; los problemas con texto hay que razonarlos.
      // El componente enseña además el dibujo (`imagen`), la unidad junto al campo y las
      // tablas del enunciado (precios): una tabla aplanada se vuelve «FrutaPrecioMango$17».
      for (const e of ejercicios.filter(e => calcular(e.pregunta) === null)) {
        const pregunta = String(e.pregunta)
          .replace(/<\/t[hd]>/gi, ' | ').replace(/<tr>/gi, '\n| ').replace(/<\/tr>/gi, '')
        const unidad = e.unidad || m.unidad
        const p = nueva({
          pregunta: unidad ? `${pregunta}\n(Junto al espacio de la respuesta dice: ${unidad})` : pregunta,
          responde: 'texto', clave: e.respuesta,
        })
        conImagen(p, e.imagen || m.imagen)
      }
      break
    case 'opcion-multiple': {
      const opciones = m.opciones || m.opciones_finales || []
      const p = nueva({ pregunta: m.pregunta, opciones, responde: 'indice', clave: indiceCorrecto(m, opciones) })
      conImagen(p, m.imagen, m.imagen_url)
      break
    }
    case 'secuencia':
      for (const e of ejercicios) {
        const base = { pregunta: `¿Qué va en el «?»: ${e.elementos.join('  ')}` }
        if (e.opciones) nueva({ ...base, opciones: e.opciones, responde: 'indice', clave: e.opciones.map(String).indexOf(String(e.respuesta)) })
        else nueva({ ...base, responde: 'texto', clave: e.respuesta })
      }
      break
    case 'conteo-figuras':
      for (const e of ejercicios) {
        const p = nueva({ pregunta: e.pregunta, responde: 'texto', clave: e.respuesta })
        conImagen(p, e.figura_svg, e.imagen_url)
      }
      break
    case 'desarrollo-cubos':
      if (m.datos_cubo) {
        const caras = m.datos_cubo.caras
        const rejilla = caras.map(c => `fila ${c.fila}, columna ${c.columna}: ${c.contenido || c.id}`)
        nueva({
          contexto: [`Plano del cubo (cuadros pegados por sus lados): ${rejilla.join(' | ')}`],
          pregunta: m.pregunta, opciones: caras.map(c => c.contenido || c.id),
          responde: 'indice', clave: caras.findIndex(c => c.id === String(m.respuesta)),
        })
      } else {
        for (const e of m.ejercicios) {
          const p = nueva({ pregunta: m.pregunta || [m.titulo_plano, m.titulo_opciones].filter(Boolean).join(' / '), responde: 'indice', clave: Number(e.respuesta) })
          if (e.plano_svg) conImagen(p, e.plano_svg)
          p.opciones = e.opciones_svg.map(svg => `[figura ${p.figuras.push({ svg })}]`)
        }
      }
      break
    case 'tabla-doble-entrada':
      nueva({
        contexto: [...(m.pistas || []), `Filas: ${(m.encabezados_fila || []).join(', ')}. Columnas: ${(m.encabezados_columna || []).join(', ')}.`],
        pregunta: m.pregunta_final, opciones: m.opciones_finales, responde: 'indice',
        clave: (m.opciones_finales || []).map(String).indexOf(String(m.respuesta_final)),
      })
      break
    case 'balanza-logica': {
      const c = m.configuracion_balanza
      const lado = l => l.map(x => `${x.cantidad}× ${x.icono}${x.valor_visible ? ` (marcado «${x.valor_visible}»)` : ''}`).join(' + ')
      nueva({
        contexto: [`Balanza en equilibrio. Izquierda: ${lado(c.lado_izquierdo)}. Derecha: ${lado(c.lado_derecho)}.`],
        pregunta: m.pregunta, responde: 'texto', clave: m.respuesta,
      })
      break
    }
    case 'fraccion-operaciones':
      for (const r of retos.filter(r => r.tipo === 'verbal')) {
        nueva({ pregunta: r.historia, responde: 'texto', clave: [].concat(r.resultado).join('/') })
      }
      break
    case 'true-or-false':
      for (const r of retos) {
        const p = nueva({ pregunta: r.oracion, responde: 'bool', clave: r.correcto })
        if (r.traduccion) p.contexto.push(r.traduccion)
        conImagen(p, r.imagen_url)
      }
      break
    case 'fill-the-gap':
      for (const r of retos) {
        const p = nueva({ pregunta: r.oracion, opciones: r.opciones, responde: 'indice', clave: r.respuesta })
        if (r.traduccion) p.contexto.push(`Traducción en pantalla: ${r.traduccion}`)
      }
      break
    case 'mini-story':
      for (const parrafo of m.parrafos) {
        for (const q of parrafo.preguntas || []) {
          const texto = [parrafo.texto, parrafo.traduccion && `(${parrafo.traduccion})`].filter(Boolean).join(' ')
          const base = { contexto: [`Texto leído: ${texto}`], pregunta: q.oracion }
          const p = q.tipo === 'true-or-false'
            ? nueva({ ...base, responde: 'bool', clave: q.correcto })
            : nueva({ ...base, opciones: q.opciones, responde: 'indice', clave: q.respuesta })
          for (const img of parrafo.imagenes || []) p.figuras.push(dibujo(img.url))
        }
      }
      break
    case 'image-picker':
      for (const r of retos) {
        const p = nueva({ pregunta: [r.palabra_en, r.palabra_es && `(${r.palabra_es})`].filter(Boolean).join(' '), responde: 'indice', clave: r.respuesta, revueltas: true })
        if (r.imagen_url) p.figuras.push(dibujo(r.imagen_url))
        // Con imagen o emoji, el texto de la opción está oculto hasta acertar.
        p.opciones = r.opciones.map(o => {
          if (o.imagen) return `[figura ${p.figuras.push(dibujo(o.imagen))}]`
          return o.emoji || o.label
        })
      }
      break
    case 'word-bank':
    case 'sentence-transform':
      for (const r of retos) {
        const palabras = [...r.respuesta, ...(r.palabras_extra || [])].sort((a, b) => a.localeCompare(b))
        nueva({
          pregunta: r.oracion_es ? `Arma en inglés: ${r.oracion_es}` : `Pasa a ${r.modo}: ${r.oracion_original}${r.traduccion ? ` (${r.traduccion})` : ''}`,
          contexto: [`Palabras disponibles (sobran algunas): ${palabras.join(' · ')}`],
          responde: 'orden', clave: r.respuesta.join(' '), revueltas: true,
        })
      }
      break
    case 'verb-conjugator':
      for (const r of retos) {
        nueva({ pregunta: `${r.pronombre} ___ (${r.verbo_base})`, opciones: r.opciones, responde: 'indice', clave: r.respuesta })
      }
      break
    case 'tap-the-pairs':
    case 'memoria': {
      // En memoria, sin `b` las dos cartas son iguales: no hay clave que revisar.
      const grupos = tipo === 'memoria'
        ? [(m.parejas || []).filter(({ b }) => b).map(({ a, b }) => [a, b])]
        : retos.map(r => r.pares.map(par => [
          { texto: par.es, imagen: par.es_img }, { texto: par.en, imagen: par.en_img },
        ]))
      for (const pares of grupos.filter(g => g.length)) {
        const p = nueva({ pregunta: 'Une cada elemento de la columna 1 con su pareja de la columna 2.', responde: 'pares', revueltas: true })
        const ficha = x => (x.imagen ? `[figura ${p.figuras.push(dibujo(x.imagen))}]` : (x.texto ?? x.emoji))
        const derecha = revuelto(pares.map(par => par[1]))
        p.opciones = { uno: pares.map(par => ficha(par[0])), dos: derecha.map(d => ficha(d.x)) }
        p.clave = pares.map((_, i) => derecha.findIndex(d => d.i === i))
      }
      break
    }
    case 'explorador-mapa': {
      const eligeBandera = m.modo === 'elige-bandera'
      if (m.modo !== 'quiz' && !eligeBandera) break
      for (const r of retos) {
        if (eligeBandera) {
          const codigos = r.opciones.map(o => (typeof o === 'string' ? o : (o.bandera_id ?? o.bandera)))
          const p = nueva({ contexto: [`Mapa «${m.mapa}»: está resaltado ${r.nombre}.`], pregunta: r.pregunta, responde: 'indice', clave: codigos.indexOf(r.bandera_id ?? r.bandera), revueltas: true })
          p.opciones = r.opciones.map((o, i) => `[figura ${p.figuras.push({ url: o.bandera_url || bandera(codigos[i]) })}]`)
        } else if (r.pregunta) {
          const p = nueva({ contexto: [`Se contesta tocando un lugar del mapa «${m.mapa}».`], pregunta: r.pregunta, responde: 'texto', clave: r.nombre, revueltas: true })
          if (r.pregunta_bandera ?? m.pregunta_bandera) p.figuras.push({ url: r.bandera_url || bandera(r.bandera) })
        }
      }
      break
    }
    case 'bandera-escondida':
      for (const r of retos) {
        const p = nueva({ pregunta: '¿De quién es esta bandera?', opciones: r.opciones, responde: 'indice', clave: r.respuesta, revueltas: true })
        p.figuras.push(dibujo(r.imagen_url))
      }
      break
    case 'experimento-guia':
      for (const q of m.quiz || []) {
        if (q.tipo === 'true-or-false') nueva({ pregunta: q.pregunta, responde: 'bool', clave: q.respuesta })
        else nueva({ pregunta: q.pregunta, opciones: q.opciones, responde: 'indice', clave: indiceCorrecto(q, q.opciones) })
      }
      break
    case 'rimas':
      for (const r of retos) {
        const opciones = r.opciones.map(o => valorDeOpcion(o.palabra ?? o))
        nueva({ pregunta: `¿Qué palabra rima con «${r.palabra}»?`, opciones, responde: 'indice', clave: opciones.indexOf(r.respuesta) })
      }
      break
    default:
      return POR_CODIGO.includes(tipo) ? [] : null
  }
  return salida
}

/** Por qué una misión no sale en ninguna de las dos revisiones (o null). */
export const aMano = tipo => A_MANO[tipo] || null

/** Frases que afirman algo del mundo (geografía, ciencias, música): se verifican aparte. */
export function datosDe({ archivo, m }) {
  if (!MATERIAS_CON_DATOS.some(d => archivo.startsWith(d))) return []
  const campos = ['explicacion', 'explicacion_correcta', 'dato', 'dato_curioso', 'leccion', 'correccion', 'pista_es']
  const frases = []
  const recorrer = (o) => {
    if (Array.isArray(o)) return o.forEach(recorrer)
    if (!o || typeof o !== 'object') return
    for (const [k, v] of Object.entries(o)) {
      if (typeof v === 'string' && (campos.includes(k) || (k === 'texto' && Array.isArray(o.preguntas)))) frases.push(v)
      else recorrer(v)
    }
    if (o.correcto === true && typeof o.oracion === 'string') frases.push(o.oracion)
    if (o.plantilla && o.nombre) frases.push(`Bandera de ${o.nombre}: plantilla ${o.plantilla}, colores en orden ${(o.colores || []).join(', ')}`)
  }
  recorrer(m)
  return [...new Set(frases.map(f => plano(f, [])))].filter(f => f.length > 15)
}

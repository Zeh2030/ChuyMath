/**
 * Utilidades de publicar-contenido. Ver la skill `publicar-contenido`.
 *
 * El contenido vive en las carpetas `_*` del repo y la app lo lee de Firestore. Aquí
 * están: qué archivo va a qué colección, cómo comparar disco con Firestore y cómo
 * escribir con respaldo. El documento se arma con la MISMA función que usa
 * /admin/migracion (utils/prepararContenido.js).
 *
 * Escribir pide la llave de servicio, que se salta las reglas de Firestore: vive
 * FUERA del repo (que es público) y nunca se imprime.
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { prepararDocumento, conPublicado, COLECCIONES_CONTENIDO } from '../../chuy-react-app/src/utils/prepararContenido.js'

export { COLECCIONES_CONTENIDO, conPublicado }
export const REPO = path.resolve(fileURLToPath(new URL('../../', import.meta.url)))
export const PROYECTO = 'chuy-react-app'
export const CREDENCIAL = process.env.CHUYMATH_CREDENCIAL || 'C:/Proyectos JJCG/chuymath-firebase-admin.json'
export const RESPALDOS = process.env.CHUYMATH_RESPALDOS || 'C:/Proyectos JJCG/chuymath-respaldos'

const CARPETAS = {
  _content: 'ingles', _piano: 'piano', _ciencias: 'ciencias', _dibujo: 'dibujo',
  _geografia: 'geografia', _letras: 'letras', _peques: 'peques',
}
const RAICES = ['_contenido', ...Object.keys(CARPETAS)]

/** A qué colección va un archivo (ruta relativa al repo con `/`), o null si no es contenido. */
export function coleccionDe(relativa) {
  const partes = relativa.split('/')
  if (!relativa.endsWith('.json') || partes.includes('docs')) return null
  // Matemáticas: simulacros/ va aparte, las demás subcarpetas son aventuras.
  // Los JSON sueltos en _contenido/ (manifest.json) no son contenido.
  if (partes[0] === '_contenido') return partes.length < 3 ? null : partes[1] === 'simulacros' ? 'simulacros' : 'aventuras'
  return CARPETAS[partes[0]] ?? null
}

export const relativaAlRepo = archivo => path.relative(REPO, path.resolve(archivo)).replace(/\\/g, '/')

/** Los elementos de un archivo de contenido (acepta un objeto o un arreglo). */
export function leerArchivo(ruta) {
  const json = JSON.parse(fs.readFileSync(ruta, 'utf8').replace(/^﻿/, ''))
  return { esLote: Array.isArray(json), items: Array.isArray(json) ? json : [json] }
}

/** `{ colecciones: Map<col, Map<id, { doc, archivo, esLote }>>, problemas: [] }` de los archivos dados. */
export function leerContenido(archivos) {
  const colecciones = new Map()
  const problemas = []
  for (const archivo of archivos) {
    const rel = relativaAlRepo(archivo)
    const coleccion = coleccionDe(rel)
    if (!coleccion) { problemas.push(`${rel}: no es un archivo de contenido`); continue }
    try {
      const { esLote, items } = leerArchivo(path.join(REPO, rel))
      for (const item of items) {
        if (!item?.id) { problemas.push(`${rel}: un elemento no tiene «id»`); continue }
        if (!colecciones.has(coleccion)) colecciones.set(coleccion, new Map())
        const mapa = colecciones.get(coleccion)
        const nuevo = { doc: prepararDocumento(coleccion, item), archivo: rel, esLote }
        const previo = mapa.get(item.id)
        if (previo && !igual(previo.doc, nuevo.doc)) {
          problemas.push(`${coleccion}/${item.id}: dos versiones distintas en disco (${previo.archivo} y ${rel})`)
        }
        // El archivo suelto manda sobre el lote.
        if (!previo || (previo.esLote && !esLote)) mapa.set(item.id, nuevo)
      }
    } catch (e) {
      problemas.push(`${rel}: ${e.message.split('\n')[0]}`)
    }
  }
  return { colecciones, problemas }
}

/** Todos los archivos de contenido del repo. */
export function archivosDelRepo() {
  const lista = []
  const recorrer = dir => fs.readdirSync(dir, { withFileTypes: true }).forEach(e => {
    const p = path.join(dir, e.name)
    if (e.isDirectory()) recorrer(p)
    else if (coleccionDe(relativaAlRepo(p))) lista.push(p)
  })
  for (const raiz of RAICES) if (fs.existsSync(path.join(REPO, raiz))) recorrer(path.join(REPO, raiz))
  return lista.sort()
}

/** Misma información con las llaves en otro orden = igual. */
export const canonico = v =>
  Array.isArray(v) ? v.map(canonico)
    : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).filter(k => v[k] !== undefined).sort().map(k => [k, canonico(v[k])]))
      : v
export const igual = (a, b) => JSON.stringify(canonico(a)) === JSON.stringify(canonico(b))

/** Qué cambiaría en Firestore (`remoto`) si se escribe `local`. */
export function diferencias(coleccion, local, remoto) {
  // La lista que ve el niño: Simulacro.jsx lee `problemas || misiones`.
  const lista = d => (coleccion === 'simulacros' ? d.problemas || d.misiones : d.misiones) || []
  const porId = d => new Map(lista(d).map((m, i) => [m?.id ?? `#${i + 1}`, m]))
  const l = porId(local), r = porId(remoto)
  const nombreLista = coleccion === 'simulacros' ? 'problemas' : 'misiones'
  const d = {
    igual: igual(local, remoto),
    nuevas: [...l.keys()].filter(k => !r.has(k)),
    quitadas: [...r.keys()].filter(k => !l.has(k)),
    cambiadas: [...l.keys()].filter(k => r.has(k) && !igual(l.get(k), r.get(k))),
    campos: [...new Set([...Object.keys(local), ...Object.keys(remoto)])]
      .filter(k => k !== nombreLista && !igual(local[k], remoto[k])).sort(),
  }
  d.orden = !d.nuevas.length && !d.quitadas.length && !igual([...l.keys()], [...r.keys()])
  return d
}

export function describir(d) {
  const partes = []
  const lista = (titulo, ids) => ids.length && partes.push(`${titulo} ${ids.slice(0, 8).join(', ')}${ids.length > 8 ? ` y ${ids.length - 8} más` : ''}`)
  lista('cambian', d.cambiadas)
  lista('agrega', d.nuevas)
  lista('⚠ QUITA de Firestore', d.quitadas)
  if (d.orden) partes.push('cambia el orden')
  lista('campos', d.campos)
  return partes.join(' · ') || 'difiere en la forma'
}

/** Lo que Firestore rechazaría, dicho antes de intentar escribir. */
export function revisarForma(doc) {
  const errores = []
  const recorrer = (v, ruta, dentroDeArreglo) => {
    if (v === undefined) errores.push(`${ruta}: valor indefinido`)
    else if (Array.isArray(v)) {
      if (dentroDeArreglo) errores.push(`${ruta}: arreglo dentro de arreglo`)
      else v.forEach((x, i) => recorrer(x, `${ruta}[${i}]`, true))
    } else if (v && typeof v === 'object') {
      for (const [k, x] of Object.entries(v)) recorrer(x, ruta ? `${ruta}.${k}` : k, false)
    }
  }
  recorrer(doc, '', false)
  const bytes = Buffer.byteLength(JSON.stringify(doc) ?? '', 'utf8')
  if (bytes > 1_000_000) errores.push(`pesa ${bytes} bytes (el máximo por documento es 1 MiB)`)
  return errores
}

export const tieneCredencial = () => fs.existsSync(CREDENCIAL)

const SIN_CREDENCIAL = () =>
  `Falta la llave de servicio en ${CREDENCIAL}.\n` +
  `La genera el papá una sola vez: https://console.firebase.google.com/project/${PROYECTO}/settings/serviceaccounts/adminsdk\n` +
  `→ «Generar nueva clave privada» → guardar el archivo con ese nombre y ruta.`

/** La app de administración. Nunca imprime nada de la llave. */
export async function admin() {
  if (!tieneCredencial()) throw new Error(SIN_CREDENCIAL())
  if (!path.relative(REPO, path.resolve(CREDENCIAL)).startsWith('..') && !path.isAbsolute(path.relative(REPO, path.resolve(CREDENCIAL)))) {
    throw new Error('ALTO: la llave está DENTRO del repo, que es público. Sácala de ahí.')
  }
  const { initializeApp, getApps, cert } = await import('firebase-admin/app')
  if (getApps().length) return getApps()[0]
  // Los mensajes de error de JSON.parse y cert() pueden citar el contenido: no se reenvían.
  let clave
  try { clave = JSON.parse(fs.readFileSync(CREDENCIAL, 'utf8')) } catch { throw new Error('La llave no se pudo leer como JSON.') }
  if (clave.project_id !== PROYECTO) throw new Error(`ALTO: la llave es del proyecto «${clave.project_id}», no de «${PROYECTO}».`)
  try { return initializeApp({ credential: cert(clave) }) } catch { throw new Error('La llave no sirvió para iniciar el Admin SDK.') }
}

const plano = v => JSON.parse(JSON.stringify(v))

/**
 * Corre `fn({ via, leer })` con acceso de LECTURA: el Admin SDK si hay llave; si no,
 * el navegador de QA con la cuenta de pruebas (necesita la app levantada).
 * `leer(coleccion)` → Map<id, datos>.
 */
export async function conLector(fn) {
  if (tieneCredencial()) {
    const { getFirestore } = await import('firebase-admin/firestore')
    const db = getFirestore(await admin())
    return fn({
      via: 'Admin SDK',
      leer: async col => new Map((await db.collection(col).get()).docs.map(d => [d.id, plano(d.data())])),
    })
  }
  const { abrir, conFirestore } = await import('../qa-pantalla/lib.mjs')
  const { ctx, page } = await abrir()
  try {
    return await fn({
      via: 'navegador de QA (solo lectura; no hay llave)',
      // `getDocsFromServer`: sin conexión debe fallar, no contestar «no hay nada».
      leer: async col => new Map(await conFirestore(page, async (fsdk, db, col) => {
        const snap = await fsdk.getDocsFromServer(fsdk.collection(db, col))
        return JSON.parse(JSON.stringify(snap.docs.map(d => [d.id, d.data()])))
      }, col)),
    })
  } finally {
    await ctx.close()
  }
}

/**
 * Escribe cada `{ coleccion, id, doc }` con respaldo previo y relectura.
 * `db` es el Firestore del Admin SDK. Nunca borra documentos.
 */
export async function aplicar(db, cambios, carpetaRespaldo, decir = console.log) {
  let fallas = 0
  for (const { coleccion, id, doc } of cambios) {
    const ref = db.collection(coleccion).doc(id)
    try {
      const antes = await ref.get()
      if (antes.exists) {
        fs.mkdirSync(carpetaRespaldo, { recursive: true })
        fs.writeFileSync(path.join(carpetaRespaldo, `${coleccion}__${id}.json`), JSON.stringify(antes.data(), null, 2), { flag: 'wx' })
      }
      await ref.set(doc)
      const despues = await ref.get()
      if (!despues.exists || !igual(plano(despues.data()), doc)) throw new Error('lo releído no coincide con lo escrito')
      decir(`  ✓ ${coleccion}/${id} ${antes.exists ? 'reemplazado (respaldado)' : 'creado'}`)
    } catch (e) {
      fallas++
      decir(`  ✗ ${coleccion}/${id}: ${e.message.split('\n')[0]}`)
    }
  }
  return fallas
}

/** Borra un documento después de respaldarlo, y comprueba que ya no está. */
export async function borrarDocumento(db, coleccion, id, carpetaRespaldo) {
  const ref = db.collection(coleccion).doc(id)
  const antes = await ref.get()
  if (!antes.exists) throw new Error(`${coleccion}/${id} no está en Firestore.`)
  fs.mkdirSync(carpetaRespaldo, { recursive: true })
  const respaldo = path.join(carpetaRespaldo, `${coleccion}__${id}.json`)
  fs.writeFileSync(respaldo, JSON.stringify(antes.data(), null, 2), { flag: 'wx' })
  await ref.delete()
  if ((await ref.get()).exists) throw new Error(`${coleccion}/${id} sigue ahí después de borrar.`)
  return respaldo
}

/** Marca de tiempo para nombres de carpeta de respaldo. */
export const sello = (fecha = new Date()) => fecha.toISOString().replace(/[:.]/g, '-').slice(0, 19)

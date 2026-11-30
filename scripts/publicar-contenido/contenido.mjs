/**
 * Contenido entre el disco y Firestore.
 *
 *   node scripts/publicar-contenido/contenido.mjs estado [coleccion ...]
 *       Qué está distinto, solo en disco o solo en Firestore. No escribe.
 *   node scripts/publicar-contenido/contenido.mjs subir <archivo ...>
 *       ENSAYO: dice qué cambiaría. No escribe.
 *   node scripts/publicar-contenido/contenido.mjs subir <archivo ...> --aplicar
 *       Escribe, con respaldo de lo que reemplaza. Pide la llave de servicio.
 *       Si fuera a quitar misiones que están en Firestore, exige además --permitir-quitar.
 *   node scripts/publicar-contenido/contenido.mjs bajar <coleccion> <id ...>
 *       Guarda lo que hay en Firestore en la carpeta de respaldos. No toca el repo.
 *   node scripts/publicar-contenido/contenido.mjs borrar <coleccion> <id> [--aplicar]
 *       Quita de Firestore UN documento que ya no está en disco, con respaldo.
 *       Sin --aplicar es ensayo.
 *   node scripts/publicar-contenido/contenido.mjs restaurar <respaldo/coleccion__id.json> [--aplicar]
 *       Vuelve a poner un respaldo tal cual. Sin --aplicar es ensayo.
 */
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import {
  REPO, RESPALDOS, COLECCIONES_CONTENIDO, leerContenido, archivosDelRepo, relativaAlRepo, coleccionDe,
  diferencias, describir, revisarForma, conPublicado, conLector, tieneCredencial, admin, aplicar, borrarDocumento, sello,
} from './lib.mjs'

const VALIDADORES = {
  _contenido: '_contenido/_valida.mjs', _geografia: '_geografia/_valida.mjs',
  _ciencias: '_ciencias/_valida.js', _letras: '_letras/_valida.js',
}
const [orden, ...args] = process.argv.slice(2)
const banderas = new Set(args.filter(a => a.startsWith('--')))
const resto = args.filter(a => !a.startsWith('--'))

function uso() {
  console.error('Uso: contenido.mjs <estado [coleccion…] | subir <archivo…> [--aplicar] [--permitir-quitar] | bajar <coleccion> <id…> | borrar <coleccion> <id> [--aplicar] | restaurar <respaldo> [--aplicar]>')
  process.exit(2)
}

async function estado(pedidas) {
  const desconocidas = pedidas.filter(c => !COLECCIONES_CONTENIDO.includes(c))
  if (desconocidas.length) uso()
  const cols = pedidas.length ? pedidas : COLECCIONES_CONTENIDO
  const { colecciones, problemas } = leerContenido(archivosDelRepo())
  let distintos = 0
  await conLector(async ({ via, leer }) => {
    console.log(`Firestore leído con: ${via}\n`)
    for (const col of cols) {
      const disco = colecciones.get(col) ?? new Map()
      const remoto = await leer(col)
      const soloDisco = [...disco.keys()].filter(id => !remoto.has(id))
      const soloRemoto = [...remoto.keys()].filter(id => !disco.has(id))
      const cambian = [...disco.keys()].filter(id => remoto.has(id))
        .map(id => [id, diferencias(col, conPublicado(disco.get(id).doc, remoto.get(id)), remoto.get(id))]).filter(([, d]) => !d.igual)
      const iguales = disco.size - soloDisco.length - cambian.length
      const n = soloDisco.length + soloRemoto.length + cambian.length
      distintos += n
      console.log(`${n ? '≠' : '✓'} ${col}: ${disco.size} en disco · ${remoto.size} en Firestore · ${iguales} iguales`)
      for (const id of soloDisco) console.log(`    solo en disco: ${id}   (${disco.get(id).archivo})`)
      for (const id of soloRemoto) console.log(`    solo en Firestore: ${id}`)
      for (const [id, d] of cambian) console.log(`    distinto: ${id} — al subir: ${describir(d)}`)
    }
  })
  const relevantes = problemas.filter(p => !pedidas.length || cols.some(c => p.startsWith(`${c}/`)))
  if (relevantes.length) console.log(`\nProblemas en disco:\n  ${relevantes.join('\n  ')}`)
  console.log(distintos ? `\n${distintos} documentos no coinciden` : '\nFirestore = disco')
  process.exitCode = distintos || relevantes.length ? 1 : 0
}

function validar(archivos) {
  const raices = [...new Set(archivos.map(a => relativaAlRepo(a).split('/')[0]))]
  let bien = true
  for (const raiz of raices) {
    const validador = VALIDADORES[raiz]
    if (!validador) { console.log(`· ${raiz}: no tiene validador (revisar a ojo y con ver-mision)`); continue }
    const r = spawnSync(process.execPath, [validador], { cwd: REPO, encoding: 'utf8' })
    if (r.status === 0) console.log(`✓ ${validador}`)
    else { bien = false; console.log(`✗ ${validador}\n${`${r.stdout}${r.stderr}`.trim().split('\n').slice(-15).join('\n')}`) }
  }
  return bien
}

async function subir(archivos) {
  if (!archivos.length) uso()
  const rutas = archivos.map(a => (fs.existsSync(a) ? path.resolve(a) : path.join(REPO, a)))
  const faltan = rutas.filter(r => !fs.existsSync(r))
  if (faltan.length) throw new Error(`No existen: ${faltan.join(', ')}`)

  const ajenos = rutas.map(relativaAlRepo).filter(r => !coleccionDe(r))
  if (ajenos.length) throw new Error(`No son archivos de contenido: ${ajenos.join(', ')}`)

  const { colecciones, problemas } = leerContenido(rutas)
  let bloqueado = false
  if (problemas.length) { bloqueado = true; console.log(`✗ Problemas:\n  ${problemas.join('\n  ')}`) }
  if (!validar(rutas)) bloqueado = true
  for (const [col, mapa] of colecciones) {
    for (const [id, { doc }] of mapa) {
      const errores = revisarForma(doc)
      if (errores.length) { bloqueado = true; console.log(`✗ ${col}/${id}: ${errores.slice(0, 3).join(' · ')}`) }
    }
  }

  const cambios = []
  let quita = false
  await conLector(async ({ via, leer }) => {
    console.log(`\nFirestore leído con: ${via}`)
    for (const [col, mapa] of colecciones) {
      const remoto = await leer(col)
      for (const [id, { doc: preparado }] of mapa) {
        const doc = conPublicado(preparado, remoto.get(id) ?? null)
        if (!remoto.has(id)) {
          console.log(`  NUEVO   ${col}/${id} (publicado: ${doc.publicado})`)
          cambios.push({ coleccion: col, id, doc })
          continue
        }
        const d = diferencias(col, doc, remoto.get(id))
        if (d.igual) { console.log(`  igual   ${col}/${id}`); continue }
        console.log(`  CAMBIA  ${col}/${id}: ${describir(d)}`)
        if (d.quitadas.length) quita = true
        cambios.push({ coleccion: col, id, doc })
      }
    }
  })

  if (!cambios.length) { console.log('\nNada que subir.'); process.exitCode = bloqueado ? 1 : 0; return }
  if (!banderas.has('--aplicar')) {
    console.log(`\nENSAYO: no se escribió nada. ${cambios.length} documento(s) por escribir.` +
      (bloqueado ? '\nHay errores arriba: así no se puede aplicar.' : '\nPara escribir: el mismo comando con --aplicar.') +
      (quita ? '\n⚠ Quitaría misiones que hoy están en Firestore: además pide --permitir-quitar.' : ''))
    process.exitCode = bloqueado ? 1 : 0
    return
  }
  if (bloqueado) throw new Error('No se aplica: hay errores arriba.')
  if (quita && !banderas.has('--permitir-quitar')) throw new Error('No se aplica: quitaría misiones de Firestore (falta --permitir-quitar).')
  if (!tieneCredencial()) await admin() // explica cómo conseguir la llave

  const { getFirestore } = await import('firebase-admin/firestore')
  const respaldo = path.join(RESPALDOS, sello())
  console.log(`\nEscribiendo ${cambios.length} documento(s). Respaldo: ${respaldo}`)
  const fallas = await aplicar(getFirestore(await admin()), cambios, respaldo)
  console.log(fallas ? `\n${fallas} fallas` : '\nlisto')
  process.exitCode = fallas ? 1 : 0
}

async function bajar([col, ...ids]) {
  if (!COLECCIONES_CONTENIDO.includes(col) || !ids.length) uso()
  const destino = path.join(RESPALDOS, 'descargas', sello())
  fs.mkdirSync(destino, { recursive: true })
  await conLector(async ({ leer }) => {
    const remoto = await leer(col)
    for (const id of ids) {
      if (!remoto.has(id)) { console.log(`✗ ${col}/${id} no está en Firestore`); process.exitCode = 1; continue }
      const archivo = path.join(destino, `${id}.json`)
      fs.writeFileSync(archivo, `${JSON.stringify(remoto.get(id), null, 2)}\n`)
      console.log(`✓ ${archivo}`)
    }
  })
}

async function borrar([col, id, ...sobran]) {
  if (!COLECCIONES_CONTENIDO.includes(col) || !id || sobran.length) uso()
  const enDisco = leerContenido(archivosDelRepo()).colecciones.get(col)?.get(id)
  if (enDisco) throw new Error(`No se borra: ${col}/${id} sigue en disco (${enDisco.archivo}). Quita primero el archivo.`)
  let existe = false
  await conLector(async ({ leer }) => {
    const doc = (await leer(col)).get(id)
    if (!doc) return
    existe = true
    console.log(`BORRARÍA ${col}/${id}: «${doc.titulo}» · ${(doc.misiones || doc.problemas || []).length} misiones`)
    console.log('El progreso de los niños se guarda por id: lo que hayan hecho en este documento deja de verse.')
  })
  if (!existe) throw new Error(`${col}/${id} no está en Firestore.`)
  if (!banderas.has('--aplicar')) { console.log('\nENSAYO: no se borró nada. Para borrar: el mismo comando con --aplicar.'); return }
  const db = (await import('firebase-admin/firestore')).getFirestore(await admin())
  console.log(`\n✓ borrado. Respaldo: ${await borrarDocumento(db, col, id, path.join(RESPALDOS, sello()))}`)
}

/** Vuelve a poner un respaldo `<coleccion>__<id>.json` tal cual (sin re-armar el documento). */
async function restaurar([archivo]) {
  const partes = archivo && path.basename(archivo, '.json').split('__')
  if (!partes || partes.length < 2 || !COLECCIONES_CONTENIDO.includes(partes[0])) uso()
  const [col, id] = [partes[0], partes.slice(1).join('__')]
  const doc = JSON.parse(fs.readFileSync(archivo, 'utf8'))
  let identico = false
  await conLector(async ({ leer }) => {
    const actual = (await leer(col)).get(id)
    const d = actual && diferencias(col, doc, actual)
    identico = !!d?.igual
    console.log(identico ? `  ${col}/${id} ya está exactamente así en Firestore.`
      : `  ${actual ? `REEMPLAZARÍA ${col}/${id}: ${describir(d)}` : `VOLVERÍA A CREAR ${col}/${id}`}`)
  })
  if (identico) return
  if (!banderas.has('--aplicar')) { console.log('\nENSAYO: no se escribió nada. Para restaurar: el mismo comando con --aplicar.'); return }
  const db = (await import('firebase-admin/firestore')).getFirestore(await admin())
  process.exitCode = (await aplicar(db, [{ coleccion: col, id, doc }], path.join(RESPALDOS, sello()))) ? 1 : 0
}

const ORDENES = { estado, subir, bajar, borrar, restaurar }
if (!ORDENES[orden]) uso()
try {
  await ORDENES[orden](resto)
} catch (e) {
  console.error(`\n${e.message}`)
  process.exitCode = 1
}

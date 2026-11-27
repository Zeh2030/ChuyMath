/**
 * Reglas de seguridad de Firestore, sin entrar a la consola. Pide la llave de servicio.
 *
 *   node scripts/publicar-contenido/reglas.mjs ver                   publicadas vs repo
 *   node scripts/publicar-contenido/reglas.mjs publicar              ENSAYO: qué cambiaría
 *   node scripts/publicar-contenido/reglas.mjs publicar --aplicar    publica, con respaldo
 *
 * Las reglas del repo REEMPLAZAN a las publicadas: si alguien las editó en la
 * consola, eso se pierde. Por eso el ensayo enseña la diferencia.
 */
import fs from 'node:fs'
import path from 'node:path'
import { admin, REPO, RESPALDOS, sello } from './lib.mjs'
import { diferenciaDeLineas, normalizar } from './lineas.mjs'

const ARCHIVO = path.join(REPO, 'chuy-react-app', 'firestore.rules')
const [orden, bandera] = process.argv.slice(2)
if (!['ver', 'publicar'].includes(orden)) {
  console.error('Uso: reglas.mjs <ver | publicar [--aplicar]>')
  process.exit(2)
}

// Un error se dice en una línea, sin traza.
process.on('uncaughtException', e => { console.error(e.message); process.exit(1) })
const app = await admin()
const { getSecurityRules } = await import('firebase-admin/security-rules')
const reglas = getSecurityRules(app)
const publicadas = async () => (await reglas.getFirestoreRuleset()).source.map(f => f.content).join('\n')

const repo = normalizar(fs.readFileSync(ARCHIVO, 'utf8'))
const remotas = normalizar(await publicadas())
const cambios = diferenciaDeLineas(remotas, repo)
if (!cambios.length) {
  console.log('✓ Las reglas publicadas son las del repo.')
} else {
  console.log('Diferencia (- solo en lo publicado · + solo en el repo):')
  console.log(cambios.join('\n'))
  if (orden === 'ver') process.exitCode = 1
  else if (bandera !== '--aplicar') console.log('\nENSAYO: no se publicó nada. Para publicar: reglas.mjs publicar --aplicar')
  else {
    fs.mkdirSync(RESPALDOS, { recursive: true })
    const respaldo = path.join(RESPALDOS, `firestore.rules.${sello()}`)
    fs.writeFileSync(respaldo, `${remotas}\n`, { flag: 'wx' })
    console.log(`\nRespaldo de lo publicado: ${respaldo}`)
    await reglas.releaseFirestoreRulesetFromSource(fs.readFileSync(ARCHIVO, 'utf8'))
    const quedo = !diferenciaDeLineas(normalizar(await publicadas()), repo).length
    console.log(quedo ? '✓ Publicadas y releídas.' : '✗ Lo releído no coincide con el repo: revisar con «ver».')
    process.exitCode = quedo ? 0 : 1
  }
}

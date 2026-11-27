/**
 * Calificación de simulacros: casos que ya fallaron alguna vez, contestados en pantalla.
 * ESCRIBE en el perfil de pruebas: cada «Calificar» guarda un resultado y mueve la racha.
 * Lee la clave del JSON en disco, que debe coincidir con Firestore.
 *
 *   node scripts/qa-pantalla/simulacros-calificar.mjs <carpeta-de-capturas>
 */
import fs from 'node:fs'
import { abrir, navegar, carpeta, marcador, REPO } from './lib.mjs'

const out = carpeta(process.argv[2], 'simulacros-calificar.mjs <carpeta-de-capturas>')
const { ctx, page } = await abrir()
const m = marcador()

const leer = id => {
  const json = JSON.parse(fs.readFileSync(`${REPO}_contenido/simulacros/${id}.json`, 'utf8'))
  return json.problemas || json.misiones
}
const abrirSimulacro = async id => {
  await navegar(page, `/simulacro/${id}`)
  await page.locator('.problema-card').first().waitFor({ timeout: 30000 })
  await page.waitForTimeout(800)
}
const calificar = async () => {
  await page.getByRole('button', { name: /Calificar Examen/ }).click()
  await page.waitForTimeout(1500)
  return (await page.locator('.resultado-final h2').innerText()).trim()
}
const puntaje = (texto, aciertos, total) => new RegExp(`\\b${aciertos} de ${total}\\b`).test(texto)

/** Contesta SOLO el problema `n` (1-based) tocando la opción `opcion` y revisa cómo se marca. */
async function caso(nombre, id, n, opcion, { aciertos, total, verde, rojo }) {
  await abrirSimulacro(id)
  const card = page.locator('.problema-card').nth(n - 1)
  await card.scrollIntoViewIfNeeded()
  await card.locator('button.opcion-item', { hasText: new RegExp(`^\\s*${opcion}\\s*$`) }).first().click()
  const resultado = await calificar()
  const verdes = (await card.locator('button.opcion-correcta').allInnerTexts()).map(t => t.trim())
  const rojas = (await card.locator('button.opcion-incorrecta').allInnerTexts()).map(t => t.trim())
  await card.screenshot({ path: `${out}/${nombre}.png` })
  console.log(`\n[${nombre}] ${id} problema ${n}, eligió «${opcion}»`)
  m.revisa(puntaje(resultado, aciertos, total), `puntaje: ${resultado} (esperado ${aciertos} de ${total})`)
  m.revisa(verdes.some(t => t.includes(verde)), `en verde: ${verdes.join(', ') || '(ninguna)'} (esperado ${verde})`)
  m.revisa(rojo ? rojas.some(t => t.includes(rojo)) : !rojas.length, `en rojo: ${rojas.join(', ') || '(ninguna)'} (esperado ${rojo ?? 'ninguna'})`)
}

async function perfecto(nombre, id, items, contestar) {
  await abrirSimulacro(id)
  for (const [i, p] of items.entries()) await contestar(p, page.locator('.problema-card').nth(i))
  const resultado = await calificar()
  const malas = await page.locator('.problema-card.incorrecto h3').allInnerTexts()
  await page.screenshot({ path: `${out}/${nombre}.png`, fullPage: true })
  console.log(`\n[${nombre}] ${id}: todo contestado bien`)
  m.revisa(puntaje(resultado, items.length, items.length), `puntaje: ${resultado}`)
  m.revisa(!malas.length, `tarjetas marcadas mal: ${malas.join(', ') || '(ninguna)'}`)
}

/** Opción múltiple: la opción de la clave en cada pregunta, y todas deben quedar en verde. */
async function todoBien(nombre, id) {
  await perfecto(nombre, id, leer(id), async (p, card) => {
    if (p.tipo !== 'opcion-multiple') throw new Error(`${p.id}: este caso solo contesta opción múltiple`)
    const r = p.respuesta ?? p.respuesta_final
    const idx = /^\d+$/.test(String(r)) ? Number(r) : p.opciones.findIndex(o => (o?.valor ?? o) === r)
    await card.locator('button.opcion-item').nth(idx).click()
  })
  const sinVerde = await page.locator('.problema-card').evaluateAll(cs =>
    cs.map((c, i) => (c.querySelector('button.opcion-correcta') ? null : i + 1)).filter(Boolean))
  m.revisa(!sinVerde.length, `sin opción en verde: ${sinVerde.join(', ') || '(ninguna)'}`)
}

/** Criptoaritmética: llena la solución `[{ figura, valor }]`. */
const criptoTodoBien = (nombre, id) =>
  perfecto(nombre, id, leer(id), async (p, card) => {
    for (const { figura, valor } of p.solucion) {
      await card.locator('.input-grupo', { has: page.locator('.letra-label', { hasText: `${figura} =` }) })
        .locator('input.input-digito').fill(String(valor))
    }
  })

/** Recorre un mapa con las flechas siguiendo la ruta del JSON. */
async function mapaBien(nombre, id, problemaId) {
  const items = leer(id)
  const i = items.findIndex(p => p.id === problemaId)
  const { movimientos, respuesta_correcta } = items[i].configuracion_mapa
  await abrirSimulacro(id)
  const card = page.locator('.problema-card').nth(i)
  const flecha = { norte: '⬆️', sur: '⬇️', este: '➡️', oeste: '⬅️' }
  for (const mov of movimientos) await card.locator('button.btn-dpad', { hasText: flecha[mov] }).click()
  const resultado = await calificar()
  const icono = (await card.locator('.problema-resultado-icono').innerText().catch(() => '')).trim()
  const mensaje = (await card.locator('.feedback-container').innerText().catch(() => '(sin mensaje)')).replace(/\s+/g, ' ')
  await card.screenshot({ path: `${out}/${nombre}.png` })
  console.log(`\n[${nombre}] ${id} ${problemaId}: ruta ${movimientos.join(', ')}`)
  m.revisa(puntaje(resultado, 1, items.length), `puntaje: ${resultado}`)
  m.revisa(icono.includes('✅'), `tarjeta: ${icono}`)
  m.revisa(mensaje.includes(respuesta_correcta), `mensaje: ${mensaje} (esperado «${respuesta_correcta}»)`)
}

/** OEM p11 trae HTML (tarjetas de número): antes se veía «<span class=...» literal. Y el botón de imprimir. */
async function pantallaOEM() {
  await abrirSimulacro('simulador-oem-2025-g2')
  const p11 = page.locator('.problema-card').nth(10)
  const texto = await p11.locator('.pregunta-texto').innerText()
  const tarjetas = await p11.locator('.tarjeta-numero').count()
  const boton = await page.getByRole('button', { name: /Imprimir en papel/ }).count()
  await p11.screenshot({ path: `${out}/0-oem-p11.png` })
  console.log('\n[0-oem-p11-y-boton]')
  m.revisa(tarjetas === 4 && !texto.includes('<span'), `p11: ${tarjetas} tarjetas dibujadas, sin HTML literal`)
  m.revisa(boton > 0, 'botón «Imprimir en papel»')
}

try {
  await pantallaOEM()
  // Comparación cruzada índice/valor: correcta «3» (índice 2); elegir «4» (índice 3) contaba como acierto.
  await caso('1-oem-p13-elige-4', 'simulador-oem-2025-g2', 13, '4', { aciertos: 0, total: 20, verde: '3', rojo: '4' })
  // Respuesta 0 (primera opción): `||` la volvía '' y la tarjeta no marcaba ninguna correcta.
  await caso('2-real-p14-elige-20-veces', 'olimpiada-estatal-2025-real', 14, '20 veces', { aciertos: 1, total: 20, verde: '20 veces' })
  await todoBien('3-real-todo-bien', 'olimpiada-estatal-2025-real')
  // Criptoaritmética con solución en lista nunca contaba como acierto.
  await criptoTodoBien('4-cripto-2025-09-30-todo-bien', '2025-09-30')
  await criptoTodoBien('5-cripto-simulador-1-todo-bien', 'simulador-criptoaritmetica-1')
  await todoBien('6-clone-2-todo-bien', 'olimpiada-estatal-2025-clone-2')
  await mapaBien('7-mapa-inst-15', 'simulador-instrucciones-lectura-1', 'inst-15')
} finally {
  await ctx.close()
}
m.terminar()

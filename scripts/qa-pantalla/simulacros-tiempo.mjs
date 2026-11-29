/**
 * Simulacro de respuesta numérica estilo concurso (Filtro 3): dibujos y tabla en la
 * pregunta, unidad junto al recuadro, cronómetro que sigue tras recargar, respuestas con
 * formato («$44», « 21 ») que cuentan bien, y puntos y tiempo en el resultado y en Firestore.
 * ESCRIBE en el perfil de pruebas: califica una vez (resultado y racha).
 *
 *   node scripts/qa-pantalla/simulacros-tiempo.mjs <carpeta-de-capturas> [id-simulacro]
 */
import fs from 'node:fs'
import path from 'node:path'
import { abrir, ir, listo, carpeta, marcador, conFirestore, REPO } from './lib.mjs'
import { formatoDuracion } from '../../chuy-react-app/src/utils/tiempo.js'

const uso = 'simulacros-tiempo.mjs <carpeta-de-capturas> [id-simulacro]'
const out = carpeta(process.argv[2], uso)
const SIM = process.argv[3] || 'simulador-filtro3-g3-1'
const doc = JSON.parse(fs.readFileSync(path.join(REPO, '_contenido/simulacros', `${SIM}.json`), 'utf8'))
const items = doc.problemas
const { ctx, page, perfil } = await abrir()
const m = marcador()

// "2:59:41" -> segundos; null si no hay cronómetro con tiempo
const restante = async () => {
  const t = await page.locator('.cronometro strong').innerText().catch(() => null)
  if (!t) return null
  return t.split(':').map(Number).reduce((a, n) => a * 60 + n, 0)
}
const esperarTarjetas = async () => {
  await page.locator('.problema-card').first().waitFor({ timeout: 30000 })
  await page.waitForTimeout(1500)
}

try {
  await ir(page, `/simulacro/${SIM}`)
  await esperarTarjetas()

  // 1. Lo que ve el niño antes de contestar
  m.revisa(await page.locator('.problema-card').count() === items.length, `${items.length} problemas`)
  const conDibujo = items.filter(p => p.imagen).length
  m.revisa(await page.locator('.operacion-imagen svg').count() === conDibujo, `${conDibujo} dibujos pintados`)
  m.revisa(await page.locator('.operacion-pregunta table').count() === items.filter(p => /<table/.test(p.pregunta)).length, 'tabla de precios como tabla')
  m.revisa(!(await page.locator('body').innerText()).includes('<table'), 'ninguna etiqueta HTML a la vista')
  const unidades = await page.locator('.operacion-unidad').allInnerTexts()
  m.revisa(unidades.length === items.filter(p => p.unidad).length, `unidades junto al recuadro: ${unidades.join(', ')}`)
  const t0 = await restante()
  m.revisa(t0 !== null && t0 > doc.tiempo_minutos * 60 - 120 && t0 <= doc.tiempo_minutos * 60, `cronómetro arranca en ~${doc.tiempo_minutos} min (quedan ${t0} s)`)
  await page.screenshot({ path: `${out}/1-inicio.png` })

  // 2. Contestar: todas bien menos la última; dos con formato que debe aceptarse
  const escrito = items.map((p, i) => {
    if (i === items.length - 1) return String(Number(p.respuesta) + 1) // mal a propósito
    if (p.unidad === 'pesos') return `$${p.respuesta}`
    if (i === 0) return ` ${p.respuesta} `
    return p.respuesta
  })
  for (const [i, v] of escrito.entries()) {
    await page.locator('.problema-card').nth(i).locator('input.operacion-input').fill(v)
  }

  // 3. Recargar a media prueba: el tiempo sigue y las respuestas se quedan
  await page.waitForTimeout(3000)
  const antes = await restante()
  await page.reload({ waitUntil: 'load' })
  await listo(page)
  await esperarTarjetas()
  const despues = await restante()
  m.revisa(despues !== null && despues <= antes && despues > antes - 60, `tras recargar el cronómetro sigue (antes ${antes} s, después ${despues} s)`)
  const valores = await page.locator('input.operacion-input').evaluateAll(es => es.map(e => e.value))
  m.revisa(JSON.stringify(valores) === JSON.stringify(escrito), 'respuestas recuperadas tras recargar')

  // 4. Calificar
  await page.getByRole('button', { name: /Calificar Examen/ }).click()
  await page.waitForTimeout(2000)
  const total = items.length
  const res = (await page.locator('.resultado-final').innerText()).replace(/\s+/g, ' ')
  m.revisa(new RegExp(`\\b${total - 1} de ${total}\\b`).test(res), `aciertos ${total - 1} de ${total} («$» y espacios cuentan)`)
  const pts = doc.puntos_por_acierto
  m.revisa(res.includes(`${(total - 1) * pts} de ${total * pts} puntos`), `puntos: ${(total - 1) * pts} de ${total * pts}`)
  m.revisa(/Tiempo usado: [0-9]+ min de /.test(res) && res.includes(`min de ${formatoDuracion(doc.tiempo_minutos * 60)}`), `tiempo usado: «${res.match(/Tiempo usado:[^🏅]*/)?.[0]?.trim()}»`)
  m.revisa(!(await page.locator('.cronometro').count()), 'el cronómetro se quita al calificar')
  const ultima = page.locator('.problema-card').nth(total - 1)
  m.revisa((await ultima.getAttribute('class')).includes('incorrecto'), 'la que se contestó mal sale ❌')
  m.revisa((await ultima.innerText()).includes(`Respuesta correcta: ${items[total - 1].respuesta}`), 'y enseña la respuesta correcta')
  await page.screenshot({ path: `${out}/2-resultado.png` })

  // 5. Lo que quedó en Firestore
  const guardado = await conFirestore(page, async (fsdk, db, { perfilId, sim }) => {
    const snap = await fsdk.getDoc(fsdk.doc(db, 'profiles', perfilId))
    const r = (snap.data().simulacros || []).filter(x => x.simulacroId === sim)
    return JSON.parse(JSON.stringify(r.at(-1) || null))
  }, { perfilId: perfil.id, sim: SIM })
  m.revisa(guardado?.puntos === (total - 1) * pts && Number.isInteger(guardado?.segundos), `Firestore guardó puntos ${guardado?.puntos} y segundos ${guardado?.segundos}`)
} finally {
  await ctx.close()
}
m.terminar()

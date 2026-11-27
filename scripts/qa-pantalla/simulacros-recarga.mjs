/**
 * Recargar a mitad de un simulacro no saca al selector de perfil ni pierde las
 * respuestas; al calificar, el borrador se borra.
 * ESCRIBE en el perfil de pruebas: califica una vez.
 *
 *   node scripts/qa-pantalla/simulacros-recarga.mjs <carpeta-de-capturas>
 */
import { abrir, ir, listo, carpeta, marcador } from './lib.mjs'

const out = carpeta(process.argv[2], 'simulacros-recarga.mjs <carpeta-de-capturas>')
const SIM = 'simulador-oem-2025-g2'
const { ctx, page } = await abrir()
const m = marcador()
const esperarTarjetas = async () => {
  await page.locator('.problema-card').first().waitFor({ timeout: 30000 })
  await page.waitForTimeout(1500)
}
const seleccionadas = () => page.locator('.problema-card').evaluateAll(cs =>
  cs.map((c, i) => c.querySelector('button.opcion-seleccionada') ? `${i + 1}:${c.querySelector('button.opcion-seleccionada').innerText.trim()}` : null).filter(Boolean))
const recargar = async () => {
  await page.reload({ waitUntil: 'load' })
  await listo(page)
  await esperarTarjetas()
}

try {
  await ir(page, `/simulacro/${SIM}`)
  await esperarTarjetas()
  m.revisa(page.url().endsWith(`/simulacro/${SIM}`), `carga directa se queda en el simulacro (${new URL(page.url()).pathname})`)

  await page.locator('.problema-card').nth(1).locator('button.opcion-item', { hasText: /^\s*2\s*$/ }).click()
  await page.locator('.problema-card').nth(12).locator('button.opcion-item', { hasText: /^\s*3\s*$/ }).click()
  const antes = await seleccionadas()
  await recargar()
  const despues = await seleccionadas()
  m.revisa(page.url().endsWith(`/simulacro/${SIM}`), `tras recargar sigue en el simulacro (${new URL(page.url()).pathname})`)
  m.revisa(antes.length === 2 && JSON.stringify(antes) === JSON.stringify(despues), `respuestas recuperadas: antes ${antes.join(', ')} · después ${despues.join(', ') || '(ninguna)'}`)
  await page.screenshot({ path: `${out}/recarga-recuperado.png` })

  await page.getByRole('button', { name: /Calificar Examen/ }).click()
  await page.waitForTimeout(1500)
  const resultado = (await page.locator('.resultado-final h2').innerText()).trim()
  m.revisa(/\b2 de 20\b/.test(resultado), `calificado: ${resultado} (esperado 2 de 20)`)
  await recargar()
  const tras = await seleccionadas()
  m.revisa(!tras.length && !(await page.locator('.resultado-final').count()), `tras calificar y recargar, examen limpio (${tras.join(', ') || 'sin respuestas'})`)
} finally {
  await ctx.close()
}
m.terminar()

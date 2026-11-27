/**
 * Abre cada simulacro (sin contestar ni calificar: no escribe) y reporta cuántas
 * tarjetas se ven, cuáles salen casi vacías y los errores de consola.
 *
 *   node scripts/qa-pantalla/simulacros-abren.mjs <carpeta> [id ...]     (sin ids: todos los del disco)
 */
import fs from 'node:fs'
import { abrir, ir, carpeta, marcador, REPO } from './lib.mjs'

const [salida, ...pedidos] = process.argv.slice(2)
const out = carpeta(salida, 'simulacros-abren.mjs <carpeta> [id ...]')
const ids = pedidos.length
  ? pedidos
  : fs.readdirSync(`${REPO}_contenido/simulacros`).filter(f => f.endsWith('.json')).map(f => f.replace(/\.json$/, ''))

const { ctx, page, errores } = await abrir()
const m = marcador()
try {
  for (const id of ids) {
    errores.splice(0)
    await ir(page, `/simulacro/${id}`)
    await page.locator('.problema-card').first().waitFor({ timeout: 15000 }).catch(() => {})
    const tarjetas = await page.locator('.problema-card').count()
    const vacias = await page.locator('.problema-card').evaluateAll(cs =>
      cs.map((c, i) => [i + 1, c.querySelector('.problema-content')?.innerText.trim().length ?? 0])
        .filter(([, n]) => n < 15).map(([i]) => i))
    const error = (await page.locator('body').innerText()).match(/❌ Error[^\n]*\n+[^\n]*/)?.[0]
    const deConsola = [...new Set(errores.splice(0))]
    const mal = deConsola.length || vacias.length || error || !tarjetas
    if (mal) await page.screenshot({ path: `${out}/${id}.png`, fullPage: true })
    m.revisa(!mal, `${id}: ${tarjetas} tarjetas` +
      (vacias.length ? ` · casi vacías: ${vacias.join(',')}` : '') +
      (error ? ` · ${error.replace(/\n+/g, ' ')}` : '') +
      (deConsola.length ? `\n      ${deConsola.slice(0, 4).join('\n      ')}` : ''))
  }
} finally {
  await ctx.close()
}
m.terminar()

/**
 * Pinta misiones con el JSON del DISCO, sin Firestore y sin sesión: para revisar
 * contenido ANTES de subirlo. No puede escribir (Chrome limpio, sin cuenta).
 * Usa el MisionRenderer real de la app, con los estilos globales.
 *
 *   node scripts/qa-pantalla/ver-mision.mjs <carpeta> <ruta/del.json> [id-mision ...]
 *
 * `mini-story` y `true-or-false` se avanzan paso a paso con una captura cada uno;
 * de los demás tipos se captura la primera pantalla. `QA_CELULAR=1` para 390×844.
 * `QA_TEMA=guerreras` (o espacial, pizarron…) pinta con ese tema: los oscuros aclaran el texto.
 */
import fs from 'node:fs'
import path from 'node:path'
import { playwright, carpeta, exigirServidor, marcador, BASE, REPO } from './lib.mjs'

const uso = 'ver-mision.mjs <carpeta> <ruta/del.json> [id-mision ...]'
const [salida, archivo, ...ids] = process.argv.slice(2)
if (!archivo) {
  console.error(`Uso: ${uso}`)
  process.exit(2)
}
const out = carpeta(salida, uso)
const doc = JSON.parse(fs.readFileSync(path.resolve(REPO, archivo), 'utf8'))
const todas = doc.misiones || doc.problemas || [] // un simulacro trae `problemas`
const misiones = ids.length ? todas.filter(x => ids.includes(x.id)) : todas
if (!misiones.length || (ids.length && misiones.length !== ids.length)) {
  throw new Error(`En ${archivo} no están esas misiones. Hay: ${todas.map(x => x.id).join(', ') || '(ninguna)'}`)
}

await exigirServidor()
const celular = !!process.env.QA_CELULAR
const tema = process.env.QA_TEMA || ''
const browser = await playwright().chromium.launch({ channel: 'chrome', headless: true })
const m = marcador()

try {
  for (const [n, mision] of misiones.entries()) {
    const id = mision.id || `mision-${n + 1}`
    const ctx = await browser.newContext({ viewport: celular ? { width: 390, height: 844 } : { width: 1280, height: 900 }, hasTouch: celular, isMobile: celular })
    const page = await ctx.newPage()
    const errores = []
    page.on('pageerror', e => errores.push(e.message.slice(0, 160)))
    page.on('response', r => { if (r.request().resourceType() === 'image' && r.status() >= 400) errores.push(`imagen ${r.status()} ${r.url()}`) })
    await page.goto(`${BASE}/login`, { waitUntil: 'load' })

    await page.evaluate(async ({ mision, materia, tema }) => {
      // Las mismas URLs (con ?v=hash) que usa la app: otra copia de React rompe los hooks.
      const fuente = async ruta => (await fetch(ruta)).text()
      const main = await fuente('/src/main.jsx')
      const app = await fuente('/src/App.jsx')
      const url = (src, re) => src.match(re)[1]
      const React = (await import(url(main, /from "([^"]*\/react\.js[^"]*)"/))).default
      const rdc = await import(url(main, /from "([^"]*react-dom_client\.js[^"]*)"/))
      const createRoot = rdc.createRoot ?? rdc.default.createRoot
      const { BrowserRouter } = await import(url(app, /from "([^"]*react-router-dom[^"]*)"/))
      const { AuthProvider } = await import('/src/hooks/useAuth.jsx')
      await import('/src/styles/themes.css')
      const { default: MisionRenderer } = await import('/src/components/aventura/MisionRenderer.jsx')
      // Como PageWrapper: el tema va en un div que envuelve la pantalla
      document.body.innerHTML = tema
        ? `<div data-theme="${tema}" style="background:#2a1745;min-height:100vh"><div id="qa-root" style="max-width:900px;margin:0 auto;padding:16px"></div></div>`
        : '<div id="qa-root" style="max-width:900px;margin:0 auto;padding:16px;background:#fff"></div>'
      const h = React.createElement
      createRoot(document.getElementById('qa-root')).render(
        h(BrowserRouter, null, h(AuthProvider, null, h(MisionRenderer, { mision, materia, onCompletar: () => {} })))
      )
    }, { mision, materia: doc.materia, tema })

    const foto = async (sufijo = '') => {
      await page.waitForFunction(() => {
        const raiz = document.getElementById('qa-root')
        return raiz?.innerText.trim() && !/Cargando/.test(raiz.innerText) && [...raiz.querySelectorAll('img')].every(i => i.complete)
      }, null, { timeout: 30000 }).catch(() => errores.push('no terminó de cargar en 30 s'))
      await page.waitForTimeout(500)
      await page.screenshot({ path: `${out}/${id}${sufijo}.png`, fullPage: true })
    }

    try {
      if (mision.tipo === 'mini-story') {
        for (const [k, parrafo] of mision.parrafos.entries()) {
          await foto(`-${String(k + 1).padStart(2, '0')}`)
          await page.getByRole('button', { name: /Ya lo leí|I read it/ }).click()
          for (const q of parrafo.preguntas || []) {
            if (q.tipo === 'fill-the-gap') await page.locator('.ms-option').nth(q.respuesta).click()
            else await page.locator(q.correcto ? '.ms-tof-correct' : '.ms-tof-incorrect').click()
            await page.locator('.ms-btn-next').click()
          }
        }
      } else if (mision.tipo === 'true-or-false') {
        for (const [k, reto] of mision.retos.entries()) {
          await foto(`-${String(k + 1).padStart(2, '0')}`)
          await page.locator(reto.correcto ? '.tof-answer.tof-correct' : '.tof-answer.tof-incorrect').click()
          await page.locator('.tof-btn-next').click()
        }
      } else {
        await foto()
      }
    } catch (e) {
      errores.push(`se atoró: ${e.message.split('\n')[0]}`)
      await page.screenshot({ path: `${out}/${id}-atorado.png`, fullPage: true })
    }
    const texto = await page.locator('#qa-root').innerText().catch(() => '')
    if (/Tipo de misión no reconocido|Algo salió mal/.test(texto)) errores.push(texto.match(/Tipo de misión no reconocido|Algo salió mal/)[0])
    m.revisa(!errores.length, `${id} (${mision.tipo})${errores.length ? `\n      ${[...new Set(errores)].slice(0, 5).join('\n      ')}` : ''}`)
    await ctx.close()
  }
} finally {
  await browser.close()
}
m.terminar()

/**
 * Recorre pantallas con la sesión de pruebas y toma capturas.
 * Navega y da los clics que se le piden: no pedir clics en botones que guardan.
 * ⚠️ Abrir `/aventura/<id>` ya escribe «iniciado» en el perfil de pruebas.
 *
 *   MSYS_NO_PATHCONV=1 node scripts/qa-pantalla/recorre.mjs <carpeta> <nombre=/ruta[#clic>clic]> ...
 *
 *   inicio=/dashboard
 *   geo=/dashboard#Geo
 *   banderas=/dashboard?filtro=geografia-banderas
 *   album=/banderas/album
 *
 * `QA_ALTO=2000` ventana alta · `QA_CELULAR=1` 390×844 · `QA_TEXTO=1` imprime el texto.
 */
import { abrir, ir, listo, carpeta, textoPagina } from './lib.mjs'

const uso = 'recorre.mjs <carpeta> <nombre=/ruta[#clic>clic]> ...'
const [salida, ...destinos] = process.argv.slice(2)
if (!destinos.length) {
  console.error(`Uso: ${uso}`)
  process.exit(2)
}
const out = carpeta(salida, uso)
const { ctx, page, errores } = await abrir({ alto: Number(process.env.QA_ALTO || 1000) })
try {
  for (const d of destinos) {
    // Cortar solo en el primer «=»: las rutas llevan `?filtro=…`.
    const nombre = d.slice(0, d.indexOf('='))
    const [ruta, clics] = d.slice(d.indexOf('=') + 1).split('#')
    errores.splice(0)
    await ir(page, ruta)
    for (const etiqueta of clics ? clics.split('>') : []) {
      const intentos = [
        page.getByRole('button', { name: etiqueta, exact: true }),
        page.getByText(etiqueta, { exact: true }),
        page.getByRole('button', { name: etiqueta }),
      ]
      let hecho = false
      for (const loc of intentos) {
        hecho = await loc.filter({ visible: true }).first().click({ timeout: 3000 }).then(() => true).catch(() => false)
        if (hecho) break
      }
      if (!hecho) throw new Error(`${nombre}: no encuentro dónde dar clic en «${etiqueta}»`)
      await listo(page)
    }
    await page.screenshot({ path: `${out}/${nombre}.png`, fullPage: true })
    console.log(`${nombre}: ${page.url()}`)
    if (process.env.QA_TEXTO) console.log(`   ${await textoPagina(page)}`)
    for (const e of [...new Set(errores.splice(0))]) console.log(`   ✗ ${e}`)
  }
} finally {
  await ctx.close()
}

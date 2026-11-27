/**
 * Versión impresa de los simulacros (solo lee). Para cada uno abre /simulacro/:id/imprimir,
 * genera el PDF carta y revisa que examen, hoja y clave estén completos y que la clave
 * coincida con la calificación real de la app (utils/calificar.js).
 *
 *   node scripts/qa-pantalla/simulacros-imprimir.mjs <carpeta-de-salida> [id ...]   (sin ids: todos)
 */
import fs from 'node:fs'
import { abrir, ir, carpeta, marcador, REPO } from './lib.mjs'
import { esRespuestaCorrecta, seleccionOM } from '../../chuy-react-app/src/utils/calificar.js'

const [salida, ...pedidos] = process.argv.slice(2)
const out = carpeta(salida, 'simulacros-imprimir.mjs <carpeta-de-salida> [id ...]')
const DIR = `${REPO}_contenido/simulacros`
const ids = pedidos.length ? pedidos : fs.readdirSync(DIR).filter(f => f.endsWith('.json')).map(f => f.replace(/\.json$/, ''))

// Clave esperada, calculada SIN utils/imprimir.js: la opción que la app califica como
// acierto, o la cara del cubo (orden de lectura fila→columna) cuyo id es la respuesta.
const letra = i => String.fromCharCode(65 + i)
function letraEsperada(p) {
  if (p.tipo === 'opcion-multiple') {
    const k = p.opciones.findIndex((o, i) => esRespuestaCorrecta(p, seleccionOM(p, o, i)))
    return k >= 0 ? letra(k) : '?'
  }
  if (p.tipo === 'desarrollo-cubos') {
    const caras = [...p.datos_cubo.caras].sort((a, b) => a.fila - b.fila || a.columna - b.columna)
    return letra(caras.findIndex(c => c.id === p.respuesta))
  }
  return null
}

const { ctx, page, errores } = await abrir({ ancho: 1100 })
const m = marcador()
try {
  for (const id of ids) {
    const json = JSON.parse(fs.readFileSync(`${DIR}/${id}.json`, 'utf8'))
    const items = json.problemas || json.misiones
    const N = items.length
    errores.splice(0)
    await page.emulateMedia({ media: 'screen' })
    await ir(page, `/simulacro/${id}/imprimir`)
    await page.locator('.seccion-examen .pregunta-impresa').first().waitFor({ timeout: 30000 })
    await page.waitForTimeout(800)
    await page.emulateMedia({ media: 'print' })

    const r = await page.evaluate(() => {
      const q = s => [...document.querySelectorAll(s)]
      return {
        preguntas: q('.seccion-examen .pregunta-impresa').length,
        noImprimibles: q('.pi-no-imprimible').map(e => e.innerText),
        hoja: q('.hoja-fila').length,
        clave: q('.clave-fila').map(f => f.querySelector('.clave-letra')?.innerText.trim() ?? null),
        textoExamen: document.querySelector('.seccion-examen').innerText.toUpperCase(),
        barraVisible: q('.solo-pantalla').some(e => getComputedStyle(e).display !== 'none'),
        burbujas: q('.hoja-fila').map(f => f.querySelectorAll('.hoja-burbuja').length),
      }
    })
    const pdf = `${out}/${id}.pdf`
    await page.pdf({ path: pdf, format: 'Letter', preferCSSPageSize: true, printBackground: true })
    const paginas = (fs.readFileSync(pdf, 'latin1').match(/\/Type\s*\/Page[^s]/g) || []).length

    const problemas = []
    if (r.preguntas !== N) problemas.push(`${r.preguntas}/${N} preguntas en el examen`)
    if (r.hoja !== N) problemas.push(`${r.hoja}/${N} filas en la hoja`)
    if (r.clave.length !== N) problemas.push(`${r.clave.length}/${N} filas en la clave`)
    if (r.noImprimibles.length) problemas.push(`no imprimibles: ${r.noImprimibles.join('; ')}`)
    if (r.barraVisible) problemas.push('la barra de pantalla sale en la impresión')
    items.forEach((p, i) => {
      const esperada = letraEsperada(p)
      if (esperada && r.clave[i] !== esperada) problemas.push(`#${i + 1} ${p.id}: clave «${r.clave[i]}», calificar.js dice «${esperada}»`)
      const burbujas = p.tipo === 'opcion-multiple' ? p.opciones.length : p.tipo === 'desarrollo-cubos' ? p.datos_cubo.caras.length : 0
      if (r.burbujas[i] !== burbujas) problemas.push(`#${i + 1}: ${r.burbujas[i]} burbujas, esperaba ${burbujas}`)
      if (p.tipo === 'palabra-del-dia' && r.textoExamen.replace(/\s+/g, '').includes(String(p.palabra).toUpperCase())) {
        problemas.push(`#${i + 1}: el examen revela la palabra «${p.palabra}»`)
      }
    })
    const deConsola = errores.splice(0)
    if (deConsola.length) problemas.push(`errores de página: ${[...new Set(deConsola)].join(' | ')}`)
    m.revisa(!problemas.length, `${id}: ${N} preguntas, ${paginas} páginas${problemas.length ? `\n      ${problemas.join('\n      ')}` : ''}`)
  }
} finally {
  await ctx.close()
}
m.terminar()

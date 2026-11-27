/**
 * Humo: ¿hay sesión de pruebas y abren las pantallas principales sin errores?
 * No contesta ni abre aventuras: solo navega. Lo primero que se corre, siempre.
 *
 *   node scripts/qa-pantalla/humo.mjs <carpeta-de-capturas>
 */
import fs from 'node:fs'
import { abrir, ir, listo, carpeta, marcador, textoPagina, REPO } from './lib.mjs'

const out = carpeta(process.argv[2], 'humo.mjs <carpeta-de-capturas>')
const { ctx, page, errores } = await abrir()
const m = marcador()
const foto = nombre => page.screenshot({ path: `${out}/${nombre}.png`, fullPage: true })
const sinErrores = nombre => {
  const e = [...new Set(errores.splice(0))]
  return m.revisa(!e.length, `${nombre}${e.length ? `\n      ${e.slice(0, 4).join('\n      ')}` : ''}`)
}

try {
  await ir(page, '/dashboard')
  const materias = await page.locator('.materia-btn').count()
  m.revisa(materias >= 7, `dashboard: ${materias} materias`)
  // Los botones del inicio que no son de materia: se tocan solo si están a la vista.
  const pestana = async texto => {
    const t = page.locator('.tab-btn:visible', { hasText: texto }).first()
    if (!(await t.count())) return false
    await t.click()
    await listo(page)
    return true
  }
  for (let i = 0; i < materias; i++) {
    const boton = page.locator('.materia-btn').nth(i)
    const nombre = (await boton.locator('.materia-label').innerText()).trim()
    await boton.click()
    await listo(page)
    await foto(`inicio-${nombre}`)
    // En el inicio con pestañas «Hoy / Explorar», los tipos de juego están en Explorar.
    if (await pestana('Explorar')) await foto(`explorar-${nombre}`)
    await pestana('Accesos')
    const tarjetas = await page.locator('.tipo-juego-card:visible').count()
    const conContenido = await page.locator('.tipo-juego-card:not(.sin-contenido):visible').count()
    const fallo = (await page.locator('.error-container:visible').allInnerTexts()).join(' ')
    m.revisa(conContenido > 0 && !fallo, `${nombre}: ${conContenido} de ${tarjetas} tipos con contenido${fallo ? ` · ${fallo}` : ''}`)
    sinErrores(`${nombre}: sin errores de consola`)
  }

  for (const [nombre, ruta] of [['observatorio', '/observatorio'], ['album', '/banderas/album'], ['perfil', '/perfil'], ['peques', '/peques']]) {
    await ir(page, ruta)
    await foto(nombre)
    const texto = await textoPagina(page, 200)
    m.revisa(page.url().includes(ruta) && texto.length > 20, `${ruta} abre`)
    sinErrores(`${ruta} sin errores de consola`)
  }

  const simulacro = fs.readdirSync(`${REPO}_contenido/simulacros`).filter(f => f.endsWith('.json')).sort().at(-1).replace(/\.json$/, '')
  await ir(page, `/simulacro/${simulacro}`)
  await foto('simulacro')
  const preguntas = await page.locator('.problema-card').count()
  m.revisa(preguntas > 0, `/simulacro/${simulacro}: ${preguntas} preguntas`)
  sinErrores('simulacro sin errores de consola')
} finally {
  await ctx.close()
}
m.terminar()

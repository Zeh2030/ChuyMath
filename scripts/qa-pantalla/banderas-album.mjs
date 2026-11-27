/**
 * Álbum de banderas del perfil de pruebas: leerlo, simular «otro día», borrarlo y capturarlo.
 * `ayer` y `borrar` ESCRIBEN (el candado de `abrir()` solo deja la cuenta de pruebas).
 *
 *   node scripts/qa-pantalla/banderas-album.mjs leer
 *   node scripts/qa-pantalla/banderas-album.mjs ayer <clave,clave>     agrega «ayer» a sus días
 *   node scripts/qa-pantalla/banderas-album.mjs borrar                 borra colección y diseños
 *   node scripts/qa-pantalla/banderas-album.mjs capturas <carpeta>     álbum, repaso y taller
 */
import { abrir, ir, carpeta, conFirestore } from './lib.mjs'

const uso = 'banderas-album.mjs <leer | ayer clave,clave | borrar | capturas carpeta>'
const [accion = 'leer', argumento] = process.argv.slice(2)
if (!['leer', 'ayer', 'borrar', 'capturas'].includes(accion) || (accion === 'ayer' && !argumento)) {
  console.error(`Uso: ${uso}`)
  process.exit(2)
}
const out = accion === 'capturas' ? carpeta(argumento, uso) : null

const { ctx, page, errores, perfil } = await abrir()
try {
  if (accion === 'leer') {
    const r = await conFirestore(page, async (fsdk, db, id) => {
      const d = (await fsdk.getDoc(fsdk.doc(db, 'profiles', id))).data() || {}
      return { coleccion: d.banderasColeccion || {}, propias: (d.banderasPropias || []).length }
    }, perfil.id)
    const filas = Object.entries(r.coleccion).map(([k, v]) => `${k}: ✓${v.aciertos || 0} ✗${v.fallos || 0} días=${(v.dias || []).join(',')} últimoBien=${v.ultimoBien}`)
    console.log(`${filas.length} banderas · ${r.propias} diseños\n${filas.join('\n')}`)
  } else if (accion === 'ayer') {
    const claves = argumento.split(',').filter(Boolean)
    const d = new Date(Date.now() - 86400000)
    const ayer = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    await conFirestore(page, async (fsdk, db, { id, claves, ayer }) => {
      const cambios = {}
      for (const k of claves) cambios[`banderasColeccion.${k}.dias`] = fsdk.arrayUnion(ayer)
      await fsdk.updateDoc(fsdk.doc(db, 'profiles', id), cambios)
    }, { id: perfil.id, claves, ayer })
    console.log(`«${ayer}» agregado a: ${claves.join(', ')}`)
  } else if (accion === 'borrar') {
    await conFirestore(page, async (fsdk, db, id) => {
      await fsdk.updateDoc(fsdk.doc(db, 'profiles', id), { banderasColeccion: fsdk.deleteField(), banderasPropias: fsdk.deleteField() })
    }, perfil.id)
    console.log(`banderasColeccion y banderasPropias borrados de «${perfil.nombre}»`)
  } else {
    const foto = async nombre => {
      await page.waitForTimeout(1200)
      await page.screenshot({ path: `${out}/${nombre}.png`, fullPage: true })
    }
    errores.splice(0)
    await ir(page, '/dashboard?filtro=geografia-banderas'); await foto('01-banderas')
    await ir(page, '/banderas/album'); await foto('02-album')
    const huecos = await page.locator('.bn-hueco[data-estado]').evaluateAll(els => els.map(e => `${e.dataset.clave}:${e.dataset.estado}`))
    console.log(`huecos en la página: ${huecos.length} · no nuevos: ${huecos.filter(x => !x.endsWith(':nueva')).join(' ') || '—'}`)
    await page.locator('.bn-pestana').nth(1).click(); await foto('03-album-europa')
    await ir(page, '/banderas/repaso'); await foto('04-repaso')
    await ir(page, '/banderas/taller'); await foto('05-taller')
    console.log(errores.length ? `ERRORES: ${[...new Set(errores)].join(' | ')}` : 'sin errores de página')
  }
} finally {
  await ctx.close()
}

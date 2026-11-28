---
name: publicar-contenido
description: Subir contenido de ChuyMath (aventuras, simulacros, inglés, piano, ciencias, dibujo, geografía, letras, peques) o las reglas de Firestore desde el repo, y ver qué está desfasado entre el disco y la app. Usar SIEMPRE después de crear o corregir un JSON de contenido, antes de dar algo por publicado, cuando algo «no sale en la app» y al cambiar firestore.rules.
---

# Publicar contenido y reglas

El contenido vive en las carpetas `_*` del repo, pero **la app lee Firestore**: editar
un JSON no cambia nada hasta subirlo. Con esto se hace desde aquí, sin entrar a la
consola, y con la misma forma que las skills `datafix` de los otros proyectos:
diagnosticar, ensayar, enseñar, aplicar y comprobar.

## Lo que no se negocia

- **Nunca `--aplicar` sin que el papá vea el ensayo y diga que sí.** Cada vez: un sí
  anterior no cubre otra corrida.
- **Antes de pisar, saber cuál lado es el bueno.** Firestore es lo que ven los niños y
  a veces es lo más nuevo (pasó: 5 simulacros solo existían allá). Mirar
  `git log -- <archivo>` y, si hay duda, `bajar` y comparar.
- **La llave de servicio se salta las reglas de Firestore.** Vive en
  `C:\Proyectos JJCG\chuymath-firebase-admin.json`, fuera del repo (que es público).
  No se lee, no se imprime, no se copia y no se pega en el chat. La usan los scripts.
- **No se tocan datos de niños** (`profiles`, `accounts`, `whitelist`): estos scripts
  solo manejan contenido y reglas.

## Qué hay

| Qué | Dónde |
| --- | --- |
| Scripts | `scripts/publicar-contenido/` (una vez: `npm install` ahí) |
| Cómo queda cada documento | `chuy-react-app/src/utils/prepararContenido.js` (lo usa también `/admin/migracion`) |
| Respaldos | `C:\Proyectos JJCG\chuymath-respaldos\<fecha>\` |
| Reglas | `chuy-react-app/firestore.rules` |

**Sin llave** funcionan `estado`, `bajar` y todos los ensayos de contenido, leyendo con
el navegador de QA: necesitan la app levantada (skill `qa-pantalla`; `QA_SUFIJO=-q2` si
otro chat usa el perfil). Escribir, borrar, restaurar y las reglas piden la llave.

**Conseguir la llave** (el papá, una sola vez): consola de Firebase → proyecto
`chuy-react-app` → Configuración → Cuentas de servicio → «Generar nueva clave privada»,
y guardar el archivo con el nombre y ruta de arriba (sacarlo de Descargas).

## Publicar contenido

```bash
# 1. Qué está desfasado (todo, o una colección). Sale con 1 si hay diferencias.
node scripts/publicar-contenido/contenido.mjs estado geografia

# 2. Ver en pantalla el archivo antes de subirlo (skill qa-pantalla)
node scripts/qa-pantalla/ver-mision.mjs "<dir>" _geografia/…/archivo.json

# 3. Ensayo: corre el validador de la materia y dice qué cambiaría
node scripts/publicar-contenido/contenido.mjs subir _geografia/…/archivo.json

# 4. Con el sí del papá
node scripts/publicar-contenido/contenido.mjs subir _geografia/…/archivo.json --aplicar

# 5. Comprobar: estado limpio y jugarlo
node scripts/publicar-contenido/contenido.mjs estado geografia
node scripts/qa-pantalla/jugar.mjs geografia "<dir>" <id>
```

`subir` acepta varios archivos. Se niega a aplicar si falla el validador, si Firestore
rechazaría el documento o si dos archivos traen versiones distintas del mismo id. Si
fuera a **quitar misiones** que hoy están en Firestore pide además `--permitir-quitar`:
antes de usarlo, decirle al papá cuáles son.

Inglés, dibujo, piano y peques **no tienen validador**: ahí `ver-mision` y `jugar` no
son opcionales.

## Cuando `estado` no coincide

| Dice | Suele ser | Qué hacer |
| --- | --- | --- |
| solo en disco | nunca se subió | `subir` |
| solo en Firestore | se subió sin guardar el archivo, o se renombró | `bajar <col> <id>` y guardarlo; si es un id viejo, `borrar` |
| distinto | cambió un lado | `git log` del archivo; subir, o `bajar` y traerlo al disco |

```bash
node scripts/publicar-contenido/contenido.mjs bajar aventuras <id>
node scripts/publicar-contenido/contenido.mjs borrar aventuras <id>              # ensayo
node scripts/publicar-contenido/contenido.mjs borrar aventuras <id> --aplicar
node scripts/publicar-contenido/contenido.mjs restaurar "<respaldo>/aventuras__<id>.json" [--aplicar]
```

`borrar` solo quita **un** documento que ya no esté en disco. El progreso de los niños
se guarda por id: **cambiar el id de algo es un documento nuevo** (lo ya hecho con el id
viejo no cuenta para el nuevo) y el viejo hay que borrarlo o sale duplicado.

## Reglas de Firestore

```bash
node scripts/publicar-contenido/reglas.mjs ver                 # publicadas vs repo
node scripts/publicar-contenido/reglas.mjs publicar            # ensayo
node scripts/publicar-contenido/reglas.mjs publicar --aplicar  # con el sí del papá
```

Las del repo **reemplazan** a las publicadas: si `ver` muestra líneas que solo están en
lo publicado, alguien las editó en la consola; traerlas al repo antes de publicar.

Una colección de contenido nueva necesita: su bloque en las reglas (y publicarlas), su
nombre en `prepararContenido.js`, su carpeta en `lib.mjs` y lo de `PLAN_MAESTRO.md` §1.

## Trampas que ya costaron

- **Corregir un JSON y no subirlo**: el 2026-11-27 había cambios de agosto y de
  diciembre de 2025 que los niños nunca vieron.
- **En matemáticas el id no es el nombre del archivo** (suele ser la fecha). Manda el `id`.
- **Un `tipo` en el documento de un simulacro lo manda a otra tarjeta** de Accesos Rápidos
  (la app usa `data.tipo` antes que «simulacro»).
- **Al subir un simulacro solo viajan `id`, `titulo`, `descripcion`, `problemas` y los
  datos de examen `grado`, `tiempo_minutos` y `puntos_por_acierto`** (`CAMPOS_SIMULACRO`
  en `prepararContenido.js`); lo demás del archivo se queda en disco.
- **Firestore no admite un arreglo dentro de otro**; el ensayo lo avisa.
- **`_letras/_lote-*.json` repite los archivos sueltos**: tras editar uno,
  `node _letras/_lotes.js`, o `estado` avisa que hay dos versiones.
- **`_contenido/manifest.json` no es contenido** (resto de la app vieja).

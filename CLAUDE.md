# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

ChuyMath («El Mundo de Chuy»): app educativa para los niños de la casa. React 19 + Vite
en `chuy-react-app/`, Firebase (Auth + Firestore), Netlify. **El repo es público.** Al
usuario se le responde en español; la interfaz es español de México (inglés solo en la
materia de inglés).

## Antes de tocar

- El estado real de cada módulo y los pendientes están en `PLAN_MAESTRO.md`. Cada
  materia tiene su `PROGRAMA_*.md` junto a su contenido.
- `arquitectura.md` describe cómo está armada la app (rutas, Firestore, tipos de juego);
  si no coincide con el código, manda el código y se corrige el documento.
- Hay **un solo proyecto de Firebase y es producción**, con el progreso de los niños. No
  hay entorno de pruebas.

## Comandos

Desde `chuy-react-app/` (necesita su `.env` con las `VITE_FIREBASE_*` que lee
`src/services/firebase.js`):

```bash
npm install
npm run dev                          # http://localhost:5173
npm run build
npx eslint src/ruta/Archivo.jsx      # lint de lo tocado
```

`npm run lint` completo cuenta también la caché vieja `.vite/` y trae avisos previos. No
hay pruebas automáticas.

Desde la raíz:

```bash
node _contenido/_valida.mjs          # matemáticas
node _ciencias/_valida.js
node _geografia/_valida.mjs          # con --red prueba además las imágenes
node _letras/_valida.js
node scripts/publicar-contenido/contenido.mjs estado [coleccion]   # disco vs Firestore
```

Inglés, dibujo, piano y peques no tienen validador. `scripts/publicar-contenido/` tiene
sus propias dependencias (`npm install` ahí, una vez).

## Cómo está armado

**El contenido no es parte del build.** Los JSON de las carpetas `_*` viven en el repo,
pero la app lee Firestore: editar uno no cambia nada hasta subirlo, y un cambio solo de
contenido no necesita desplegar.

| Carpeta | Colección |
| --- | --- |
| `_contenido/` (matemáticas) | `aventuras`, `simulacros` |
| `_content/` (inglés) | `ingles` |
| `_piano/`, `_ciencias/`, `_dibujo/`, `_geografia/`, `_letras/`, `_peques/` | la del mismo nombre, sin `_` |

Del documento a la pantalla:

- `src/utils/prepararContenido.js` define cómo queda cada documento en Firestore; lo usan
  `/admin/migracion` y `scripts/publicar-contenido`.
- Una aventura trae `misiones[]`; cada una tiene `tipo`, y
  `src/components/aventura/MisionRenderer.jsx` elige el componente de `tipos/`.
- `pages/Aventura.jsx` busca el id colección por colección (aventuras, ingles, piano,
  ciencias, dibujo, geografia, letras): **un id debe ser único entre todas**, o gana la
  primera.
- Un simulacro se aplana a `problemas[]`. `pages/Simulacro.jsx` pinta cada uno con
  `MisionRenderer` en `modoSimulacro` y califica con `utils/calificar.js`, la misma
  función que usan los validadores.
- Matemáticas es la materia implícita (sin campo `materia`); las demás lo llevan.
- El inicio descarga solo la colección de la materia abierta más `simulacros`
  (`utils/materiaContent.js`).

Cuentas y progreso (`hooks/useAuth.jsx`): entrar con Google exige estar en `whitelist` o
ser admin; `accounts/{uid}` es el adulto y `profiles/{id}` (con `ownerUid`) cada niño; el
perfil activo va en localStorage. El progreso vive en el documento del perfil, ligado al
**id** del contenido: cambiar un id pierde lo hecho. Las rutas están en `App.jsx` (las
de niños exigen perfil activo; `/admin/*`, solo cuenta).

Cambios que van en varios sitios:

- Tipo de juego nuevo: la lista de la skill `cerrar-funcion` §1.
- Materia nueva: `PLAN_MAESTRO.md` §1 (sin su entrada en `COLECCIONES` de
  `ExplorarTab.jsx`, el inicio truena).
- Tema visual nuevo: cuatro sitios, `PLAN_MAESTRO.md` §2.
- Colección nueva: su bloque en `chuy-react-app/firestore.rules`, y publicarlo.

## Trampas

- Ni lint ni build detectan un componente usado en JSX sin importar: hay que abrir la
  pantalla.
- El traductor de Chrome altera texto suelto (letras, sílabas): `translate="no"`.
- `Dashboard.css` y `Dashboard.enhanced.css` traen estilos globales: no quitar sus
  imports.
- Netlify: no agregar `ignore` en `netlify.toml` (el porqué está en el propio archivo).
- three.js: solo geometría procedural e import perezoso.

## Reglas de trabajo

- **Commit y push solo cuando el usuario lo pida.** Cada push a `main` gasta créditos de
  Netlify. La rama local es `master`: `git push origin master:main`.
- `git add` con rutas explícitas. `.claude/settings.json` bloquea `-A`, `--all`, `.` y el
  push forzado, y pregunta en cada push.
- Repo público: ni llaves, ni correos, ni datos de los niños, ni archivos de otros
  proyectos.
- La llave de servicio de Firebase vive fuera del repo. No se lee ni se imprime; solo la
  usan los scripts.
- Nada con `--aplicar` (subir, borrar, restaurar, reglas) sin mostrar antes el ensayo y
  recibir el sí, cada vez. Los scripts de contenido no tocan `profiles`, `accounts` ni
  `whitelist`.

## Skills

| Cuándo | Skill |
| --- | --- |
| Pantalla nueva o cambiada, antes de pedir que la prueben | `qa-pantalla` |
| Preguntas creadas o corregidas, o auditar una materia | `revisar-contenido` |
| Simulacro nuevo | `crear-simulacro` |
| Subir contenido o reglas; algo «no sale en la app» | `publicar-contenido` |
| Antes de decir «listo» | `cerrar-funcion` |

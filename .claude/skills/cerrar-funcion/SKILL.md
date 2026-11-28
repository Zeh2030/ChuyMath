---
name: cerrar-funcion
description: Lista de salida antes de dar por terminada una función, un arreglo o una tanda de contenido en ChuyMath (código, Firestore, contenido, QA en pantalla, documentos, commit, push, memoria y reporte al papá). Usar SIEMPRE antes de decir «listo», de pedirle al papá que lo pruebe o de pasar a otra tarea.
---

# Cerrar una función

Lo que se olvida es lo que **nada avisa**: el JSON corregido que nunca se subió (los
niños no vieron cambios de agosto durante meses), el código que sigue sin desplegarse,
la regla de Firestore que no se publicó, el plan que sigue diciendo «pendiente». Esta
lista se recorre completa; cada bloque dice cuándo aplica. Lo que no aplica se salta
**diciendo por qué**, no en silencio. No repite procedimientos: remite a la skill de
cada cosa.

## 1 · Código

Aplica si se tocó `chuy-react-app/` o `scripts/`.

- [ ] `npx eslint <archivos tocados>` (desde `chuy-react-app/`): nada nuevo. Un archivo
      puede traer avisos viejos; se comparan con los de antes del cambio.
- [ ] `npm run build` pasa.
- [ ] En `scripts/` no hay lint ni build: `node --check <archivo>` y correrlo (en ensayo
      si escribe).
- [ ] Ni lint ni build garantizan que un componente usado en JSX esté importado: la
      pantalla se abre de verdad (§4).
- [ ] No hay pruebas automáticas. Un arreglo se comprueba reproduciendo el fallo antes
      y después; si la lógica es pura (`calificar.js`, `temario.js`), con un script
      corto de node en el scratchpad.
- [ ] Texto que ven los niños: español de México (inglés solo en la materia de inglés).
- [ ] Letra, sílaba o palabra suelta que se debe leer tal cual: `translate="no"` (el
      traductor de Chrome ya convirtió una «U» en «tú»).

**Tipo de juego (misión) nuevo.** Además, en el mismo cambio:

- [ ] Registrado en `MisionRenderer.jsx`.
- [ ] Validador de la materia (`_*/_valida*`).
- [ ] Solucionador en `scripts/qa-pantalla/jugar.mjs`.
- [ ] Extractor en `scripts/revisar-contenido/piezas.mjs` (o cuenta en `cuentas.mjs`).
- [ ] Si sale en simulacros: `utils/calificar.js` y `components/imprimir/PreguntaImpresa.jsx`.

## 2 · Firestore

Aplica si cambiaron las reglas, nació una colección o cambió cómo se guarda algo.

- [ ] Reglas: `reglas.mjs publicar` (ensayo, el sí y `--aplicar`), **antes** de subir el
      código que las necesita (skill `publicar-contenido`).
- [ ] Colección de contenido nueva: reglas, `prepararContenido.js`,
      `scripts/publicar-contenido/lib.mjs` y `PLAN_MAESTRO.md` §1.
- [ ] Hay un solo proyecto de Firebase y ahí está el progreso de los niños: lo que se
      guarda distinto debe seguir leyendo lo ya guardado.
- [ ] Cambiar el `id` de un contenido lo vuelve nuevo: se pierde lo ya hecho y hay que
      borrar el viejo.

## 3 · Contenido

Aplica si se creó o cambió un JSON de las carpetas `_*`.

- [ ] Validador de la materia (inglés, dibujo, piano y peques no tienen).
- [ ] Skill `revisar-contenido`: las claves, a ciegas. Lo que se corrija después de la
      revisión se dice que no volvió a pasar por ella.
- [ ] Visto en pantalla desde el disco (`ver-mision.mjs`).
- [ ] Skill `publicar-contenido`. **No está terminado hasta que `estado` coincide** y se
      jugó desde la app. Si el papá no ha dicho que sí, decir claro «falta subirlo».

## 4 · QA en pantalla

Aplica si tiene pantalla → skill `qa-pantalla`, **antes** de pedirle nada al papá.

- [ ] La pantalla o el flujo que cambió, con clics, y `humo.mjs` si se tocó algo
      compartido.
- [ ] En celular (`QA_CELULAR=1`).
- [ ] CSS nuevo: con las variables de `styles/themes.css`, mirado también en un tema
      oscuro.
- [ ] Ruta o sección nueva: qué ve un perfil `esPeque` y qué pasa al cambiar de perfil.
- [ ] Lo que solo el papá puede juzgar (si el niño entiende y le gusta, voz, música,
      piano real, dedo en la tableta, papel) se le pide como casos concretos, no
      «revísalo».

## 5 · Documentos

Siempre.

- [ ] `PLAN_MAESTRO.md`: la sección del tema y «Orden de pendientes» dicen el estado
      real, con fecha.
- [ ] `README.md` y `arquitectura.md` solo si cambió algo que describen (materias,
      colecciones, estructura, despliegue).
- [ ] Una trampa que costó tiempo → a la skill que corresponde o a «Notas operativas»,
      no solo a la memoria.

## 6 · Commit y push

**Solo cuando el papá lo pida**: cada push a `main` gasta créditos de Netlify y él
agrupa los suyos.

- [ ] `git add` con rutas explícitas. Nunca `.` ni `-A`.
- [ ] El repo es **público**: ni llaves, ni correos, ni datos de los niños, ni archivos
      de otros proyectos. Revisar los archivos nuevos antes de agregarlos.
- [ ] Mensaje en español: qué cambia y por qué.
- [ ] Orden: reglas publicadas → push. Siempre `git push origin master:main`.
- [ ] Netlify no se puede comprobar desde aquí: decirle qué mirar en la app para saber
      que ya se desplegó. Cambios solo de contenido no necesitan push para verse.

## 7 · Memoria

Siempre.

- [ ] La ficha del tema dice el estado real con fecha absoluta y commit; lo pendiente y
      de quién depende. Sin copiar lo que ya dice git.

## 8 · El reporte al papá

- Qué se hizo, en sus palabras.
- **Dónde está cada cosa**: ya en la app, solo en el disco, en commit o desplegada.
- Qué se comprobó y qué **no** (una captura no prueba un flujo).
- Lo que necesita su decisión, en preguntas concretas.

---
name: revisar-contenido
description: Revisar que el contenido de ChuyMath sea CORRECTO (claves, preguntas bien planteadas y datos ciertos), cosa que los validadores no miran. Usar SIEMPRE después de crear o corregir preguntas y antes de subirlas, al recibir contenido hecho por otra IA, cuando un niño dice «la app me dice que está mal» y para auditar una materia o los simulacros antes de un concurso.
---

# Revisar contenido

Los validadores (`_*/_valida*`) comprueban formato y que la app califique como dice la
clave. **No comprueban que la clave sea verdad.** Ya pasó: letras que no alcanzan para
escribir la palabra, y unos 50 datos falsos o preguntas regaladas en geografía.

Va **antes** de `publicar-contenido`.

## Lo que no se negocia

- **Quien resuelve no ve la clave.** Se le da solo la carpeta `ciego/`, a un agente
  nuevo (no `fork`, que hereda lo que ya viste). Si tú ya leíste el archivo, tu opinión
  no cuenta como revisión a ciegas.
- **Una discrepancia no es un error hasta comprobarla.** El agente también se equivoca:
  cada una se resuelve a mano, y se dice quién tenía razón.
- **Decir qué quedó sin revisar** (lo imprimen los scripts: fuera de alcance, sin
  extractor, imágenes que no cargaron) y cuánto no se verificó de los datos.
- **Revisar no es corregir.** Se entrega el informe; el contenido se cambia si el papá
  lo pide, y se sube con `publicar-contenido` (ensayo y su sí).

## Alcance

Por omisión, **lo nuevo o cambiado** (`git status`, `git diff --name-only`). Una materia
entera o los simulacros, solo si lo piden: los agentes gastan.

## 1 · Cuentas (gratis, siempre)

```bash
node scripts/revisar-contenido/cuentas.mjs <archivo|carpeta> …
```

Calcula las claves que no necesitan juicio: operaciones, fracciones, áreas, ángulos,
notas musicales, sílabas, anagramas, juegos de Peques, criptoaritméticas con más de una
solución, y respuestas que siempre caen en la misma posición donde el juego no revuelve.

## 2 · A ciegas

```bash
S="$(cygpath -m "<scratchpad>")/rev"      # fuera del repo
node scripts/revisar-contenido/ciego.mjs preparar "$S" <archivo|carpeta> …
```

Deja hojas de ~70 preguntas en `$S/ciego/` y las claves en `$S/clave/`. Un agente
`general-purpose` por cada 150 preguntas más o menos, con este encargo (rellenar lo que
va entre `<>`):

> Vas a resolver A CIEGAS preguntas de <materia> para <edad y nivel del niño>. El objetivo
> es cazar errores en la clave: tu solución se comparará por programa con una clave que no
> debes ver. Lee SOLO <rutas de sus hojas> y las imágenes que citan. No abras otra carpeta
> ni busques en el disco o el repositorio: ver la clave anula la revisión. Haz la cuenta o
> el razonamiento, no adivines; en las de figuras, mira la imagen. Si una pregunta está mal
> (ambigua, dos correctas o ninguna, falta información, la figura no corresponde, la
> respuesta se regala, o confundiría a un niño de esa edad), contesta tu mejor opción y
> explícalo en «problema». Marca solo problemas reales. Escribe <$S/ciego/respuestas-X.json>
> así: {"P001": {"r": 2}, "P002": {"r": "14", "problema": "…"}}. Comprueba que estén todas.

```bash
node scripts/revisar-contenido/ciego.mjs comparar "$S"    # informe en $S/comparacion.md
node scripts/revisar-contenido/ciego.mjs ver "$S" P012 P045 # figuras de esas, para comprobarlas
```

En las de dibujo no siempre basta la lámina: leer las coordenadas del SVG (puntos,
manecillas, recorridos) cuando a ese tamaño no se distinguen.

## 3 · Datos (geografía, ciencias, música)

`preparar` junta en `ciego/datos-N.md` las frases que afirman algo del mundo. Otro agente
las verifica con búsqueda en internet:

> Verifica cada frase de <ruta>. Para cada una: «cierta», «falsa», «discutible» o «no
> verificable», con la fuente (organismo oficial, enciclopedia o museo) y, si no es cierta,
> la corrección. No des por buena una frase porque suena bien: lo que no encuentres es
> «no verificable». Ojo con superlativos («el más grande»), cifras, fechas y «el único».
> Entrega solo las que no sean «cierta», y cuántas revisaste de cuántas.

Los ids `D001…` llevan a su archivo en `clave/clave.json`.

## 4 · Informe al papá

Ordenado por lo que más le pega al niño:

1. No se puede contestar o la clave está mal (la app le dice «mal» a lo correcto).
2. Dos respuestas correctas.
3. Dato falso.
4. Se regala la respuesta, o redacción que confunde.

De cada uno: archivo, la pregunta, qué dice, qué debería decir y cómo se comprobó. Aparte
y en una línea, las falsas alarmas del agente. Si el archivo ya está publicado, decirlo:
los niños lo están viendo así.

## Después de corregir

Volver a correr `cuentas.mjs` y el validador de la materia, ver la pregunta en pantalla
(`qa-pantalla`, `ver-mision.mjs`) y subir con `publicar-contenido`.

## Límites

- **Fuera de alcance:** mapas de ruta (`navegacion-mapa`, los comprueba el validador) y
  retos dentro de la escena 3D (`sistema-solar`, jugarlos).
- **Un tipo de juego nuevo** sale como «sin extractor»: agregarlo en
  `scripts/revisar-contenido/piezas.mjs`, copiando a la hoja **solo lo que el componente
  enseña antes de contestar**, o en `cuentas.mjs` si se puede calcular.
- **No mide si la pregunta es adecuada** para el niño más allá de lo que el agente note, ni
  prueba que el juego funcione: eso es `qa-pantalla`.
- Necesita `playwright-core` (el mismo de `qa-pantalla`), sin sesión ni servidor.

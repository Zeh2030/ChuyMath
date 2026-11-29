// Genera las aventuras de "Entrenamiento Olímpico" (3.º): los temas del Filtro 3 que el
// niño necesitó guiados o no supo (2026-11-28): «si todos fueran…» (P2, P7), combinaciones
// (P5), área del triángulo (P8) y repaso de cajas, compras, perímetro y triángulos (P3, P4,
// P10, P12). Cada problema se parte en pasos; al final se resuelve solo.
//
// En aventura, la explicación de error sale ANTES de reintentar: es una pista del método,
// nunca el número. Cada clave se recalcula aquí (assert).
// Uso (desde la raíz): node _contenido/generadores/entrenamiento-olimpico.mjs
// Después: node _contenido/_valida.mjs, revisar-contenido (a ciegas) y publicar-contenido.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { contarTriangulos } from './contar-triangulos.mjs';
import {
  triangulo, rectangulo, figuraL, casita, tresCuadrados, gusano, paquetes, figuraSegmentos,
  tabla, dataUri, cuadriculaRect, trianguloEnRectangulo, arbol, filasPosibles, saludos,
} from './dibujos.mjs';

const salida = process.argv[2] || fileURLToPath(new URL('../aventuras', import.meta.url));
const assert = (cond, msg) => { if (!cond) throw new Error('CLAVE MAL: ' + msg); };
const FECHA = '2026-11-28';

// cabezas y patas por fuerza bruta: ¿cuántos del tipo B? (solución única)
const cuantosB = (pa, pb, total, patas) => {
  const sol = [];
  for (let b = 0; b <= total; b++) if ((total - b) * pa + b * pb === patas) sol.push(b);
  assert(sol.length === 1, `${sol.length} soluciones`);
  return sol[0];
};

// Un paso (ejercicio de operaciones). `pista` = lo que ve al fallar (sin el número).
const paso = (pregunta, respuesta, bien, pista, extra = {}) =>
  ({ pregunta, ...extra, respuesta: String(respuesta), explicacion_correcta: bien, explicacion_incorrecta: pista });

const ops = (id, titulo, instruccion, ejercicios) => ({ id, tipo: 'operaciones', titulo, instruccion, ejercicios });

const lectura = (id, titulo, parrafos) =>
  ({ id, tipo: 'mini-story', titulo, instruccion: 'Lee cada parte y contesta. Es el truco que vas a usar después.', parrafos });

const hueco = (oracion, opciones, respuesta) => ({ tipo: 'fill-the-gap', oracion, opciones, respuesta });
const vf = (oracion, correcto, correccion = '') => ({ tipo: 'true-or-false', oracion, correcto, ...(correccion && { correccion }) });

const aventura = (n, slug, nivel, titulo, descripcion, misiones) =>
  ({ id: `${FECHA}_eo-${n}-${slug}`, tipo: 'entrenamiento-olimpico', nivel, titulo, descripcion, misiones });

// ======================================================================
// EO-1 · «Si todos fueran…» (cabezas y patas, precios de dos tipos)
// ======================================================================
assert(cuantosB(2, 4, 5, 14) === 2, 'lectura EO-1');
const b16 = cuantosB(2, 4, 6, 16); assert(b16 === 2, 'EO1 m2');
const adultos = cuantosB(20, 30, 8, 190); assert(adultos === 3, 'EO1 m3');
const trici = cuantosB(2, 3, 10, 24); assert(trici === 4, 'EO1 m4');
const conejos = cuantosB(2, 4, 9, 26); assert(conejos === 4, 'EO1 m5a');
const de5 = cuantosB(2, 5, 12, 36); assert(de5 === 4, 'EO1 m5b');
const de9 = cuantosB(6, 9, 15, 108); assert(de9 === 6, 'EO1 m5c');

const EO1 = aventura(1, 'si-todos-fueran', 'intermedio', 'Entrenamiento: «Si todos fueran…»',
  'El truco para los problemas de gallinas y borregos, boletos y monedas: imagina que todos son iguales.', [
    lectura('eo1-leccion', 'El truco de «si todos fueran»', [
      { texto: 'En un corral hay gallinas y borregos: 5 cabezas y 14 patas. ¿Cuántos hay de cada uno? Hay un truco muy útil: IMAGINA que todos los animales son del mismo tipo.', emoji: '🐔',
        preguntas: [hueco('El truco es imaginar que todos los animales son ___.', ['del mismo tipo', 'más de 5', 'borregos de 6 patas', 'invisibles'], 0)] },
      { texto: 'Si las 5 cabezas fueran gallinas, habría 5 × 2 = 10 patas. Pero contamos 14: ¡faltan 4 patas!', emoji: '🧮',
        preguntas: [hueco('Si los 5 animales fueran gallinas, habría ___ patas.', ['10', '14', '20', '5'], 0)] },
      { texto: 'Cada vez que cambias una gallina por un borrego aparecen 2 patas más (el borrego tiene 4 y la gallina 2). Para que aparezcan las 4 patas que faltan hay que cambiar 4 ÷ 2 = 2 gallinas por borregos.', emoji: '🐑',
        preguntas: [hueco('Cambiar una gallina por un borrego agrega ___ patas.', ['2', '4', '6', '1'], 0)] },
      { texto: 'Entonces hay 2 borregos y 5 − 2 = 3 gallinas. ¡Siempre comprueba! 3 × 2 + 2 × 4 = 6 + 8 = 14 patas.', emoji: '✅',
        preguntas: [vf('Con 3 gallinas y 2 borregos hay 14 patas.', true)] },
      { texto: 'El mismo truco sirve con dinero: lápices de $50 y de $70, boletos de niño y de adulto, monedas de $2 y de $5. Imagina que TODOS son del más barato, mira cuánto falta y reparte la diferencia.', emoji: '💰',
        preguntas: [vf('Este truco solo sirve con animales.', false, '¡No! Sirve con todo lo que tenga dos tipos: lápices, boletos, monedas, bicicletas y triciclos...')] },
    ]),
    ops('eo1-gallinas', 'Paso a paso: gallinas y borregos', 'Resuelve cada paso. Pulsa Enviar y luego Continuar.', [
      paso('En el corral hay gallinas y borregos: 6 cabezas y 16 patas.\nSi las 6 fueran gallinas, ¿cuántas patas habría?', 12,
        '¡Eso! 6 × 2 = 12 patas.', 'Cada gallina tiene 2 patas: multiplica las 6 cabezas por 2.'),
      paso('Pero hay 16 patas. ¿Cuántas patas faltan?', 4,
        '¡Bien! 16 − 12 = 4 patas faltan.', 'Resta: las patas que hay menos las que habría si todos fueran gallinas.'),
      paso('Cada borrego tiene 2 patas más que una gallina. ¿Cuántos borregos hay?', b16,
        '¡Exacto! 4 ÷ 2 = 2 borregos.', 'Reparte las patas que faltan de 2 en 2: cada borrego pone 2 patas extra.'),
      paso('¿Y cuántas gallinas hay?', 6 - b16,
        '¡Muy bien! 6 − 2 = 4 gallinas. Comprueba: 4 × 2 + 2 × 4 = 16.', 'Son 6 animales en total; quita los borregos.'),
    ]),
    ops('eo1-cine', 'Paso a paso: boletos del cine', 'Ahora con dinero. Mismo truco.', [
      paso('En el cine, el boleto de niño cuesta $20 y el de adulto $30. Fueron 8 personas y pagaron $190.\nSi los 8 fueran niños, ¿cuánto habrían pagado?', 160,
        '¡Eso! 8 × 20 = 160.', 'Imagina que todos pagan boleto de niño: multiplica.', { unidad: 'pesos' }),
      paso('Pero pagaron $190. ¿Cuánto dinero falta?', 30,
        '¡Bien! 190 − 160 = 30.', 'Resta lo que pagaron menos lo que pagarían si todos fueran niños.', { unidad: 'pesos' }),
      paso('Cada adulto paga $10 más que un niño. ¿Cuántos adultos fueron?', adultos,
        '¡Exacto! 30 ÷ 10 = 3 adultos.', 'Reparte el dinero que falta de 10 en 10.'),
      paso('¿Cuántos niños fueron?', 8 - adultos,
        '¡Muy bien! 8 − 3 = 5 niños. Comprueba: 3 × 30 + 5 × 20 = 90 + 100 = 190.', 'Fueron 8 personas en total.'),
    ]),
    ops('eo1-triciclos', 'Con menos ayuda: bicis y triciclos', 'Solo dos pasos esta vez.', [
      paso('En el parque hay bicicletas (2 ruedas) y triciclos (3 ruedas): 10 vehículos y 24 ruedas.\nSi todos fueran bicicletas, ¿cuántas ruedas habría?', 20,
        '¡Eso! 10 × 2 = 20 ruedas.', 'Multiplica los 10 vehículos por las ruedas de una bicicleta.'),
      paso('¿Cuántos triciclos hay?', trici,
        '¡Muy bien! Faltan 24 − 20 = 4 ruedas y cada triciclo tiene 1 rueda más: 4 triciclos.', 'Mira cuántas ruedas faltan y cuántas ruedas de más tiene cada triciclo.'),
    ]),
    ops('eo1-solo', '¡Ahora tú solo!', 'Usa el truco en cada problema. Puedes hacer tus cuentas en el bloc.', [
      paso('En una granja hay patos y conejos. Hay 9 cabezas y 26 patas. ¿Cuántos conejos hay?', conejos,
        '¡Excelente! Si todos fueran patos: 18 patas. Faltan 8, y cada conejo pone 2 más: 4 conejos.', 'Imagina que todos son patos, mira cuántas patas faltan y repártelas.'),
      paso('Ana tiene 12 monedas, unas de $2 y otras de $5, que suman $36. ¿Cuántas monedas de $5 tiene?', de5,
        '¡Excelente! Si todas fueran de $2: $24. Faltan $12, y cada moneda de $5 vale $3 más: 4 monedas.', 'Imagina que todas son de $2. ¿Cuánto falta? Cada moneda de $5 vale $3 más que una de $2.'),
      paso('Mario compró 15 lápices, unos de $6 y otros de $9, y pagó $108. ¿Cuántos lápices de $9 compró?', de9,
        '¡Excelente! Si todos fueran de $6: $90. Faltan $18, y cada lápiz de $9 cuesta $3 más: 6 lápices.', 'Imagina que todos son de $6, mira cuánto falta y reparte de 3 en 3.'),
    ]),
  ]);

// ======================================================================
// EO-2 · Combinaciones
// ======================================================================
const listar = (...grupos) => grupos.reduce((acc, g) => acc.flatMap(a => g.map(x => [...a, x])), [[]]);
assert(listar(['r', 'a'], ['n', 'b', 'g']).length === 6, 'lectura ropa');
for (const n of [1, 2, 3, 4]) assert(listar(...Array(n).fill(['g', 'w'])).length === 2 ** n, 'gusano ' + n);
assert(listar([1, 2, 3], ['a', 'b']).length === 6 && listar([1, 2, 3], ['a', 'b', 'c']).length === 9, 'árbol');
assert(listar([1, 2, 3], [1, 2, 3, 4]).length === 12, 'tortas');
assert(listar(...Array(3).fill(['r', 'v'])).length === 8, 'bandera');
const dosCifras = listar([2, 4, 6], [2, 4, 6]).filter(([a, b]) => a !== b).length; assert(dosCifras === 6, 'cifras');
assert(listar(['a', 's'], [1, 2, 3, 4, 5, 6]).length === 12, 'moneda y dado');
assert(listar(...Array(3).fill(['A', 'B', 'C'])).filter(f => new Set(f).size === 3).length === 6, 'fila de 3');
const pares = (n) => { let k = 0; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) k++; return k; };
assert(pares(4) === 6 && pares(5) === 10 && 4 * 3 === 12 && 4 + 3 === 7, 'saludos y dulces');
const NIÑOS = ['Ana', 'Beto', 'Caro', 'Dani'];
const podio = listar([1, 2, 3, 4], [1, 2, 3, 4]).filter(([a, b]) => a !== b).length; assert(podio === 12, 'podio');

const EO2 = aventura(2, 'combinaciones', 'intermedio', 'Entrenamiento: combinaciones',
  'Contar todas las formas sin que se escape ninguna: listas ordenadas, árboles y la multiplicación.', [
    lectura('eo2-leccion', 'Contar sin que se escape ninguna', [
      { texto: 'Luis tiene 2 playeras (roja y azul) y 3 shorts (negro, blanco y gris). ¿De cuántas formas se puede vestir? Hagamos una lista ORDENADA: primero todo con la playera roja, luego todo con la azul.',
        imagenes: [{ url: dataUri(arbol(['Roja', 'Azul'], ['negro', 'blanco', 'gris'])) }],
        preguntas: [hueco('Con la playera roja hay ___ formas, una por cada short.', ['3', '2', '5', '6'], 0)] },
      { texto: 'Con la roja salen 3 formas y con la azul otras 3: 3 + 3 = 6. Es lo mismo que 2 × 3 = 6. Cuando eliges una cosa Y otra cosa, se MULTIPLICA.', emoji: '✖️',
        preguntas: [hueco('2 playeras y 3 shorts dan ___ formas de vestirse.', ['6', '5', '3', '8'], 0)] },
      { texto: 'Un gusano tiene círculos que se pintan de gris o de blanco. Con 1 círculo hay 2 formas. Con 2 círculos: 2 × 2 = 4. Cada círculo nuevo DUPLICA las formas.',
        imagenes: [{ url: dataUri(gusano(['g', 'w'])) }],
        // El dibujo es el de 2 círculos: la pregunta dice que es OTRO gusano (revisión a ciegas)
        preguntas: [hueco('Si al gusano del dibujo le agregas un círculo más (3 en total), hay ___ formas.', ['8', '6', '9', '3'], 0)] },
      // Antes era un solo párrafo sin ejemplo y no se entendía (2026-11-28): ahora con nombres y la lista.
      { texto: 'Ahora algo distinto: Ana, Beto y Caro se van a formar en fila. Si Ana va primero, ¿quién va en el 2.º lugar? Solo puede ser Beto o Caro, porque Ana ya está formada y no puede estar en dos lugares. El 3.er lugar es para el que sobra.',
        imagenes: [{ url: dataUri(filasPosibles(['Ana', 'Beto', 'Caro'], 'Ana')) }],
        preguntas: [hueco('Si Ana va primero, hay ___ formas de acomodar a los otros dos.', ['2', '3', '1', '6'], 0)] },
      { texto: 'Lo mismo pasa si Beto va primero (2 filas) o si Caro va primero (2 filas): 2 + 2 + 2 = 6 filas. La cuenta rápida es 3 × 2 × 1 = 6: el 1.er lugar tiene 3 opciones, el 2.º ya solo 2 y el 3.º solo 1. Cuando algo NO se puede repetir, las opciones van bajando.',
        imagenes: [{ url: dataUri(filasPosibles(['Ana', 'Beto', 'Caro'])) }],
        preguntas: [vf('Para acomodar a 3 amigos en fila hay 9 formas.', false, 'Son 6: 3 × 2 × 1. No son 3 × 3, porque una persona no puede estar en dos lugares a la vez.')] },
    ]),
    ops('eo2-gusano', 'Paso a paso: el gusano', 'Cada círculo se pinta de gris o de blanco. Ve agregando círculos.', [
      paso('Si el gusano tuviera 1 solo círculo, ¿de cuántas formas se podría pintar?', 2,
        '¡Eso! Gris o blanco: 2 formas.', 'Ese círculo solo puede ser gris o blanco.', { imagen: gusano(['g']) }),
      paso('¿Y si tuviera 2 círculos?', 4,
        '¡Bien! gris-gris, gris-blanco, blanco-gris, blanco-blanco: 2 × 2 = 4.', 'Haz la lista: el primero gris con las 2 opciones del segundo, y luego el primero blanco con las 2 opciones.', { imagen: gusano(['g', 'w']) }),
      paso('¿Y con 3 círculos?', 8,
        '¡Exacto! 4 × 2 = 8. Cada círculo nuevo duplica.', 'Por cada forma de pintar los primeros 2 círculos, el tercero puede ser gris o blanco.', { imagen: gusano(['g', 'w', 'g']) }),
      paso('¿Y con 4 círculos, como el gusano del Filtro 3?', 16,
        '¡Muy bien! 8 × 2 = 16, o sea 2 × 2 × 2 × 2.', 'Duplica lo que salió con 3 círculos.', { imagen: gusano(['g', 'g', 'w', 'w']) }),
    ]),
    ops('eo2-arbol', 'Paso a paso: el árbol de la ropa', 'Mira el árbol: cada playera se junta con cada pantalón.', [
      paso('Sofía tiene 3 playeras y 2 pantalones. ¿Cuántas combinaciones hay con la playera 1?', 2,
        '¡Eso! Con la playera 1 puede usar cualquiera de los 2 pantalones.', 'Sigue las ramas que salen de la playera 1.',
        { imagen: arbol(['Playera 1', 'Playera 2', 'Playera 3'], ['pantalón A', 'pantalón B']) }),
      paso('¿Cuántas combinaciones hay en total?', 6,
        '¡Bien! 3 playeras × 2 pantalones = 6.', 'Cada playera tiene las mismas ramas. Cuenta las puntas del árbol o multiplica.',
        { imagen: arbol(['Playera 1', 'Playera 2', 'Playera 3'], ['pantalón A', 'pantalón B']) }),
      paso('Le regalan otro pantalón y ahora tiene 3. ¿Cuántas combinaciones hay ahora?', 9,
        '¡Excelente! 3 × 3 = 9.', 'Ahora cada playera tiene 3 ramas.'),
    ]),
    ops('eo2-fila', 'Paso a paso: la fila', 'Ana, Beto y Caro se van a formar. Nadie puede estar en dos lugares.', [
      paso('¿Cuántos niños pueden ir en el 1.er lugar?', 3,
        '¡Eso! Cualquiera de los tres puede ir primero.', 'Todavía no se ha formado nadie. ¿Quiénes pueden ir adelante?'),
      paso('Ana ya se formó primero. ¿Cuántos niños pueden ir en el 2.º lugar?', 2,
        '¡Bien! Beto o Caro: Ana ya tiene lugar.', 'Ana ya está formada. ¿Quiénes quedan?'),
      paso('Ana y Beto ya están formados. ¿Cuántos niños pueden ir en el 3.er lugar?', 1,
        '¡Exacto! Solo Caro, la que sobra.', '¿Quién falta por formarse?'),
      paso('¿De cuántas formas se pueden formar los tres? Mira la lista.', 6,
        '¡Muy bien! 3 × 2 × 1 = 6: dos filas empiezan con Ana, dos con Beto y dos con Caro.', 'Cuenta las filas del dibujo, o multiplica las opciones de cada lugar.',
        { imagen: filasPosibles(['Ana', 'Beto', 'Caro']) }),
      paso('En una carrera corren 4 niños. ¿De cuántas formas pueden quedar el 1.er y el 2.º lugar?', podio,
        '¡Excelente! 4 pueden ganar y para el 2.º quedan 3: 4 × 3 = 12.', 'Primero: ¿cuántos pueden ganar? Luego: el ganador ya no puede quedar segundo, ¿cuántos quedan?'),
    ]),
    { id: 'eo2-sumar-o-multiplicar', tipo: 'opcion-multiple', titulo: '¿Sumar o multiplicar?',
      instruccion: 'Piensa antes de contestar.',
      pregunta: 'Una nevería tiene 4 sabores de helado y 2 tipos de cono. Quieres un helado de UN sabor en UN cono. ¿Qué operación da todas las formas posibles?',
      opciones: ['4 + 2', '4 × 2', '4 − 2', '4 + 4'], respuesta: 1,
      explicacion_correcta: '¡Muy bien! Eliges un sabor Y un cono: se multiplica. 4 × 2 = 8 formas.',
      explicacion_incorrecta: 'Piensa en el árbol: cada sabor tiene sus ramas, una por cada cono. ¿Se juntan o se repiten?' },
    // Agregadas el 2026-11-29 para preparar el simulacro de combinaciones: cuándo se SUMA
    // y cuándo el orden NO importa (saludos, partidos de todos contra todos).
    ops('eo2-y-o', '¿«Y» u «O»?', 'Si eliges una cosa Y otra, se multiplica. Si eliges solo UNA, de un grupo O del otro, se suma.', [
      paso('En la tiendita puedes llevarte UN solo dulce: hay 4 paletas distintas y 3 chicles distintos. ¿De cuántas formas puedes elegir tu dulce?', 7,
        '¡Muy bien! Te llevas una paleta O un chicle: 4 + 3 = 7.', 'Solo te llevas un dulce, no una paleta Y un chicle. ¿Juntas los dos grupos o multiplicas?'),
      paso('Ahora sí puedes llevarte una paleta Y un chicle. ¿De cuántas formas puedes elegir?', 12,
        '¡Eso! Una cosa Y otra: 4 × 3 = 12.', 'Por cada paleta, ¿cuántos chicles puedes escoger? Piensa en el árbol.'),
    ]),
    ops('eo2-saludos', 'Paso a paso: los saludos', 'Aquí el orden NO importa: que Ana salude a Beto es el mismo saludo que Beto salude a Ana.', [
      paso('Ana, Beto, Caro y Dani se saludan de mano, cada pareja una sola vez. ¿Con cuántos niños se saluda Ana?', 3,
        '¡Eso! Con Beto, Caro y Dani.', 'Ana se saluda con todos menos con ella misma.', { imagen: saludos(NIÑOS) }),
      paso('Las líneas son los saludos de Ana. ¿Cuántos saludos NUEVOS da Beto?', 2,
        '¡Bien! Con Caro y Dani; con Ana ya se había saludado.', 'Beto ya saludó a Ana. ¿A quiénes le falta?', { imagen: saludos(NIÑOS, [[0, 1], [0, 2], [0, 3]]) }),
      paso('¿Cuántos saludos nuevos da Caro?', 1,
        '¡Exacto! Solo le falta Dani.', '¿A quién no ha saludado todavía Caro?', { imagen: saludos(NIÑOS, [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3]]) }),
      paso('¿Cuántos saludos hubo en total?', pares(4),
        '¡Muy bien! 3 + 2 + 1 = 6. No son 4 × 3 = 12: así cada saludo se contaría dos veces.', 'Suma los saludos nuevos de cada niño, o cuenta las líneas.', { imagen: saludos(NIÑOS, 'todas') }),
      paso('Si fueran 5 niños, ¿cuántos saludos habría?', pares(5),
        '¡Excelente! 4 + 3 + 2 + 1 = 10.', 'El primero saluda a todos los demás, el siguiente a uno menos, y así hasta el último.'),
    ]),
    ops('eo2-solo', '¡Ahora tú solo!', 'Haz una lista o un árbol si lo necesitas.', [
      paso('En la fonda hay 3 tipos de torta y 4 aguas diferentes. ¿De cuántas formas puedes elegir una torta y un agua?', 12,
        '¡Excelente! 3 × 4 = 12.', '¿Eliges una cosa Y otra? Piensa en el árbol.'),
      paso('Una bandera tiene 3 franjas y cada una se pinta de rojo o de verde (se pueden repetir colores). ¿Cuántas banderas diferentes hay?', 8,
        '¡Excelente! 2 × 2 × 2 = 8.', 'Es como el gusano: cada franja tiene 2 opciones.'),
      paso('¿Cuántos números de dos cifras puedes formar con los dígitos 2, 4 y 6, sin repetir dígito en un mismo número?', dosCifras,
        '¡Excelente! 3 opciones para las decenas y 2 para las unidades: 3 × 2 = 6 (24, 26, 42, 46, 62, 64).', 'Haz la lista empezando por los que comienzan con 2, luego con 4 y luego con 6. Ojo: no se repite dígito.'),
      paso('Tiras una moneda (águila o sol) y un dado (del 1 al 6). ¿Cuántos resultados distintos puede haber?', 12,
        '¡Excelente! 2 × 6 = 12.', 'Por cada lado de la moneda, ¿cuántos resultados del dado hay?'),
    ]),
  ]);

// ======================================================================
// EO-3 · Área del triángulo
// ======================================================================
const area = (b, h) => (b * h) / 2;
assert(6 * 4 === 24 && 5 * 3 === 15 && area(10, 6) === 30, 'lectura EO-3');
assert(8 * 5 === 40 && area(8, 5) === 20, 'EO3 m2');
assert(12 * 7 === 84 && area(12, 7) === 42, 'EO3 m3');
assert(area(10, 8) === 40 && area(14, 6) === 42 && area(20, 9) === 90, 'EO3 m4');
assert(area(16, 11) === 88 && 6 * 4 + area(6, 2) === 30 && (24 * 2) / 8 === 6, 'EO3 m5');

const EO3 = aventura(3, 'area-triangulo', 'intermedio', 'Entrenamiento: área del triángulo',
  'Por qué el triángulo es la mitad del rectángulo, y la regla base × altura ÷ 2.', [
    lectura('eo3-leccion', 'El triángulo es la mitad', [
      { texto: 'El ÁREA es cuántos cuadritos caben dentro de una figura. Un rectángulo de 6 de largo y 4 de alto tiene 6 × 4 = 24 cuadritos.',
        imagenes: [{ url: dataUri(cuadriculaRect(6, 4)) }],
        preguntas: [hueco('Otro rectángulo, más chico que el del dibujo, mide 5 × 3. Tiene ___ cuadritos.', ['15', '8', '16', '10'], 0)] },
      { texto: 'Si cortas el rectángulo por su diagonal (de esquina a esquina) salen 2 triángulos IGUALES. Cada uno tiene la mitad de los cuadritos: 24 ÷ 2 = 12.',
        imagenes: [{ url: dataUri(cuadriculaRect(6, 4, { diagonal: true })) }],
        preguntas: [hueco('La diagonal parte el rectángulo en ___ triángulos iguales.', ['2', '4', '3', '6'], 0)] },
      { texto: 'Esto sirve para CUALQUIER triángulo: dibuja el rectángulo que lo rodea, con la misma base y la misma altura. El triángulo siempre ocupa la mitad.',
        imagenes: [{ url: dataUri(trianguloEnRectangulo(10, 6)) }],
        preguntas: [vf('Un triángulo ocupa la mitad del rectángulo que tiene su misma base y su misma altura.', true)] },
      { texto: 'Por eso: ÁREA DEL TRIÁNGULO = BASE × ALTURA ÷ 2. La altura es la línea derecha (punteada) que baja de la punta hasta la base.',
        imagenes: [{ url: dataUri(triangulo(10, 6)) }],
        preguntas: [hueco('Un triángulo de base 10 y altura 6 tiene área de ___.', ['30', '60', '16', '32'], 0)] },
    ]),
    ops('eo3-cuadritos', 'Paso a paso con cuadritos', 'Cuenta o multiplica.', [
      paso('¿Cuántos cuadritos tiene este rectángulo?', 40,
        '¡Eso! 8 × 5 = 40.', 'Multiplica los cuadritos de una fila por el número de filas.', { imagen: cuadriculaRect(8, 5) }),
      paso('La diagonal lo parte en dos triángulos iguales. ¿Cuántos cuadritos mide el triángulo naranja?', 20,
        '¡Muy bien! La mitad de 40 es 20.', 'Los dos triángulos son iguales y juntos forman el rectángulo.', { imagen: cuadriculaRect(8, 5, { diagonal: true }) }),
    ]),
    ops('eo3-cualquiera', 'Paso a paso: cualquier triángulo', 'El rectángulo punteado tiene la misma base y altura que el triángulo.', [
      paso('¿Cuál es el área del rectángulo punteado?', 84,
        '¡Eso! 12 × 7 = 84 cm².', 'El área del rectángulo es base × altura.', { imagen: trianguloEnRectangulo(12, 7), unidad: 'cm²' }),
      paso('El triángulo ocupa la mitad del rectángulo. ¿Cuál es el área del triángulo?', 42,
        '¡Muy bien! 84 ÷ 2 = 42 cm².', 'Saca la mitad del área del rectángulo.', { imagen: trianguloEnRectangulo(12, 7), unidad: 'cm²' }),
    ]),
    ops('eo3-regla', 'Con la regla: base × altura ÷ 2', 'Escribe solo el número.', [
      paso('¿Cuál es el área del triángulo?', 40, '¡Eso! 10 × 8 ÷ 2 = 40 cm².', 'Multiplica la base por la altura y saca la mitad.', { imagen: triangulo(10, 8), unidad: 'cm²' }),
      paso('¿Cuál es el área del triángulo?', 42, '¡Bien! 14 × 6 ÷ 2 = 42 cm².', 'Base por altura, y luego la mitad.', { imagen: triangulo(14, 6), unidad: 'cm²' }),
      paso('¿Cuál es el área del triángulo?', 90, '¡Muy bien! 20 × 9 ÷ 2 = 90 cm².', 'Base por altura, y luego la mitad. Tip: 20 ÷ 2 = 10, y 10 × 9.', { imagen: triangulo(20, 9), unidad: 'cm²' }),
    ]),
    ops('eo3-solo', '¡Ahora tú solo!', 'Escribe solo el número.', [
      paso('¿Cuál es el área del triángulo?', 88, '¡Excelente! 16 × 11 ÷ 2 = 88 cm².', 'Base por altura, y la mitad. Tip: primero 16 ÷ 2 = 8.', { imagen: triangulo(16, 11), unidad: 'cm²' }),
      paso('La casita está formada por un rectángulo y un triángulo. ¿Cuál es el área de toda la figura?', 30,
        '¡Excelente! Rectángulo 6 × 4 = 24 y techo 6 × 2 ÷ 2 = 6. Total: 30 cm².', 'Parte la figura en el rectángulo y el triángulo, saca cada área y súmalas.', { imagen: casita(6, 4, 2), unidad: 'cm²' }),
      paso('Reto: un triángulo tiene un área de 24 cm² y su base mide 8 cm. ¿Cuánto mide su altura?', 6,
        '¡Excelente! Si base × altura ÷ 2 = 24, entonces base × altura = 48, y 48 ÷ 8 = 6.', 'Antes de sacar la mitad, base × altura daba el doble del área. ¿Qué número por 8 da ese doble?', { unidad: 'cm' }),
    ]),
  ]);

// ======================================================================
// EO-4 · Repaso: cajas, compra en pasos, perímetro y conteo de triángulos
// ======================================================================
assert((15 - 3) / 3 === 4, 'EO4 cajas');
assert((13 - 1) / (5 - 2) === 4, 'EO4 bolsas');
const compra = { lapiz: 7, cuaderno: 25, goma: 4, regla: 12 };
const gasto = 4 * compra.lapiz + 2 * compra.cuaderno + 3 * compra.goma + compra.regla;
assert(gasto === 102 && 150 - gasto === 48, 'EO4 compra');
assert(2 * (9 + 5) === 28 && 4 * 6 === 24 && 8 + 6 + 5 + 2 + 3 + 4 === 28, 'EO4 perímetro');

// Triángulo con k líneas desde la punta a la base, y opcionalmente una horizontal
const conCevianas = (k, horizontal = false) => {
  const A = [110, 10], B = [20, 190], C = [200, 190];
  const segs = [[A, B], [A, C], [B, C]];
  for (let i = 1; i <= k; i++) segs.push([A, [20 + (180 * i) / (k + 1), 190]]);
  if (horizontal) { const t = 0.55; segs.push([[110 - 90 * t, 10 + 180 * t], [110 + 90 * t, 10 + 180 * t]]); }
  return segs;
};
const t1 = contarTriangulos(conCevianas(1)), t2 = contarTriangulos(conCevianas(2));
const t3 = contarTriangulos(conCevianas(3)), t3h = contarTriangulos(conCevianas(3, true));
assert(t1 === 3 && t2 === 6 && t3 === 10 && t3h === 20, `conteos ${t1} ${t2} ${t3} ${t3h}`);

const tablaCompra = tabla(['Artículo', 'Precio'], [['Lápiz', '$7'], ['Cuaderno', '$25'], ['Goma', '$4'], ['Regla', '$12']]);
const enunciadoCompra = 'En la papelería, Diego compra 4 lápices, 2 cuadernos, 3 gomas y 1 regla. Paga con un billete de $150.\n' + tablaCompra;

const EO4 = aventura(4, 'repaso-filtro3', 'intermedio', 'Entrenamiento: cajas, compras, perímetro y triángulos',
  'Repaso guiado de los problemas 3, 4, 10 y 12 del Filtro 3.', [
    ops('eo4-cajas', 'Cajas en equilibrio', 'Todas las cajas traen lo mismo. Quita lo que se repite en los dos lados.', [
      paso('Del lado izquierdo hay 4 cajas y 3 crayones sueltos; del derecho, 1 caja y 15 crayones sueltos. Hay lo mismo en los dos lados.\nQuita 1 caja de cada lado. ¿Cuántas cajas quedan del lado izquierdo?', 3,
        '¡Eso! 4 − 1 = 3 cajas.', 'Tenías 4 cajas a la izquierda y quitaste 1.', { imagen: paquetes({ paquetes: 4, sueltos: 3 }, { paquetes: 1, sueltos: 15 }, 'caja') }),
      paso('Ahora: 3 cajas + 3 crayones = 15 crayones. ¿Cuántos crayones hay en las 3 cajas juntas?', 12,
        '¡Bien! 15 − 3 = 12.', 'Quita los crayones sueltos de los dos lados.'),
      paso('¿Cuántos crayones trae cada caja?', 4,
        '¡Muy bien! 12 ÷ 3 = 4. Comprueba: 4 × 4 + 3 = 19 y 4 + 15 = 19.', 'Reparte los crayones de las 3 cajas en partes iguales.'),
      paso('Ahora tú solo: Pepe tiene 5 bolsas de dulces y 1 dulce suelto. Ana tiene 2 bolsas y 13 dulces sueltos. Las bolsas traen lo mismo y los dos tienen igual. ¿Cuántos dulces trae cada bolsa?', 4,
        '¡Excelente! Quitando 2 bolsas de cada lado: 3 bolsas + 1 = 13, así que 3 bolsas = 12 y cada una trae 4.', 'Quita las bolsas que se repiten, luego los sueltos, y reparte.', { imagen: paquetes({ paquetes: 5, sueltos: 1 }, { paquetes: 2, sueltos: 13 }, 'bolsa') }),
    ]),
    ops('eo4-compra', 'La compra en pasos', 'Cuando hay muchas cosas, ve de una en una.', [
      paso(enunciadoCompra + '\n¿Cuánto cuestan los 4 lápices?', 28, '¡Eso! 4 × 7 = 28.', 'Multiplica cuántos lápices por el precio de uno.', { unidad: 'pesos' }),
      paso(enunciadoCompra + '\n¿Cuánto cuestan los 2 cuadernos?', 50, '¡Bien! 2 × 25 = 50.', 'Dos cuadernos de $25.', { unidad: 'pesos' }),
      paso(enunciadoCompra + '\n¿Cuánto cuestan las 3 gomas?', 12, '¡Bien! 3 × 4 = 12.', 'Tres gomas de $4.', { unidad: 'pesos' }),
      paso(enunciadoCompra + '\nSuma todo, sin olvidar la regla. ¿Cuánto gastó?', gasto, '¡Muy bien! 28 + 50 + 12 + 12 = 102.', 'Suma lápices, cuadernos, gomas y la regla de $12.', { unidad: 'pesos' }),
      paso(enunciadoCompra + '\n¿Cuánto le dan de cambio?', 150 - gasto, '¡Excelente! 150 − 102 = 48.', 'Al billete réstale lo que gastó.', { unidad: 'pesos' }),
    ]),
    ops('eo4-perimetro', 'Perímetro: toda la orilla', 'El perímetro es lo que mide la orilla completa de la figura.', [
      paso('¿Cuál es el perímetro del rectángulo?', 28, '¡Eso! 9 + 5 + 9 + 5 = 28 cm.', 'Un rectángulo tiene 2 lados largos y 2 cortos: súmalos todos.', { imagen: rectangulo(9, 5), unidad: 'cm' }),
      paso('Un cuadrado mide 6 cm de lado. ¿Cuál es su perímetro?', 24, '¡Bien! 4 × 6 = 24 cm.', 'El cuadrado tiene 4 lados iguales.', { unidad: 'cm' }),
      paso('Se juntan 3 cuadrados de 4 cm de lado, en fila. ¿Cuál es el perímetro de la figura?', 32, '¡Muy bien! Es un rectángulo de 12 × 4: 12 + 4 + 12 + 4 = 32 cm.', 'Las líneas de adentro no son orilla. ¿Cuánto mide el lado largo de la figura completa?', { imagen: tresCuadrados(), unidad: 'cm' }),
      paso('¿Cuál es el perímetro de esta figura?', 28, '¡Excelente! 8 + 6 + 5 + 2 + 3 + 4 = 28 cm. Mide lo mismo que el rectángulo de 8 × 6.', 'Recorre la orilla con el dedo y suma cada lado. Son 6 lados.', { imagen: figuraL(), unidad: 'cm' }),
    ]),
    ops('eo4-triangulos', 'Contar triángulos en orden', 'Para no repetir ni olvidar: cuenta primero los de 1 pieza, luego los de 2 piezas juntas, y así.', [
      paso('¿Cuántos triángulos chiquitos (de una sola pieza) hay?', 2, '¡Eso! Uno a cada lado de la línea.', 'Busca los espacios cerrados que no tienen ninguna línea adentro.', { imagen: figuraSegmentos(conCevianas(1), 220, 200) }),
      paso('¿Cuántos triángulos hay de 2 piezas juntas?', 1, '¡Bien! El grande, que junta las dos piezas.', 'Junta dos piezas vecinas: ¿forman un triángulo?', { imagen: figuraSegmentos(conCevianas(1), 220, 200) }),
      paso('Entonces, ¿cuántos triángulos hay en total en esta figura?', t1, '¡Muy bien! 2 + 1 = 3.', 'Suma los de 1 pieza y los de 2 piezas.', { imagen: figuraSegmentos(conCevianas(1), 220, 200) }),
      paso('¿Cuántos triángulos hay en total? (de 1, de 2 y de 3 piezas)', t2, '¡Excelente! 3 + 2 + 1 = 6.', 'Hay 3 piezas en fila. Cuenta los de 1 pieza, luego los de 2 juntas y luego los de 3.', { imagen: figuraSegmentos(conCevianas(2), 220, 200) }),
      paso('¿Cuántos triángulos hay en total?', t3, '¡Excelente! 4 + 3 + 2 + 1 = 10.', 'Ahora son 4 piezas en fila: 4 de una pieza, ¿cuántos de dos?...', { imagen: figuraSegmentos(conCevianas(3), 220, 200) }),
      paso('Reto: con la línea horizontal, ¿cuántos triángulos hay en total?', t3h, '¡Increíble! Arriba de la línea horizontal hay 10 (4 + 3 + 2 + 1) y llegando hasta la base otros 10. Total: 20.', 'Cuenta por pisos: los que llegan solo hasta la línea horizontal y los que llegan hasta la base. Abajo de la línea no hay triángulos.', { imagen: figuraSegmentos(conCevianas(3, true), 220, 200) }),
    ]),
  ]);

for (const d of [EO1, EO2, EO3, EO4]) {
  fs.writeFileSync(`${salida}/${d.id}.json`, JSON.stringify(d, null, 2).replace(/\n/g, '\r\n') + '\r\n');
  const pasos = d.misiones.reduce((n, m) => n + (m.ejercicios?.length ?? m.parrafos?.length ?? 1), 0);
  console.log('escrito', d.id, `· ${d.misiones.length} misiones · ${pasos} pasos`);
}

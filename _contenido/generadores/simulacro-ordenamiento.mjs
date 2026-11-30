// Genera «Simulacro: Ordenamiento Lógico 3» (3.º, 2026-11-29): 12 problemas de respuesta
// numérica, 60 minutos, +4 por acierto. Sube de nivel respecto al 1 y al 2 (que solo piden el
// extremo entre 2 a 4 nombres). Se presenta DESPUÉS de 🏅 Ordenar pistas (eo-5).
// Cada clave se saca por FUERZA BRUTA: se prueban todos los órdenes y debe quedar una respuesta.
// Uso (desde la raíz): node _contenido/generadores/simulacro-ordenamiento.mjs
// Después: node _contenido/_valida.mjs, revisar-contenido (a ciegas) y publicar-contenido.
// Editar AQUÍ, no el JSON.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { mesa, casas, tabla } from './dibujos.mjs';
import { permutar, ordenes, unica } from './ordenes.mjs';

const salida = process.argv[2] || fileURLToPath(new URL('../simulacros', import.meta.url));
const assert = (cond, msg) => { if (!cond) throw new Error('CLAVE MAL: ' + msg); };
const enteros = (n) => Array.from({ length: n }, (_, i) => i + 1);

const p = [];
// `calculada` sale de probar todo; `esperada` es la que dicen las explicaciones.
const P = (calculada, esperada, pregunta, ok, mal, extra = {}) => {
  const id = `p${p.length + 1}`;
  assert(calculada === esperada, `${id}: sale ${calculada} y las explicaciones dicen ${esperada}`);
  p.push({ id, tipo: 'operaciones', pregunta, ...extra, respuesta: String(esperada), explicacion_correcta: ok, explicacion_incorrecta: mal });
};

// 1 · Cinco lugares, pistas en desorden
P(unica(ordenes(['I', 'L', 'M', 'R', 'S'], o => o.S === o.I + 1 && o.M < o.I && o.L > o.S && o.M < o.R && o.R < o.I), o => o.S), 4,
  'Iván, Lupe, Memo, Rita y Sara corrieron y no hubo empates. Sara llegó justo después de Iván. Memo llegó antes que Iván. Lupe llegó después que Sara. Rita llegó entre Memo e Iván. ¿En qué lugar llegó Sara?',
  '¡Muy bien! Memo, Rita, Iván, Sara y Lupe: Sara llegó en el lugar 4.',
  'Iván y Sara van pegados. Antes que Iván van Memo y Rita; después de Sara va Lupe: Memo, Rita, Iván, Sara, Lupe. Sara llegó en el lugar 4.');

// 2 · Probar casos
P(unica(ordenes(['A', 'B', 'C', 'D', 'E'], o => o.A === o.B + 2 && o.E === o.D - 1 && o.C < o.D), o => o.C), 2,
  'En un edificio de 5 pisos viven Ana, Beto, Caro, Dani y Eva, uno en cada piso (el piso 1 es el de abajo). Ana vive exactamente dos pisos arriba de Beto. Eva vive justo abajo de Dani. Caro vive más abajo que Dani. ¿En qué piso vive Caro?',
  '¡Excelente! Beto 1, Caro 2, Ana 3, Eva 4 y Dani 5.',
  'Prueba dónde caben Beto y Ana. Con 2 y 4 no quedan dos pisos pegados para Eva y Dani. Con 3 y 5, Eva y Dani quedan en 1 y 2, y Caro en el 4, más arriba que Dani: no. Con 1 y 3: Eva 4, Dani 5 y Caro 2.');

// 3 · Orden con cantidades
P(unica(enteros(40).map(e => [e, e + 3, 2 * e, 2 * e - 1]).filter(x => x.reduce((a, b) => a + b) === 32), x => x[2]), 10,
  'Memo tiene 3 años más que Ema. Caro tiene el doble de años que Ema. Dani tiene 1 año menos que Caro. Las edades de los cuatro suman 32 años. ¿Cuántos años tiene Caro?',
  '¡Muy bien! Ema 5, Memo 8, Caro 10 y Dani 9: suman 32.',
  'Prueba con la edad de Ema. Si tiene 4: 4 + 7 + 8 + 7 = 26, falta. Si tiene 5: 5 + 8 + 10 + 9 = 32. Caro tiene el doble que Ema: 10.',
  { unidad: 'años' });

// 4 · Fila cruzada (la trampa es sumar 12 + 14 + 4)
P(unica(enteros(60).filter(n => { const beto = n - 13; return n >= 12 && beto >= 1 && beto < 12 && 12 - beto - 1 === 4; }), n => n), 20,
  'En una fila, Ana ocupa el lugar 12 contando desde adelante y Beto ocupa el lugar 14 contando desde atrás. Ana está más atrás que Beto, y entre ellos dos hay exactamente 4 niños. ¿Cuántos niños hay en toda la fila?',
  '¡Excelente! Beto es el 7 desde adelante y el 14 desde atrás: 7 + 14 − 1 = 20.',
  'Entre Beto y Ana hay 4 y Beto va más adelante: Beto ocupa el lugar 12 − 5 = 7. Tiene 6 adelante y 13 atrás: 6 + 1 + 13 = 20.');

// 5 · Pistas que no alcanzan
P(ordenes(['A', 'B', 'C', 'D'], o => o.A < o.B && o.A < o.C && o.D > o.B).length, 3,
  'Ana, Beto, Caro y Dani corrieron y no hubo empates. Ana llegó antes que Beto y antes que Caro. Dani llegó después que Beto. ¿De cuántas formas distintas pudo quedar el orden de llegada de los cuatro?',
  '¡Muy bien! Ana-Beto-Caro-Dani, Ana-Beto-Dani-Caro y Ana-Caro-Beto-Dani: 3.',
  'Ana tiene que ser la primera. Beto va antes que Dani, y Caro cabe antes de Beto, entre los dos o al final: 3 órdenes.');

// 6 · Formar con condiciones
P(ordenes(['A', 'B', 'C', 'D'], o => o.A !== 1 && o.A !== 4 && o.B < o.C).length, 6,
  'Ana, Beto, Caro y Dani se forman en una fila. Ana no quiere ir ni al principio ni al final. Beto tiene que ir más adelante que Caro, pero no es necesario que vayan juntos. ¿De cuántas formas distintas se pueden formar?',
  '¡Excelente! Ana puede ir en el lugar 2 o en el 3, y en cada caso hay 3 formas de acomodar a los demás: 6.',
  'Ana va en el lugar 2 o en el 3. Para los otros tres lugares, con Beto antes que Caro, hay 3 formas: Beto-Caro-Dani, Beto-Dani-Caro y Dani-Beto-Caro. Son 3 + 3 = 6.');

// 7 · Mesa redonda
const frente = (a, b) => Math.abs(a - b) === 3;
const junto = (a, b) => [1, 5].includes(Math.abs(a - b));
P(unica(ordenes(['G', 'M', 'N', 'P', 'R', 'T'], o => o.T === 1 && o.G === 3 && junto(o.R, o.T) && frente(o.N, o.T) && frente(o.P, o.R)), o => o.P), 5,
  'Gaby, Memo, Nora, Paco, Rosa y Toño se sientan alrededor de esta mesa, uno en cada silla. Toño está en la silla 1 y Gaby en la silla 3. Rosa está junto a Toño. Nora está exactamente frente a Toño, al otro lado de la mesa, y Paco está exactamente frente a Rosa. ¿En qué silla está Paco?',
  '¡Muy bien! Rosa está en la 2 y, frente a ella, Paco en la 5.',
  'Junto a Toño están las sillas 2 y 6. Si Rosa estuviera en la 6, Paco iría en la 3, pero ahí está Gaby. Entonces Rosa está en la 2 y Paco, enfrente, en la 5.',
  { imagen: mesa(6) });

// 8 · Distancias
P(unica(ordenes(['L', 'O', 'R', 'S', 'T'], o => o.S - o.L === 3 && o.T > o.S && Math.abs(o.O - o.T) === 2), o => o.O), 3,
  'Luis, Omar, Raúl, Sara y Tere corrieron y no hubo empates. Luis llegó antes que Sara, y entre ellos dos llegaron exactamente dos niños. Tere llegó después que Sara. Entre Omar y Tere llegó exactamente un niño. ¿En qué lugar llegó Omar?',
  '¡Excelente! Luis, Raúl, Omar, Sara y Tere: Omar llegó en el lugar 3.',
  'Luis y Sara van en 1 y 4 o en 2 y 5. Como Tere va después que Sara, tiene que ser 1 y 4, con Tere en el 5. Entre Omar y Tere hay un niño: Omar llegó en el lugar 3.');

// 9 · Tabla de sí y no
const casasYMascotas = permutar([1, 2, 3, 4]).flatMap(([H, I, J, L]) =>
  permutar([1, 2, 3, 4]).map(([perro, gato, loro, pez]) => ({ H, I, J, L, perro, gato, loro, pez })));
P(unica(casasYMascotas.filter(o => o.perro === 1 && o.H === o.gato + 1 && o.I === o.pez && o.J === o.L + 2), o => o.H), 4,
  'Hugo, Inés, Julia y Leo viven en estas cuatro casas, uno en cada una. Cada quien tiene una mascota diferente: perro, gato, loro o pez. En la casa 1 vive el perro. El número de la casa de Hugo es 1 más que el de la casa del gato. Inés tiene el pez. El número de la casa de Julia es 2 más que el de la casa de Leo. ¿En qué casa vive Hugo?',
  '¡Excelente! Casa 1: Leo y el perro. Casa 2: Inés y el pez. Casa 3: Julia y el gato. Casa 4: Hugo y el loro.',
  'Leo y Julia viven en 1 y 3 o en 2 y 4. Si fuera 2 y 4, Inés no puede estar en la 1 (ahí está el perro), así que iría en la 3 con el pez y Hugo en la 1; pero antes de la 1 no hay casa para el gato. Entonces Leo vive en la 1 y Julia en la 3. Hugo no puede vivir en la 2, porque en la 1 está el perro y no el gato: vive en la 4.',
  { imagen: casas(4) });

// 10 · Solo uno dice la verdad
const CAMISETAS = { A: 7, B: 4, C: 9, D: 5 };
const gano = Object.keys(CAMISETAS).filter(w => [w === 'B', w === 'D', w !== 'C', w !== 'D'].filter(Boolean).length === 1);
P(CAMISETAS[unica(gano, w => w)], 9,
  'Solo uno de estos cuatro niños ganó la carrera. Ana dice: «Ganó Beto». Beto dice: «Ganó Dani». Caro dice: «Yo no gané». Dani dice: «Yo no gané». Solo uno de los cuatro dice la verdad y los otros tres mienten. ¿Qué número de camiseta tiene quien ganó?' +
  tabla(['Niño', 'Camiseta'], [['Ana', 7], ['Beto', 4], ['Caro', 9], ['Dani', 5]]),
  '¡Excelente! Si ganó Caro, solo Dani dice la verdad. Caro tiene la camiseta 9.',
  'Prueba uno por uno. Si ganó Ana, dicen la verdad Caro y Dani: son dos. Si ganó Beto, dicen la verdad Ana, Caro y Dani: son tres. Si ganó Dani, Beto y Caro: son dos. Si ganó Caro, solo Dani: uno. Ganó Caro, la camiseta 9.');

// 11 · El de en medio
P(unica(enteros(60).filter(n => n % 2 === 1 && (n + 1) / 2 < 10 && n >= 16), n => n), 17,
  'En una carrera no hubo empates. Nico quedó justo a la mitad: llegaron tantos niños antes que él como después. Ema llegó en el lugar 10 y Raúl en el lugar 16, y los dos llegaron después que Nico. ¿Cuántos niños corrieron en total?',
  '¡Increíble! Nico llegó antes del lugar 10. Como hubo al menos 16 niños, tuvo que llegar en el lugar 9: 8 antes + Nico + 8 después = 17.',
  'Nico llegó en el lugar 9 o antes. Si llegó en el 8, serían 7 + 1 + 7 = 15 niños, pero alguien llegó en el lugar 16: no alcanza. Entonces llegó en el 9: 8 + 1 + 8 = 17.');

// 12 · Una pista es falsa
P(unica(ordenes(['I', 'J', 'K', 'L'], o => [o.J < o.I, o.K < o.L, o.L === 4, o.L === o.I + 1].filter(Boolean).length === 3), o => o.I), 2,
  'Iván, Julia, Karla y Leo corrieron y no hubo empates. De estas cuatro pistas, exactamente una es falsa:\n1) Julia llegó antes que Iván.\n2) Karla llegó antes que Leo.\n3) Leo llegó en el lugar 4.\n4) Leo llegó justo después de Iván.\n¿En qué lugar llegó Iván?',
  '¡Increíble! La falsa es la 4: llegaron Julia, Iván, Karla y Leo.',
  'Prueba cuál es la falsa. Si 1, 3 y 4 son ciertas, Iván es 3, Leo 4, y Karla siempre queda antes que Leo: la 2 también sería cierta y no habría falsa. Si la falsa es la 1, Iván es 3, Leo 4 y Julia no cabe después que Iván. Si es la 3, Julia, Karla e Iván van antes que Leo, y entonces Leo es 4. Queda la 4: Leo es 4, Iván no es 3 y Julia va antes que él: Iván llegó en el lugar 2.');

assert(p.length === 12, '12 problemas');
const doc = {
  id: 'simulador-ordenamiento-logico-3',
  titulo: 'Simulacro: Ordenamiento Lógico 3 (3.º)',
  descripcion: '12 retos con pistas: carreras, filas, edificios, mentiras y pistas falsas. Respuesta numérica, 1 hora. ¡Dibuja tu tira de lugares!',
  grado: 3, tiempo_minutos: 60, puntos_por_acierto: 4,
  problemas: p,
};
fs.writeFileSync(`${salida}/${doc.id}.json`, JSON.stringify(doc, null, 2).replace(/\n/g, '\r\n') + '\r\n');
console.log(`escrito ${doc.id} · ${p.length} problemas · claves ${p.map(x => x.respuesta).join('·')}`);

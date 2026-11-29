// Genera «Simulacro: Combinaciones» (3.º, 2026-11-29): 12 problemas de respuesta numérica,
// 60 minutos, +4 por acierto, de fácil a tipo olimpiada. Se presenta DESPUÉS de la aventura
// 🏅 Combinaciones (2026-11-28_eo-2), que enseña cada método con pistas.
// Cada clave se cuenta por FUERZA BRUTA (se listan todas las formas), no con la fórmula.
// Uso (desde la raíz): node _contenido/generadores/simulacro-combinaciones.mjs
// Después: node _contenido/_valida.mjs, revisar-contenido (a ciegas) y publicar-contenido.
// Editar AQUÍ, no el JSON.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { gusano, caminos, saludos } from './dibujos.mjs';

const salida = process.argv[2] || fileURLToPath(new URL('../simulacros', import.meta.url));
const assert = (cond, msg) => { if (!cond) throw new Error('CLAVE MAL: ' + msg); };

// Todas las listas tomando uno de cada grupo
const listar = (...grupos) => grupos.reduce((acc, g) => acc.flatMap(a => g.map(x => [...a, x])), [[]]);
const distintos = (xs) => new Set(xs).size === xs.length;
const rango = (n) => Array.from({ length: n }, (_, i) => i);

const P = (id, pregunta, respuesta, ok, mal, extra = {}) =>
  ({ id, tipo: 'operaciones', pregunta, ...extra, respuesta: String(respuesta), explicacion_correcta: ok, explicacion_incorrecta: mal });

const p = [];

// 1 · Y → multiplicar
const r1 = listar(rango(3), rango(4)).length; assert(r1 === 12, 'p1');
p.push(P('p1', 'Luisa tiene 3 blusas y 4 faldas, todas diferentes. ¿De cuántas formas distintas puede vestirse con una blusa y una falda?', r1,
  '¡Muy bien! Cada blusa va con cada una de las 4 faldas: 3 × 4 = 12.',
  'Haz el árbol: de cada blusa salen 4 ramas, una por falda. Son 3 blusas: 4 + 4 + 4 = 12, o sea 3 × 4 = 12.'));

// 2 · Tres decisiones
const r2 = listar(rango(2), rango(3), rango(2)).length; assert(r2 === 12, 'p2');
p.push(P('p2', 'En la fonda hay 2 sopas, 3 guisados y 2 postres. Un menú lleva una sopa, un guisado y un postre. ¿Cuántos menús diferentes se pueden armar?', r2,
  '¡Exacto! 2 × 3 × 2 = 12.',
  'Primero sopa y guisado: 2 × 3 = 6 parejas. Cada pareja puede llevar cualquiera de los 2 postres: 6 × 2 = 12.'));

// 3 · Duplicar (el gusano del Filtro 3, con 5 círculos)
const r3 = listar(...rango(5).map(() => ['g', 'b'])).length; assert(r3 === 32, 'p3');
p.push(P('p3', 'Cada círculo del cuerpo de este gusano se pinta de gris o de blanco (la cabeza no se pinta). Su cuerpo tiene 5 círculos. ¿De cuántas formas distintas se puede pintar?', r3,
  '¡Muy bien! Cada círculo duplica: 2, 4, 8, 16, 32. Es 2 × 2 × 2 × 2 × 2 = 32.',
  'Con 1 círculo hay 2 formas; cada círculo nuevo DUPLICA las formas: 2, 4, 8, 16 y 32.',
  { imagen: gusano(['g', 'b', 'g', 'g', 'b']) }));

// 4 · Caminos
const r4 = listar(rango(3), rango(2)).length; assert(r4 === 6, 'p4');
p.push(P('p4', 'De la casa a la escuela hay 3 caminos y de la escuela al parque hay 2 caminos, como en el dibujo. ¿De cuántas formas puede Toño ir de su casa al parque pasando por la escuela?', r4,
  '¡Eso! Por cada camino a la escuela puede seguir por cualquiera de los 2 al parque: 3 × 2 = 6.',
  'Elige un camino de la casa a la escuela Y luego uno de la escuela al parque: se multiplica, 3 × 2 = 6.',
  { imagen: caminos('Casa', 'Escuela', 'Parque', 3, 2) }));

// 5 · O → sumar (trampa)
const r5 = [...rango(4).map(i => 'primo' + i), ...rango(5).map(i => 'amiga' + i)].length; assert(r5 === 9, 'p5');
p.push(P('p5', 'Ema puede invitar al cine a UNA sola persona: a uno de sus 4 primos o a una de sus 5 amigas. ¿De cuántas formas puede elegir a quién invitar?', r5,
  '¡Muy bien! Invita a un primo O a una amiga, no a los dos: 4 + 5 = 9.',
  'Cuidado: solo invita a UNA persona. No es un primo Y una amiga (eso sería multiplicar), es uno O la otra: se suma, 4 + 5 = 9.'));

// 6 · Fila de 3 (sin repetir)
const r6 = listar(rango(3), rango(3), rango(3)).filter(distintos).length; assert(r6 === 6, 'p6');
p.push(P('p6', 'Pedro, Rosa y Sergio se van a tomar una foto parados en fila. ¿De cuántas formas distintas pueden acomodarse?', r6,
  '¡Exacto! 3 opciones para el primer lugar, 2 para el segundo y 1 para el último: 3 × 2 × 1 = 6.',
  'Haz la lista: si Pedro va primero hay 2 filas (Rosa-Sergio o Sergio-Rosa). Lo mismo si va Rosa o Sergio: 2 + 2 + 2 = 6.'));

// 7 · Fila de 4
const r7 = listar(rango(4), rango(4), rango(4), rango(4)).filter(distintos).length; assert(r7 === 24, 'p7');
p.push(P('p7', 'Ahora llega Tere y se forman los cuatro en fila para la foto. ¿De cuántas formas distintas pueden acomodarse?', r7,
  '¡Excelente! 4 × 3 × 2 × 1 = 24.',
  'El primer lugar tiene 4 opciones; después quedan 3 niños y ya sabemos que 3 niños se acomodan de 6 formas: 4 × 6 = 24.'));

// 8 · Podio: solo 2 lugares
const r8 = listar(rango(5), rango(5)).filter(distintos).length; assert(r8 === 20, 'p8');
p.push(P('p8', 'En una carrera corren 5 niñas. ¿De cuántas formas distintas pueden quedar el primero y el segundo lugar?', r8,
  '¡Muy bien! 5 pueden ganar y, para el segundo lugar, quedan 4: 5 × 4 = 20.',
  'La que gana ya no puede quedar segunda. Primer lugar: 5 opciones; segundo lugar: 4. Se multiplica: 5 × 4 = 20.'));

// 9 · Cifras sin repetir
const D9 = [1, 3, 5, 7];
const r9 = listar(D9, D9).filter(distintos).length; assert(r9 === 12, 'p9');
p.push(P('p9', '¿Cuántos números de dos cifras puedes formar con los dígitos 1, 3, 5 y 7, si en un mismo número NO se puede repetir un dígito? (Por ejemplo, 35 sí vale, 55 no.)', r9,
  '¡Eso! 4 opciones para las decenas y 3 para las unidades: 4 × 3 = 12.',
  'Lista los que empiezan con 1: 13, 15, 17 (son 3). Igual con 3, con 5 y con 7: 4 × 3 = 12.'));

// 10 · Cifras repitiendo
const r10 = listar(D9, D9).length; assert(r10 === 16, 'p10');
p.push(P('p10', 'Con los mismos dígitos 1, 3, 5 y 7, ¿cuántos números de dos cifras puedes formar si ahora SÍ se pueden repetir? (Ahora 55 también vale.)', r10,
  '¡Muy bien! 4 × 4 = 16: a los 12 de antes se suman 11, 33, 55 y 77.',
  'Ahora las unidades también tienen 4 opciones: 4 × 4 = 16. Son los 12 sin repetir más 11, 33, 55 y 77.'));

// 11 · Tres cifras con condición
const nums11 = listar([2, 5, 8], [2, 5, 8], [2, 5, 8]).filter(distintos).map(([a, b, c]) => 100 * a + 10 * b + c);
const r11 = nums11.filter(n => n > 500).length; assert(nums11.length === 6 && r11 === 4, 'p11');
p.push(P('p11', 'Con los dígitos 2, 5 y 8, usando cada uno una sola vez, se forman números de tres cifras. ¿Cuántos de esos números son mayores que 500?', r11,
  '¡Excelente! Tienen que empezar con 5 o con 8: 528, 582, 825 y 852. Son 4.',
  'Para ser mayor que 500 debe empezar con 5 o con 8. Con 5: 528 y 582. Con 8: 825 y 852. Son 4 (los que empiezan con 2 son menores que 500).'));

// 12 · Orden NO importa (todos contra todos)
const r12 = listar(rango(5), rango(5)).filter(([a, b]) => a < b).length; assert(r12 === 10, 'p12');
p.push(P('p12', 'En un torneo hay 5 equipos y cada equipo juega una sola vez contra cada uno de los otros. ¿Cuántos partidos se juegan en total?', r12,
  '¡Muy bien! 4 + 3 + 2 + 1 = 10. Como en los saludos: A contra B es el mismo partido que B contra A.',
  'Como los saludos: el equipo A juega 4 partidos; B, 3 nuevos (ya jugó con A); C, 2; D, 1 y E ya jugó todos. 4 + 3 + 2 + 1 = 10. No son 5 × 4 = 20, porque así cada partido se cuenta dos veces.',
  { imagen: saludos(['A', 'B', 'C', 'D', 'E']) }));

assert(p.length === 12, '12 problemas');
const doc = {
  id: 'simulador-combinaciones-1',
  titulo: 'Simulacro: Combinaciones (3.º)',
  descripcion: '12 problemas de contar formas: ropa, caminos, filas, números y partidos. Respuesta numérica, 1 hora. Haz tu árbol o tu lista en el bloc.',
  grado: 3, tiempo_minutos: 60, puntos_por_acierto: 4,
  problemas: p,
};
fs.writeFileSync(`${salida}/${doc.id}.json`, JSON.stringify(doc, null, 2).replace(/\n/g, '\r\n') + '\r\n');
console.log(`escrito ${doc.id} · ${p.length} problemas · claves ${p.map(x => x.respuesta).join('·')}`);

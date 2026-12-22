#!/usr/bin/env node
// Aparta el borrador del sobre, sellado en ese momento, y después le suma, sellada, la elegida de separate-proposer: así
// la IA no cambia lo que anotó cuando ya leyó la otra propuesta. Los sobres están donde dice hooks/vault.mjs: dentro del
// plugin, en la bóveda; si no, en el proyecto.
//
//   node set-aside-envelope.mjs
//
// Mueve .envelopes/new.md a .envelopes/set-aside/, anota la huella del sobre de cada sección (una por pregunta) en el
// registro de los apartados, dentro de los sellados (que la IA no puede tocar), y la muestra. Para devolverlo, se mueve
// el archivo de .envelopes/set-aside/ a .envelopes/new.md. Al preguntar, envelope.mjs comprueba que cada sección apartada
// vuelva igual: si cambió, frena la pregunta.
//
//   node set-aside-envelope.mjs --add-other "<encabezado>" "<texto>"
//   node set-aside-envelope.mjs --add-other "<encabezado>" --file <ruta del texto>
//
// Cuando llega el informe de separate-proposer: busca el borrador apartado con la sección «## <encabezado>», comprueba
// que siga igual a la huella del registro y que tenga, sin llenar, la línea reservada
// «Elegida de separate-proposer: (se suma cuando llegue su informe)». Pone ahí el texto, en una sola línea, anota la
// huella nueva de esa sección en el registro y la muestra. Es lo único que se le puede sumar, una sola vez; lo demás
// del borrador queda igual. Si algo no cuadra, se niega sin tocar nada. Al preguntar, envelope.mjs compara contra la
// huella nueva.

import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { carpetaDeSobres, dentroDelPlugin } from '../hooks/vault.mjs';

const raiz = process.env.CLAUDE_PROJECT_DIR || process.cwd();
const carpeta = carpetaDeSobres(raiz);
const nuevo = join(carpeta, 'new.md');
const registro = join(carpeta, 'sealed', 'set-aside.json');
const destino = join(carpeta, 'set-aside');
// Cómo se nombran en los avisos el borrador y este programa: dentro del plugin no están en el proyecto, así que van con
// su ruta completa.
const BORRADOR = dentroDelPlugin() ? nuevo : '.envelopes/new.md';
const PROGRAMA = dentroDelPlugin() ? `"${fileURLToPath(import.meta.url)}"` : '.claude/tools/set-aside-envelope.mjs';
// El lugar reservado en cada sección para la elegida de separate-proposer, hasta que llegue su informe.
const OTRA = 'Elegida de separate-proposer:';
const PENDIENTE = '(se suma cuando llegue su informe)';
const RESERVADA = `${OTRA} ${PENDIENTE}`;
// La línea también se reconoce con «La» delante («La elegida de separate-proposer: …», 2026-12-14).
const sinLa = (l) => l.trim().replace(/^La elegida /, 'Elegida ');
const USO = [
  `Uso: node ${PROGRAMA}                       (aparta ${BORRADOR}, sellado)`,
  `     node ${PROGRAMA} --add-other "<encabezado>" "<texto>"`,
  `     node ${PROGRAMA} --add-other "<encabezado>" --file <ruta del texto>`,
].join('\n');

// Igual que en envelope.mjs: cada sección empieza con «## <encabezado de la pregunta>».
const huella = (texto) => createHash('sha256').update(texto).digest('hex').slice(0, 12);
const tituloDe = (bloque) => bloque.split('\n')[0].trim();
const secciones = (texto) =>
  texto
    .split(/^## /m)
    .slice(1)
    .map((bloque) => ({ titulo: tituloDe(bloque), texto: `## ${bloque}`.trim() }));
const leerRegistro = () => (existsSync(registro) ? JSON.parse(readFileSync(registro, 'utf8')) : {});

function negar(mensaje) {
  console.error(mensaje);
  process.exit(1);
}

function apartar() {
  if (!existsSync(nuevo)) negar(`No hay borrador que apartar (${BORRADOR}).`);
  const partes = secciones(readFileSync(nuevo, 'utf8'));
  if (!partes.length) negar('El borrador no tiene ninguna sección «## <encabezado>».');
  const antes = leerRegistro();
  const repetidas = partes.filter((p) => p.titulo in antes).map((p) => `«${p.titulo}»`);
  if (repetidas.length) negar(`Ya hay un borrador apartado de ${repetidas.join(', ')}: pregúntala antes de apartar otro.`);
  mkdirSync(join(carpeta, 'sealed'), { recursive: true });
  mkdirSync(destino, { recursive: true });
  const ahora = { ...antes };
  for (const p of partes) ahora[p.titulo] = huella(p.texto);
  writeFileSync(registro, JSON.stringify(ahora));
  const archivo = join(destino, `${new Date().toISOString().replace(/[:.]/g, '-')}.md`);
  renameSync(nuevo, archivo);
  console.log(`🔒 Borrador apartado y sellado: ${partes.map((p) => `«${p.titulo}» · huella del sobre ${ahora[p.titulo]}`).join('; ')}`);
  console.log(`Para devolverlo: mv "${archivo}" "${nuevo}"`);
}

// Suma la elegida de separate-proposer a la sección apartada de ese encabezado, una sola vez, y la sella.
function sumarOtra(titulo, texto) {
  const linea = texto.replace(/\s+/g, ' ').trim();
  if (!titulo) negar(USO);
  if (!linea || linea === PENDIENTE) negar('Falta el texto de la elegida de separate-proposer.');

  // 1. El borrador apartado con esa sección. Cada archivo se parte por sus «## », para volver a unirlo igual.
  const candidatas = (existsSync(destino) ? readdirSync(destino) : [])
    .filter((nombre) => nombre.endsWith('.md'))
    .flatMap((nombre) => {
      const archivo = join(destino, nombre);
      const trozos = readFileSync(archivo, 'utf8').split(/^## /m);
      return trozos.flatMap((bloque, i) => (i > 0 && tituloDe(bloque) === titulo ? [{ archivo, trozos, i }] : []));
    });
  if (!candidatas.length) negar(`No hay ningún borrador apartado con la sección «## ${titulo}». No se suma nada.`);

  // 2. Sigue igual a lo sellado al apartarlo.
  const sellada = leerRegistro()[titulo];
  if (!sellada) negar(`«${titulo}» no tiene huella en el registro de los apartados: no se puede comprobar que siga sellado. No se suma nada.`);
  const iguales = candidatas.filter((c) => huella(`## ${c.trozos[c.i]}`.trim()) === sellada);
  if (!iguales.length) negar(`El borrador apartado de «${titulo}» cambió: no es el de la huella del sobre ${sellada}. No se suma nada.`);
  if (iguales.length > 1) negar(`Hay ${iguales.length} borradores apartados de «${titulo}» con la huella ${sellada}: deja uno solo. No se suma nada.`);
  const [{ archivo, trozos, i }] = iguales;

  // 3. Justo la línea reservada, sin llenar: solo se suma una vez.
  const lineas = trozos[i].split('\n');
  if (lineas.some((l) => sinLa(l).startsWith(OTRA) && sinLa(l) !== RESERVADA)) {
    negar(`«${titulo}» ya tiene sumada la elegida de separate-proposer: solo se puede sumar una vez.`);
  }
  const reservadas = lineas.flatMap((l, k) => (sinLa(l) === RESERVADA ? [k] : []));
  if (reservadas.length !== 1) negar(`La sección «${titulo}» no tiene justo una línea «${RESERVADA}». No se suma nada.`);

  // 4. La suma, en su lugar, y la huella nueva. Nada más cambia.
  lineas[reservadas[0]] = lineas[reservadas[0]].replace(PENDIENTE, linea);
  trozos[i] = lineas.join('\n');
  writeFileSync(archivo, trozos.join('## '));
  const nueva = huella(`## ${trozos[i]}`.trim());
  writeFileSync(registro, JSON.stringify({ ...leerRegistro(), [titulo]: nueva }));
  console.log(`🔒 Elegida de separate-proposer sellada en «${titulo}» · huella del sobre ${nueva}`);
  console.log(`Para devolverlo: mv "${archivo}" "${nuevo}"`);
}

const [modo, ...resto] = process.argv.slice(2);
if (modo === undefined) {
  apartar();
} else if (modo === '--add-other' && resto.length === 2 && resto[1] !== '--file') {
  sumarOtra(resto[0].trim(), resto[1]);
} else if (modo === '--add-other' && resto.length === 3 && resto[1] === '--file') {
  if (!existsSync(resto[2])) negar(`No existe el archivo del texto: ${resto[2]}`);
  sumarOtra(resto[0].trim(), readFileSync(resto[2], 'utf8'));
} else {
  // Un modo que no conoce no aparta nada: un error de tipeo no mueve el borrador.
  negar(USO);
}

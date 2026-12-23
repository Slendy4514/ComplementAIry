#!/usr/bin/env node
// El aviso de versión nueva: una vez al día pregunta a GitHub si hay una versión de complementAIry más nueva que
// la instalada y, si la hay, la IA se lo cuenta a la persona. No instala nada.
//
//   start   Al empezar un chat (SessionStart). Si hoy no se ha preguntado, anota el día, pregunta y avisa.
//   off [carpeta]   Apaga el aviso. Sin carpeta, usa CLAUDE_PLUGIN_DATA.
//   on [carpeta]    Lo vuelve a encender.
//
// Falla abierto: ante cualquier error, no avisa. Lo anotado vive en ${CLAUDE_PLUGIN_DATA}/new-version.json, uno por
// persona; en el proyecto no escribe nada.

import { spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { mkdirSync, readFileSync, readdirSync, renameSync, rmSync, rmdirSync, writeFileSync, writeSync } from 'node:fs';
import { dirname, isAbsolute, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const PROGRAMA = fileURLToPath(import.meta.url);
const PUBLICADA = 'https://raw.githubusercontent.com/Slendy4514/ComplementAIry/main/plugin/.claude-plugin/plugin.json';
const ESPERA_MS = 3000;
// Para anotar por turnos: cuándo se da por abandonado un turno y cuánto se espera el propio, como mucho.
const ABANDONO_MS = 1000;
const TURNO_MS = 2000;

// Tres números con puntos y, si acaso, una terminación. Lo demás no llega al aviso, que lo lee la IA.
const esVersion = (v) => typeof v === 'string' && v.length <= 40 && /^\d+\.\d+\.\d+[A-Za-z0-9.+-]*$/.test(v);

// Una parte del comando, lista para pegar en la terminal aunque lleve espacios, comillas o $.
const entreComillas = (texto) => `'${texto.replaceAll("'", "'\\''")}'`;

// Escribe de una vez: si nadie lee la salida, el error lo atrapa el programa y sale igual con código 0.
const decir = (texto) => writeSync(1, texto);

const rutaAnotado = (carpeta) => join(carpeta, 'new-version.json');

// Lo anotado; si falta o está roto, nunca se preguntó y está encendido.
function anotado(carpeta) {
  try {
    const { checked, off } = JSON.parse(readFileSync(rutaAnotado(carpeta), 'utf8'));
    return { checked: typeof checked === 'string' ? checked : undefined, off: off === true };
  } catch {
    return { checked: undefined, off: false };
  }
}

const anotar = (carpeta, datos) => writeFileSync(rutaAnotado(carpeta), JSON.stringify(datos));

// Corre `hacer` mientras los demás chats, `off` y `on` esperan, para que nadie escriba sobre lo que otro acaba de
// anotar. Dura lo que tarda en leer y escribir un archivo: la pregunta a GitHub va fuera.
//
// El candado es una carpeta con la ficha de su dueño adentro. Se arma aparte y se pone con un solo cambio de nombre,
// que falla si ya hay otro puesto.
function porTurnos(carpeta, hacer) {
  mkdirSync(carpeta, { recursive: true });
  const candado = join(carpeta, 'new-version.lock');
  const ficha = randomUUID();
  const armado = `${candado}-${ficha}`;
  try {
    mkdirSync(armado);
    writeFileSync(join(armado, ficha), '');
    ponerCandado(armado, candado);
    try {
      return hacer();
    } finally {
      quitarCandado(candado, ficha);
    }
  } finally {
    rmSync(armado, { recursive: true, force: true });
  }
}

// Si el mismo dueño sigue ahí pasado ABANDONO_MS, su chat se cortó a mitad: se le quita y se sigue. Se mide lo que
// este proceso lleva viéndolo, no la fecha del archivo, para no depender de que el reloj esté bien.
function ponerCandado(armado, candado) {
  const empezo = performance.now();
  let dueno;
  let vistoDesde = empezo;
  for (;;) {
    try {
      return renameSync(armado, candado);
    } catch (error) {
      if (performance.now() - empezo > TURNO_MS) throw error;
    }
    const actual = duenoDe(candado);
    if (actual !== dueno) [dueno, vistoDesde] = [actual, performance.now()];
    else if (performance.now() - vistoDesde > ABANDONO_MS) quitarCandado(candado, dueno);
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 5);
  }
}

function duenoDe(candado) {
  try {
    return readdirSync(candado)[0];
  } catch {
    return undefined;
  }
}

// Quita solo el candado de ese dueño: si ya lo puso otro, su ficha es distinta y la carpeta, con algo adentro, no se
// puede borrar.
function quitarCandado(candado, ficha) {
  try {
    if (ficha) rmSync(join(candado, ficha), { force: true });
    rmdirSync(candado);
  } catch {
    // Ya no está, o es de otro.
  }
}

// El día de hoy según el reloj de la computadora, no en hora universal.
function hoy() {
  const d = new Date();
  const dos = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;
}

function instalada() {
  const plugin = process.env.CLAUDE_PLUGIN_ROOT || dirname(dirname(PROGRAMA));
  const v = JSON.parse(readFileSync(join(plugin, '.claude-plugin', 'plugin.json'), 'utf8')).version;
  return esVersion(v) ? v : null;
}

function esMasNueva(a, b) {
  const partes = (v) => v.match(/^(\d+)\.(\d+)\.(\d+)(-?)/);
  const [, ...deA] = partes(a);
  const [, ...deB] = partes(b);
  for (let i = 0; i < 3; i++) {
    const [x, y] = [BigInt(deA[i]), BigInt(deB[i])];
    if (x !== y) return x > y;
  }
  return !deA[3] && Boolean(deB[3]);
}

// Lo que corre el proceso hijo. No sigue redirecciones: se pide una sola vez, y solo vale un 200. Mira aquí que la
// versión sea un texto, porque al pasar por la salida una lista como ["9.9.9"] ya parecería uno.
const PREGUNTA = `
const { writeSync } = require('node:fs');
(async () => {
  const respuesta = await fetch(process.argv[1], { redirect: 'manual' });
  if (respuesta.status !== 200) return;
  const { version } = await respuesta.json();
  if (typeof version === 'string') writeSync(1, version);
})().catch(() => {}).finally(() => process.exit(0));
`;

// La versión publicada, o null si no llega una válida a tiempo. Pregunta en un proceso hijo porque una búsqueda
// de DNS colgada no se puede cancelar, y ni process.exit() deja salir hasta que termine; al hijo se le puede matar.
function publicada() {
  const { stdout } = spawnSync(
    process.execPath,
    ['-e', PREGUNTA, '--', process.env.COMPLEMENTAIRY_VERSION_URL || PUBLICADA],
    { timeout: ESPERA_MS, killSignal: 'SIGKILL', stdio: ['ignore', 'pipe', 'ignore'], encoding: 'utf8', windowsHide: true },
  );
  return esVersion(stdout) ? stdout : null;
}

function inicio() {
  const carpeta = process.env.CLAUDE_PLUGIN_DATA;
  // Una ruta relativa caería en el proyecto.
  if (!carpeta || !isAbsolute(carpeta)) return;
  const actual = instalada();
  if (!actual) return;

  const dia = hoy();
  const toca = ({ checked, off }) => !off && checked !== dia;
  if (!toca(anotado(carpeta))) return;
  // Antes de preguntar: si GitHub no responde, no se insiste hasta mañana. Si no se puede anotar, no pregunta.
  // Vuelve a mirar en su turno: otro chat pudo anotar el día, o un `off` apagarlo, mientras esperaba.
  const pregunta = porTurnos(carpeta, () => {
    const datos = anotado(carpeta);
    if (!toca(datos)) return false;
    anotar(carpeta, { checked: dia, off: datos.off });
    return true;
  });
  if (!pregunta) return;

  const nueva = publicada();
  if (!nueva || !esMasNueva(nueva, actual)) return;

  const additionalContext = [
    `Hay una versión nueva de complementAIry: está instalada la ${actual} y ya salió la ${nueva}.`,
    'Cuéntaselo a la persona en palabras simples, sin instalar nada: lo decide y lo hace ella.',
    'Para instalarla: escribe /plugin → Marketplaces → Update marketplace.',
    `Si no quiere más este aviso, se apaga con: node ${entreComillas(PROGRAMA)} off ${entreComillas(resolve(carpeta))}`,
  ].join('\n');
  decir(JSON.stringify({ hookSpecificOutput: { hookEventName: 'SessionStart', additionalContext } }));
}

function cambiar(off, dada) {
  const noSePudo = (motivo) =>
    decir(`No se pudo ${off ? 'apagar' : 'encender'} el aviso de versión nueva de complementAIry: ${motivo}.\n`);
  const carpeta = dada || process.env.CLAUDE_PLUGIN_DATA;
  if (!carpeta) return noSePudo('falta la carpeta donde se anota');
  if (!isAbsolute(carpeta)) return noSePudo('la carpeta donde se anota tiene que ser una ruta completa');
  try {
    porTurnos(carpeta, () => anotar(carpeta, { checked: anotado(carpeta).checked, off }));
  } catch (error) {
    return noSePudo(`no se puede escribir new-version.json en esa carpeta (${error.code ?? 'error desconocido'})`);
  }
  decir(`${off ? 'Apagado' : 'Encendido'} el aviso de versión nueva de complementAIry. Anotado en: ${resolve(carpeta)}\n`);
}

const apagar = (carpeta) => cambiar(true, carpeta);
const encender = (carpeta) => cambiar(false, carpeta);

try {
  ({ start: inicio, off: apagar, on: encender })[process.argv[2]]?.(process.argv[3]);
} catch {
  // Falla abierto.
}

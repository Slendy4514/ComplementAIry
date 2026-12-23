#!/usr/bin/env node
// El aviso de plugin actualizado: si complementAIry cambió de versión desde la última vista en el proyecto,
// la IA lo sabe al empezar el chat y propone lo nuevo antes de cambiar algo.
//
//   start   Al empezar un chat (SessionStart). Compara la versión instalada con la anotada en el proyecto y,
//           si son distintas, avisa. Sin versión anotada, avisa si el proyecto ya usaba complementAIry (tiene
//           complementairy/); si es nuevo, anota la instalada sin avisar.
//   seen [versión] [raíz]
//           Lo corre la IA al terminar, con el comando que trae el aviso: anota esa versión en ese proyecto, o la
//           instalada en el actual si no se dan. Si no puede, lo dice. Hasta entonces, el aviso se repite.
//
// Falla abierto: ante cualquier error, no avisa. La versión vista vive en .state/plugin-version.json.

import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const rutaVista = (raiz) => join(raiz, '.state', 'plugin-version.json');

// Tres números con puntos y, si acaso, una terminación. Lo demás no llega al aviso, que lo lee la IA.
const esVersion = (v) => typeof v === 'string' && v.length <= 40 && /^\d+\.\d+\.\d+[A-Za-z0-9.+-]*$/.test(v);

// La versión que trae un archivo JSON, o null si falta, está roto o no trae una válida.
function version(ruta) {
  try {
    const v = JSON.parse(readFileSync(ruta, 'utf8')).version;
    return esVersion(v) ? v : null;
  } catch {
    return null;
  }
}

// Una parte del comando, lista para pegar en la terminal aunque lleve espacios, comillas o $.
const entreComillas = (texto) => `'${texto.replaceAll("'", "'\\''")}'`;

function esCarpeta(ruta) {
  try {
    return statSync(ruta).isDirectory();
  } catch {
    return false;
  }
}

const instalada = (plugin) => version(join(plugin, '.claude-plugin', 'plugin.json'));

function anotar(raiz, v) {
  const ruta = rutaVista(raiz);
  mkdirSync(dirname(ruta), { recursive: true });
  writeFileSync(ruta, JSON.stringify({ version: v }));
}

function inicio() {
  const plugin = process.env.CLAUDE_PLUGIN_ROOT;
  const nueva = plugin && instalada(plugin);
  if (!nueva) return;

  const entrada = JSON.parse(readFileSync(0, 'utf8'));
  const raiz = process.env.CLAUDE_PROJECT_DIR || entrada.cwd;
  const vista = version(rutaVista(raiz));
  if (vista === nueva) return;
  if (!vista && !existsSync(join(raiz, 'complementairy'))) return anotar(raiz, nueva);

  const cambio = vista
    ? `complementAIry cambió de versión: este proyecto se usó por última vez con la ${vista} y ahora está instalada la ${nueva}.`
    : `complementAIry cambió de versión: este proyecto se usó con una versión anterior, no se sabe cuál, y ahora está instalada la ${nueva}.`;
  const programa = resolve(plugin, 'hooks', 'plugin-updated.mjs');
  const comando = `node ${entreComillas(programa)} seen ${entreComillas(nueva)} ${entreComillas(resolve(raiz))}`;
  const additionalContext = [
    cambio,
    `Lee qué cambió en ${join(plugin, 'skills', 'way-of-working', 'whats-new.md')} y cuéntaselo a la persona en palabras simples.`,
    'Si algo de su proyecto conviene cambiarlo por esto, pregúntale antes de cambiarlo.',
    `Al terminar, anota esta versión para que el aviso no se repita: ${comando}`,
  ].join('\n');
  process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: 'SessionStart', additionalContext } }));
}

function visto(dada, raizDada) {
  const noSePudo = (motivo) => process.stdout.write(`No se pudo anotar la versión de complementAIry: ${motivo}.\n`);
  if (dada !== undefined && !esVersion(dada)) return noSePudo('la versión dada no es válida');

  const plugin = process.env.CLAUDE_PLUGIN_ROOT || dirname(dirname(fileURLToPath(import.meta.url)));
  const nueva = dada ?? instalada(plugin);
  if (!nueva) return;

  const raiz = raizDada ?? (process.env.CLAUDE_PROJECT_DIR || process.cwd());
  if (!esCarpeta(raiz)) return noSePudo('la raíz del proyecto no es una carpeta');
  try {
    anotar(raiz, nueva);
  } catch (error) {
    return noSePudo(`no se puede escribir en .state/plugin-version.json (${error.code ?? 'error desconocido'})`);
  }
  process.stdout.write(`Anotada la versión ${nueva} de complementAIry en este proyecto.\n`);
}

try {
  ({ start: inicio, seen: visto })[process.argv[2]]?.(...process.argv.slice(3));
} catch {
  // Falla abierto.
}

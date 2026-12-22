#!/usr/bin/env node
// La forma de trabajo llega al chat: al empezar la sesión (SessionStart), dentro del plugin, le da a la IA el texto de
// skills/way-of-working/start.md. Un plugin no puede sumar un CLAUDE.md al proyecto de otra persona, así que sin esto la
// IA no sabría cómo se trabaja aquí. Fuera del plugin no hace nada: ahí ya hay un CLAUDE.md.
//
// En el texto, ${CLAUDE_PLUGIN_ROOT} se cambia por la ruta del plugin: esa variable la reciben los controles, pero no
// la terminal de la IA, y los comandos del texto no andarían.
//
// Claude Code entrega hasta 10.000 caracteres por campo. Si el texto pasa de TOPE, no se manda cortado: un aviso va a la
// salida de errores y la sesión empieza sin él. Lo mismo si falta el archivo. Nunca frena.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { carpetaDelPlugin, dentroDelPlugin } from './vault.mjs';

const TOPE = 9500;

function texto() {
  const plugin = carpetaDelPlugin();
  const ruta = join(plugin, 'skills', 'way-of-working', 'start.md');
  // Con una función, un «$» en la ruta va tal cual.
  const entero = readFileSync(ruta, 'utf8').replace(/\$\{CLAUDE_PLUGIN_ROOT\}/g, () => plugin);
  if (entero.length > TOPE) throw new Error(`${ruta} tiene ${entero.length} caracteres, y el tope es ${TOPE}: no se mandó.`);
  return entero;
}

if (dentroDelPlugin()) {
  try {
    process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: 'SessionStart', additionalContext: texto() } }));
  } catch (e) {
    process.stderr.write(`way-of-working.mjs: ${e.message}\n`);
  }
}

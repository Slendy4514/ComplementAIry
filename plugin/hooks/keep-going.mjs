#!/usr/bin/env node
// El control de seguir avanzando: la IA no termina su turno sin nada en marcha si queda algo que pueda hacer.
//
//   stop    Al terminar cada turno de la IA (Stop). Si no hay subagentes corriendo, no le preguntó nada a la
//           persona y no está cerrando con un corte, la hace seguir una vez: que lance lo ya decidido, traiga
//           la pregunta siguiente o diga en una línea que no queda nada. Como mucho 5 veces entre un mensaje
//           de la persona y el siguiente, para que los informes no la hagan seguir sin fin.
//   prompt  Con cada mensaje (UserPromptSubmit). Si es de la persona, borra la cuenta de esa sesión; los
//           informes de las subagentes no la borran.
//
// Falla abierto: ante cualquier error, o si le falta un dato para saberlo, no imprime nada y el turno termina.
// La cuenta vive en .state/keep-going.json; la marca del corte la lee de .state/cut.json, que escribe cut.mjs.

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const TOPE = 5;
const DIAS_30 = 30 * 24 * 60 * 60 * 1000;
const LINEA_DEL_CORTE = /^✂\uFE0F?\s*Corte\b/;
const PREGUNTA = /[?？؟]/;
const INFORME = /^\s*<(agent-message|task-notification)/;

const MOTIVO =
  'No hay ninguna subagente en marcha y no dejaste ninguna pregunta. ' +
  'Si hay algo ya decidido que nada bloquea, lánzalo ahora en segundo plano, aunque falte decidir el resto; ' +
  'si lo que sigue depende de la persona, trae la pregunta siguiente en el selector. ' +
  'Si no queda nada, o la persona pidió una pausa, dilo en una línea y termina.';

const esObjeto = (o) => typeof o === 'object' && o !== null && !Array.isArray(o);

// Un servidor encendido también es una tarea, pero sin agent_type: no cuenta.
const subagenteEnMarcha = (t) => Boolean(t?.agent_type) && (!t.status || ['running', 'pending'].includes(t.status));

// Si el archivo falta o está roto, la sesión cuenta como no marcada.
function corteMarcado(raiz, sesion) {
  try {
    const { marked } = JSON.parse(readFileSync(join(raiz, '.state', 'cut.json'), 'utf8'));
    return Object.hasOwn(marked, sesion);
  } catch {
    return false;
  }
}

const rutaDeCuentas = (raiz) => join(raiz, '.state', 'keep-going.json');

// Las cuentas de todas las sesiones: vacías si el archivo falta, null si está roto.
function leerCuentas(raiz) {
  let texto;
  try {
    texto = readFileSync(rutaDeCuentas(raiz), 'utf8');
  } catch (error) {
    if (error.code === 'ENOENT') return {};
    throw error;
  }
  try {
    const cuentas = JSON.parse(texto);
    return esObjeto(cuentas) ? cuentas : null;
  } catch {
    return null;
  }
}

function guardarCuentas(raiz, cuentas) {
  const ruta = rutaDeCuentas(raiz);
  mkdirSync(dirname(ruta), { recursive: true });
  writeFileSync(ruta, JSON.stringify(cuentas));
}

function fin(entrada, raiz) {
  // La IA que guarda los sobres corre aparte: no se la hace seguir.
  if (process.env.ENVELOPE_CUSTODIAN === '1') return;

  const { session_id: sesion, last_assistant_message: mensaje, background_tasks: tareas } = entrada;
  if (typeof sesion !== 'string' || typeof mensaje !== 'string' || !Array.isArray(tareas)) return;
  // Verdadero: ya siguió por un control. Si falta, no se puede saber.
  if (entrada.stop_hook_active !== false) return;
  if (tareas.some(subagenteEnMarcha)) return;

  const parrafo = mensaje.trim().split(/\r?\n[^\S\n]*\r?\n/).pop();
  if (PREGUNTA.test(parrafo)) return;
  const ultima = parrafo.split('\n').pop().trim();
  if (LINEA_DEL_CORTE.test(ultima)) return;
  if (corteMarcado(raiz, sesion)) return;

  const cuentas = leerCuentas(raiz);
  if (!cuentas) return;
  const veces = Object.hasOwn(cuentas, sesion) ? cuentas[sesion]?.count : 0;
  if (!Number.isInteger(veces) || veces < 0 || veces >= TOPE) return;

  // Se guarda antes de hacerla seguir: si no se puede guardar, el tope no la frenaría y el turno termina.
  const ahora = Date.now();
  const otras = Object.entries(cuentas).filter(([id, c]) => id !== sesion && !(ahora - c?.when >= DIAS_30));
  guardarCuentas(raiz, Object.fromEntries([...otras, [sesion, { count: veces + 1, when: ahora }]]));
  process.stdout.write(JSON.stringify({ decision: 'block', reason: MOTIVO }));
}

function pedido(entrada, raiz) {
  const { session_id: sesion, prompt: texto } = entrada;
  if (typeof texto !== 'string' || INFORME.test(texto)) return;
  const cuentas = leerCuentas(raiz);
  if (!cuentas) return guardarCuentas(raiz, {});
  if (!Object.hasOwn(cuentas, sesion)) return;
  delete cuentas[sesion];
  guardarCuentas(raiz, cuentas);
}

try {
  const entrada = JSON.parse(readFileSync(0, 'utf8'));
  const raiz = process.env.CLAUDE_PROJECT_DIR || entrada.cwd;
  if (process.argv[2] === 'stop') fin(entrada, raiz);
  if (process.argv[2] === 'prompt') pedido(entrada, raiz);
} catch {
  // Falla abierto.
}

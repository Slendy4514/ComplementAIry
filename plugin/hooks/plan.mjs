#!/usr/bin/env node
// El control del inicio: cada chat arranca por elegir los temas. Solo recuerda, no frena preguntas. Lo único que frena
// son las lecturas, búsquedas y comandos de la IA que conversa antes de la pregunta de temas armada: así la pregunta
// sale enseguida, y mientras tanto pueden trabajar las subagentes.
//
//   start     Al empezar la sesión: anota cuándo empezó el chat y si había pregunta armada al abrirlo, y le da a la IA
//             el recordatorio, con la pregunta de temas armada, su explicación y en qué quedó cada tema. Retomar el
//             mismo chat (resume, compact) no es empezar: no cambia lo anotado y, si plan-reviewer ya trabajó en él,
//             no recuerda nada. Si falla, recuerda igual, anota que falló en ese chat y sale con 0.
//   mark      Antes de cada lectura, búsqueda o comando: si lo hace plan-reviewer, anota que trabajó en este chat. Si
//             lo hace la IA que conversa (sin agent_type), había pregunta armada al abrir este chat, la hay todavía y
//             no salió en él, lo frena; salvo que lea el archivo armado mismo cuando no cupo en el recordatorio, o
//             que `start` haya fallado en este chat. Si falla, no frena.
//   question  Con cada pregunta con opciones que el control del sobre deja pasar (lo llama envelope.mjs, antes de
//             sellar): si es igual a la armada (a cualquiera de sus cuestionarios), anota que salió en este chat.
//             Nunca frena ni imprime nada.
//
// Decisiones de la IA, para confirmar: un archivo armado roto cuenta
// como que no hay, y el recordatorio lo dice en una línea; con más de un cuestionario, cualquiera cuenta y deja leer
// desde el primero que sale; si el recordatorio pasa de 10.000 caracteres, va solo la ruta del archivo, y `mark` deja
// leer ese archivo; si el commit de ahora es otro que el anotado en el archivo, el recordatorio lo dice en una línea;
// `note` no va en el recordatorio; `explanation` y `topic_status`, sí.

import { spawnSync } from 'node:child_process';
import { accessSync, constants, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { esLaDeTemas, leerArchivoArmado } from './topics-question.mjs';
import { carpetaDeSobres, dentroDelPlugin, faltaLaBoveda, herramienta } from './vault.mjs';

const modo = process.argv[2];
const DIAS_30 = 30 * 24 * 60 * 60 * 1000;
// Lo que Claude Code entrega por campo: si el recordatorio pasa de esto, va solo la ruta del archivo armado.
const TOPE = 10000;
// Los nombres con que llega plan-reviewer: el del proyecto y el del plugin, que lleva su prefijo.
const PLAN_REVIEWER = ['plan-reviewer', 'complementairy:plan-reviewer'];

const responder = (objeto) => process.stdout.write(JSON.stringify(objeto));
const anotarError = (modo, e) => process.stderr.write(`plan.mjs ${modo}: ${e?.stack || e}\n`);
const esObjeto = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const esId = (v) => typeof v === 'string' && v !== '';
const leer = (ruta) => (existsSync(ruta) ? JSON.parse(readFileSync(ruta, 'utf8')) : null);

function lugares(raiz) {
  const carpeta = join(raiz, '.state');
  return {
    carpeta,
    inicio: join(carpeta, 'start.json'),
    revisado: join(carpeta, 'plan-reviewed.json'),
    preguntada: join(carpeta, 'topics-asked.json'),
  };
}

function guardar(lugar, ruta, objeto) {
  mkdirSync(lugar.carpeta, { recursive: true });
  writeFileSync(ruta, JSON.stringify(objeto));
}

// Los chats anotados, por su session_id, sin nada heredado: un session_id como «constructor» no se confunde con algo
// de los objetos de JavaScript. Lo que no tiene la forma de una lista de chats cuenta como ninguno.
function porChat(sesiones) {
  const limpio = Object.create(null);
  if (esObjeto(sesiones)) for (const [id, s] of Object.entries(sesiones)) limpio[id] = s;
  return limpio;
}

const vigentes = (sesiones) =>
  Object.fromEntries(Object.entries(sesiones).filter(([, s]) => typeof s?.when === 'number' && Date.now() - s.when < DIAS_30));

// Cuándo empezó cada chat: la extensión puede abrir un chat nuevo antes de retomar otro, así que guardar solo
// el último borraba el inicio del retomado. Acepta también el formato de antes, de un solo chat.
function sesiones(ruta) {
  const d = leer(ruta);
  if (!esObjeto(d)) return porChat(null);
  if (Object.hasOwn(d, 'sessions')) return porChat(d.sessions);
  return esId(d.session) ? porChat({ [d.session]: { when: d.when, source: d.source } }) : porChat(null);
}

// Los chats de un archivo, para anotar uno más: lo que no se puede leer se empieza de nuevo.
function paraAnotar(ruta, leerChats = (r) => porChat(leer(r)?.sessions)) {
  try {
    return leerChats(ruta);
  } catch {
    return porChat(null);
  }
}

// Cuándo trabajó plan-reviewer: `sessions`, por chat; `any_chat`, la última vez que no se supo en cuál (sin
// session_id, o anotado con el formato de antes, de una sola hora): cuenta para todos.
function trabajosPlanReviewer(ruta) {
  const d = leer(ruta);
  if (!esObjeto(d)) return { sessions: porChat(null) };
  if (Object.hasOwn(d, 'sessions')) return { sessions: porChat(d.sessions), any_chat: d.any_chat };
  return { sessions: porChat(null), any_chat: d.when };
}

// ¿Trabajó plan-reviewer en este chat, desde que empezó?
function trabajoPlanReviewer(ruta, id, desde) {
  const { sessions, any_chat } = trabajosPlanReviewer(ruta);
  return [sessions[id]?.when, any_chat].some((cuando) => typeof cuando === 'number' && cuando >= desde);
}

// `when` es la última vez en cualquier chat: solo informa, no se compara con nada.
function anotarPlanReviewer(lugar, id) {
  const when = Date.now();
  let trabajos;
  try {
    trabajos = trabajosPlanReviewer(lugar.revisado);
  } catch {
    trabajos = { sessions: porChat(null) }; // roto: se empieza de nuevo
  }
  if (esId(id)) trabajos.sessions[id] = { when };
  else trabajos.any_chat = when;
  guardar(lugar, lugar.revisado, { when, any_chat: trabajos.any_chat, sessions: vigentes(trabajos.sessions) });
}

// Si había pregunta armada al abrir un chat ya anotado: true o false. undefined si no se sabe: es nuevo, o `start`
// falló al abrirlo y todavía no corrió bien en él.
function alAbrir(anotado) {
  if (!anotado || (anotado.failed === true && anotado.prepared === undefined)) return undefined;
  return anotado.prepared === true;
}

// `start` falló: lo anota en este chat, para que `mark` no lo frene. Sin session_id, deja al menos start.json sin él,
// que para `mark` es lo mismo. Conserva cuándo empezó y si había pregunta armada al abrirlo, si se sabe: un chat que
// ya estaba bien anotado sin `prepared` (el formato de antes) no la tenía, y no la gana por fallar al retomarlo.
function anotarFalla(raiz, id) {
  try {
    if (!raiz) return;
    const lugar = lugares(raiz);
    const todas = paraAnotar(lugar.inicio, sesiones);
    if (esId(id)) {
      const antes = typeof todas[id]?.when === 'number' ? todas[id] : undefined;
      todas[id] = { when: antes ? antes.when : Date.now(), prepared: alAbrir(antes), failed: true };
    }
    guardar(lugar, lugar.inicio, { sessions: vigentes(todas) });
  } catch (e) {
    anotarError('start', e);
  }
}

// ---------- El recordatorio ----------

const COMUN_1 =
  'Si el primer mensaje de la persona trae un tema nuevo o algo diferente, cuéntalo ya como elegido, sin cambiar la pregunta, y dilo en una línea. ' +
  'La cola (lo que espera las palabras de la persona) no sale como opción: se toca en todo chat, salvo que la persona la deje para luego.';

// Cómo se lanza plan-reviewer: dentro del plugin lleva el prefijo, y el proyecto no tiene un CLAUDE.md que la explique.
const REVISORA = dentroDelPlugin() ? 'complementairy:plan-reviewer' : 'plan-reviewer';
const DONDE_SE_EXPLICA = dentroDelPlugin() ? '' : ' (CLAUDE.md, «Subagentes de las sesiones»)';

const pasoDos = (hayArmada) =>
  '2. Cuando la persona elija, dile en el mensaje qué recomiendas seguir, o avísale si los temas elegidos están muy separados' +
  (hayArmada ? ' (la pregunta de temas no lleva sobre). ' : '. ') +
  `Lanza la subagente ${REVISORA}${DONDE_SE_EXPLICA} en segundo plano, ` +
  'con los temas abiertos, que siguen solos, los nuevos que se abrieron en la pregunta de temas y lo que se sumó del primer mensaje de la persona, ' +
  'y pon su informe entero en el archivo de trabajo cuando llegue.';

const PASO_3 =
  `3. Nada espera ese informe: las preguntas y el trabajo en segundo plano empiezan enseguida; si ${REVISORA} encuentra algo, se trae en el cuestionario siguiente.`;

// Dónde escribe la IA el borrador de un sobre. Dentro del plugin va en la bóveda; si falta, el lugar se sabe cuando
// create-vault.mjs la crea, y él lo dice.
function borrador(raiz) {
  if (!raiz || !dentroDelPlugin()) return '.envelopes/new.md';
  return faltaLaBoveda() ? 'el archivo que dice create-vault.mjs al crear la bóveda' : join(carpetaDeSobres(raiz), 'new.md');
}

const pasoUnoSinArmada = (raiz) =>
  '1. No hay pregunta de temas armada: lee lo pendiente y ármala tú; tu primera pregunta con opciones de este chat cuenta como la de temas. ' +
  `Como la armas tú, lleva sobre, como cualquier otra: antes de preguntar, escribe su borrador en ${borrador(raiz)}. ` +
  'Arriba del selector van los dos: la explicación de fuera de cada pregunta, con un caso inventado, y en qué quedó cada tema abierto. ' +
  COMUN_1;

// Dentro del plugin, la primera vez no hay bóveda: antes que nada se le pregunta a la persona dónde la quiere.
const pasoBoveda = (raiz) =>
  'Antes de todo lo demás, el comienzo: la persona todavía no tiene su ComplementarIA, su bóveda personal: una carpeta suya, fuera del proyecto, donde complementAIry guarda en qué quedó cada sesión, sus palabras y los sobres. ' +
  'Primero pregúntale, en un mensaje sin selector, si ya conoce complementAIry y si programa, y espera su respuesta. ' +
  'Si no lo conoce, explícale en palabras simples qué es, qué son su ComplementarIA y el ComplementAIry Vault del proyecto (la carpeta complementairy/, con sus decisiones) y que Obsidian es opcional; si ya lo conoce, no se lo expliques. ' +
  'Después pregúntale dónde quiere su ComplementarIA, o dónde está si ya tiene una, con AskUserQuestion, en una pregunta con el encabezado «Bóveda», sin otras decisiones en el mismo cuestionario; esa pregunta no lleva sobre. ' +
  'Cada opción es una carpeta, con su ruta completa o con ~/. Si ya tiene una bóveda, sirve esa: lo que haya en ella no se cambia. Cuando responda, corre:\n' +
  `node "${herramienta('create-vault.mjs')}" --at "<la carpeta que eligió>"${raiz ? ` --project "${raiz}"` : ''}\n` +
  'Cuéntale en una línea dónde quedó, anota en su profile.md lo que respondió y qué le explicaste, y después sigue con esto, donde la pregunta de la bóveda no cuenta como la de temas:';

// Los pasos cuando no hay pregunta armada.
const pasosSinArmada = (raiz) => [
  ...(faltaLaBoveda() ? [pasoBoveda(raiz)] : []),
  pasoUnoSinArmada(raiz),
  pasoDos(false),
  PASO_3,
];

function pasoUno(armada, grande) {
  if (grande) {
    return (
      '1. Si todavía no se eligieron temas, tu primera respuesta es la pregunta de temas que dejó armada la sesión anterior, sin cambiarla. ' +
      `No cabe en este recordatorio: léela tú con Read en ${armada.ruta}, que es lo único que puedes leer antes de mostrarla. ` +
      'Pasa a AskUserQuestion el campo questions de cada cuestionario de su campo questionnaires tal cual, en su orden, uno enseguida del otro. ' +
      'Fuera de ese archivo, antes de ella no busques ni leas nada: solo puedes lanzar subagentes en segundo plano. ' +
      'Hasta que salga, tus demás lecturas, búsquedas y comandos quedan frenados (los de las subagentes, no). ' +
      'Arriba del selector van los dos, sin cambiarlos: la explicación de fuera de cada pregunta (su campo explanation) y, debajo, ' +
      'en qué quedó cada tema abierto (su campo topic_status). Su campo note es para quien la arma, no para ti. ' +
      COMUN_1
    );
  }
  return (
    '1. Si todavía no se eligieron temas, tu primera respuesta es la pregunta de temas que dejó armada la sesión anterior (abajo), ' +
    'sin cambiarla: pasa a AskUserQuestion el campo questions de cada cuestionario tal cual, en su orden, uno enseguida del otro. ' +
    'Antes de ella no busques ni leas nada: solo puedes lanzar subagentes en segundo plano. ' +
    'Hasta que salga, tus lecturas, búsquedas y comandos quedan frenados (los de las subagentes, no). ' +
    'Arriba del selector van los dos, sin cambiarlos: la explicación de fuera de cada pregunta y, debajo, en qué quedó cada tema abierto (abajo). ' +
    COMUN_1
  );
}

// Si el commit de ahora es otro que el anotado al armar la pregunta, una línea que lo dice. Si no se puede saber (sin
// commit anotado, sin git, fuera de un repositorio), nada.
function lineaDelCommit(raiz, commit) {
  try {
    if (!raiz || !commit || !/^[0-9a-f]{4,64}$/i.test(commit)) return null;
    const r = spawnSync('git', ['rev-parse', 'HEAD'], {
      cwd: raiz,
      encoding: 'utf8',
      timeout: 3000,
      stdio: ['ignore', 'pipe', 'ignore'],
    });
    const ahora = r.status === 0 ? String(r.stdout).trim().toLowerCase() : '';
    if (!/^[0-9a-f]{40,64}$/.test(ahora)) return null;
    const anotado = commit.toLowerCase();
    if (ahora.startsWith(anotado)) return null;
    return (
      `Algo cambió después del cierre: el commit de ahora (${ahora.slice(0, Math.max(7, anotado.length))}) no es el anotado al armar la pregunta (${anotado}). ` +
      'Muéstrala igual, sin cambios, y avisa en una línea junto al selector que algo cambió desde el cierre.'
    );
  } catch {
    return null;
  }
}

const enLista = (lista, siVacia) => (lista.length ? lista.map((s) => `- ${s}`) : [`- ${siVacia}`]);

// El recordatorio, y si pasó del tope (entonces trae solo la ruta del archivo armado). Nunca falla.
function recordatorio(raiz) {
  const archivo = leerArchivoArmado(raiz);
  if (archivo.estado !== 'bien') {
    const lineas = pasosSinArmada(raiz);
    if (archivo.estado === 'roto') {
      lineas.push(
        `El archivo de la pregunta de temas armada (${archivo.ruta}) está roto: no es JSON o no tiene la forma de su formato. Ármala tú, como si no hubiera una armada.`,
      );
    }
    return { texto: lineas.join('\n'), grande: false };
  }
  const armada = archivo.armada;
  const cambio = lineaDelCommit(raiz, armada.commit);
  const avisos = cambio ? [cambio] : [];
  const completo = [
    pasoUno(armada, false),
    pasoDos(true),
    PASO_3,
    ...avisos,
    'Arriba del selector, la explicación de fuera de cada pregunta, sin cambiarla:',
    ...enLista(armada.explicacion, '(el archivo no la trae)'),
    'Debajo de la explicación, en qué quedó cada tema abierto, sin cambiarlo:',
    ...enLista(armada.enQueQuedo, '(no hay temas abiertos)'),
    `La pregunta de temas armada (${armada.ruta}):`,
    ...armada.cuestionarios.map((c, i) => `Cuestionario ${i + 1}: ${JSON.stringify({ questions: c.questions })}`),
  ].join('\n');
  if (completo.length <= TOPE) return { texto: completo, grande: false };
  return { texto: [pasoUno(armada, true), pasoDos(true), PASO_3, ...avisos].join('\n'), grande: true };
}

function recordar(raiz, id) {
  let texto;
  try {
    texto = recordatorio(raiz).texto;
  } catch (e) {
    anotarError('start', e);
    anotarFalla(raiz, id);
    texto = pasosSinArmada(raiz).join('\n');
  }
  responder({ hookSpecificOutput: { hookEventName: 'SessionStart', additionalContext: texto } });
}

// ---------- start ----------

function inicio() {
  let raiz = process.env.CLAUDE_PROJECT_DIR || undefined;
  let id;
  try {
    const entrada = JSON.parse(readFileSync(0, 'utf8'));
    raiz = process.env.CLAUDE_PROJECT_DIR || entrada?.cwd;
    id = entrada?.session_id;
    if (!raiz || !esId(id)) return recordar(raiz, id);
    const lugar = lugares(raiz);
    const todas = sesiones(lugar.inicio);
    const previo = Object.hasOwn(todas, id) ? todas[id] : undefined;
    // Un chat anotado sin una hora que se pueda leer cuenta como nuevo.
    const antes = typeof previo?.when === 'number' ? previo : undefined;
    // source: para comprobar cómo se abrió. El mismo chat, retomado, conserva cuándo empezó; si antes `start` falló en
    // él (failed), ya no cuenta.
    // prepared: si había pregunta armada al abrirlo. Retomarlo no lo cambia; si `start` falló al abrirlo, cuenta lo
    // que hay ahora, la primera vez que corre bien.
    const prepared = alAbrir(antes) ?? leerArchivoArmado(raiz).estado === 'bien';
    todas[id] = { when: antes ? antes.when : Date.now(), source: entrada.source, prepared };
    guardar(lugar, lugar.inicio, { sessions: vigentes(todas) });
    if (antes && trabajoPlanReviewer(lugar.revisado, id, antes.when)) return;
    recordar(raiz, id);
  } catch (e) {
    // Si falla, recuerda igual, como en un chat nuevo, y en este chat no se frena nada.
    anotarError('start', e);
    anotarFalla(raiz, id);
    recordar(raiz, id);
  }
}

// ---------- mark ----------

// ¿Salió la pregunta de temas en este chat? null si no se puede saber ni anotar (.state/ o topics-asked.json que no
// son lo que deberían, o no se pueden escribir, o no hay session_id): es una falla, y una falla no frena.
function yaSalio(lugar, id) {
  if (!esId(id)) return null;
  if (existsSync(lugar.carpeta)) {
    if (!statSync(lugar.carpeta).isDirectory()) return null;
    accessSync(lugar.carpeta, constants.W_OK);
  }
  if (!existsSync(lugar.preguntada)) return false;
  if (!statSync(lugar.preguntada).isFile()) return null;
  accessSync(lugar.preguntada, constants.W_OK);
  let datos;
  try {
    datos = JSON.parse(readFileSync(lugar.preguntada, 'utf8'));
  } catch {
    return null;
  }
  return Object.hasOwn(porChat(datos?.sessions), id);
}

// ¿Lee con Read el archivo armado mismo?
function leeElArchivoArmado(entrada, ruta) {
  const archivo = entrada.tool_input?.file_path;
  if (entrada.tool_name !== 'Read' || typeof archivo !== 'string' || !archivo) return false;
  return resolve(typeof entrada.cwd === 'string' ? entrada.cwd : '.', archivo) === resolve(ruta);
}

// ¿Había pregunta armada al abrir este chat? Solo si `start` lo anotó así y no falló en él. Sin start.json, sin este
// chat en él o sin la marca (un chat de antes de que se anotara), no. Si start.json no se puede leer, falla, y una
// falla no frena.
function abrioConArmada(lugar, id) {
  const anotado = sesiones(lugar.inicio)[id];
  return anotado?.prepared === true && anotado.failed !== true;
}

function hayQueFrenar(entrada, raiz, lugar) {
  const archivo = leerArchivoArmado(raiz);
  if (archivo.estado !== 'bien') return false;
  if (!abrioConArmada(lugar, entrada.session_id)) return false;
  if (yaSalio(lugar, entrada.session_id) !== false) return false;
  // Si la armada no cupo en el recordatorio, la IA tiene que leer su archivo.
  if (leeElArchivoArmado(entrada, archivo.ruta) && recordatorio(raiz).grande) return false;
  return true;
}

function marcar() {
  let entrada;
  try {
    entrada = JSON.parse(readFileSync(0, 'utf8'));
  } catch (e) {
    return anotarError('mark', e);
  }
  if (!esObjeto(entrada)) return;
  const raiz = process.env.CLAUDE_PROJECT_DIR || entrada.cwd;
  if (!raiz) return;
  const lugar = lugares(raiz);
  if (PLAN_REVIEWER.includes(entrada.agent_type)) {
    try {
      anotarPlanReviewer(lugar, entrada.session_id);
    } catch (e) {
      anotarError('mark', e);
    }
  }
  if (entrada.agent_type) return;
  let frenar = false;
  try {
    frenar = hayQueFrenar(entrada, raiz, lugar);
  } catch (e) {
    anotarError('mark', e); // si falla, no frena
  }
  if (!frenar) return;
  responder({
    hookSpecificOutput: {
      hookEventName: 'PreToolUse',
      permissionDecision: 'deny',
      permissionDecisionReason:
        'Frenado por el control del inicio: hasta que muestres la pregunta de temas armada (la que te trajo el recordatorio del inicio), ' +
        'no puedes leer, buscar ni correr comandos tú misma. Muéstrala ya, sin cambiarla; antes solo puedes lanzar subagentes.',
    },
  });
}

// ---------- question ----------

function preguntar() {
  try {
    const entrada = JSON.parse(readFileSync(0, 'utf8'));
    const raiz = process.env.CLAUDE_PROJECT_DIR || entrada?.cwd;
    const id = entrada?.session_id;
    if (!raiz || !esId(id) || !esLaDeTemas(raiz, entrada.tool_input?.questions)) return;
    const lugar = lugares(raiz);
    const todas = paraAnotar(lugar.preguntada);
    if (Object.hasOwn(todas, id)) return;
    todas[id] = { when: Date.now() };
    guardar(lugar, lugar.preguntada, { sessions: vigentes(todas) });
  } catch (e) {
    anotarError('question', e); // nunca frena ni imprime nada
  }
}

const modos = { start: inicio, mark: marcar, question: preguntar };
if (Object.hasOwn(modos, modo)) modos[modo]();

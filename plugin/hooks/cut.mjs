#!/usr/bin/env node
// El control del corte: una sesión larga se cierra con todo guardado, y lo que sigue empieza en un chat nuevo.
//
//   stop    Al terminar cada turno de la IA (Stop). Si su mensaje termina con la línea del corte («✂ Corte»),
//           comprueba que no queden preguntas abiertas, tareas en segundo plano ni cambios sin
//           commit, y marca el corte con el id de la sesión. Si falta algo, no marca y dice qué:
//           con preguntas abiertas o sin commit, la IA sigue y lo resuelve; con una tarea corriendo, el corte
//           espera su informe.
//   prompt  Con cada mensaje (UserPromptSubmit). Con el corte marcado, frena todo menos /clear: los mensajes de
//           la persona y los informes que lleguen igual. Si el corte espera un informe, se lo
//           recuerda a la IA cuando llega. Pasado el tope de 300 mil tokens, se lo avisa a la IA.
//
// Falla abierto: ante cualquier error, no frena ni avisa. La marca vive en .state/cut.json;
// /clear empieza otra sesión, con otro id, que no está marcada.

import { spawnSync } from 'node:child_process';
import { closeSync, existsSync, fstatSync, mkdirSync, openSync, readFileSync, readSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const TOPE = 300_000;
const DIAS_30 = 30 * 24 * 60 * 60 * 1000;
const LINEA = /^✂️?\s*Corte\b/;
const INFORME = /^\s*<(agent-message|task-notification)\b/;

const responder = (objeto) => process.stdout.write(JSON.stringify(objeto));

function estado(raiz) {
  const ruta = join(raiz, '.state', 'cut.json');
  const datos = existsSync(ruta) ? JSON.parse(readFileSync(ruta, 'utf8')) : {};
  const vigentes = (o) => Object.fromEntries(Object.entries(o || {}).filter(([, s]) => Date.now() - s.when < DIAS_30));
  return {
    marcadas: vigentes(datos.marked),
    esperando: vigentes(datos.waiting),
    guardar() {
      mkdirSync(dirname(ruta), { recursive: true });
      writeFileSync(ruta, JSON.stringify({ marked: this.marcadas, waiting: this.esperando }));
    },
  };
}

// Las preguntas abiertas, según envelope.mjs.
function preguntasAbiertas(raiz) {
  const sobre = join(dirname(fileURLToPath(import.meta.url)), 'envelope.mjs');
  const r = spawnSync(process.execPath, [sobre, 'open-questions'], {
    input: '{}',
    encoding: 'utf8',
    env: { ...process.env, CLAUDE_PROJECT_DIR: raiz },
    timeout: 5000,
  });
  if (r.status !== 0) throw new Error(`envelope.mjs open-questions: ${r.stderr}`);
  return JSON.parse(r.stdout || '{}').open_questions || [];
}

// Los cambios sin commit. Si git no responde, no cuenta: el control falla abierto.
function sinCommit(raiz) {
  const r = spawnSync('git', ['-C', raiz, 'status', '--porcelain'], { encoding: 'utf8', timeout: 5000 });
  if (r.status !== 0) return [];
  return r.stdout.split('\n').filter(Boolean);
}

// El contexto de la última respuesta de la IA, como lo mide Claude Code. Lee solo el final del registro.
function contexto(registro) {
  if (!registro || !existsSync(registro)) return 0;
  const fd = openSync(registro, 'r');
  try {
    const tam = fstatSync(fd).size;
    const largo = Math.min(tam, 4 * 1024 * 1024);
    const buf = Buffer.alloc(largo);
    readSync(fd, buf, 0, largo, tam - largo);
    const lineas = buf.toString('utf8').split('\n');
    for (let i = lineas.length - 1; i >= 0; i--) {
      let d;
      try {
        d = JSON.parse(lineas[i]);
      } catch {
        continue;
      }
      const u = d?.type === 'assistant' && !d.isSidechain ? d.message?.usage : null;
      if (u) return (u.input_tokens || 0) + (u.cache_creation_input_tokens || 0) + (u.cache_read_input_tokens || 0);
    }
    return 0;
  } finally {
    closeSync(fd);
  }
}

function fin(entrada, raiz) {
  const mensaje = String(entrada.last_assistant_message || '');
  const ultima = mensaje.trim().split('\n').filter((l) => l.trim()).pop()?.trim() || '';
  if (!LINEA.test(ultima)) return;
  const sid = entrada.session_id;
  const e = estado(raiz);
  if (e.marcadas[sid]) return;

  const abiertas = preguntasAbiertas(raiz);
  const cambios = sinCommit(raiz);
  const faltas = [
    ...(abiertas.length ? [`queda abierta ${abiertas.map((t) => `«${t}»`).join(', ')}: respóndela o propón retirarla`] : []),
    ...(cambios.length ? [`hay ${cambios.length} cambio(s) sin commit`] : []),
  ];
  if (faltas.length) {
    const motivo = faltas.join('; ');
    // La IA sigue y lo resuelve, sin otro tema. Si ya siguió una vez por esto, no se la vuelve a hacer seguir.
    if (entrada.stop_hook_active) {
      e.esperando[sid] = { when: Date.now(), reason: motivo };
      e.guardar();
      return responder({ systemMessage: `✂ El corte no se marcó: ${motivo}.` });
    }
    return responder({
      decision: 'block',
      reason: `El corte no se marcó: ${motivo}. Resuélvelo, sin seguir otro tema, y vuelve a cerrar tu mensaje con la línea del corte.`,
      systemMessage: `✂ El corte no se marcó: ${motivo}. La IA lo resuelve.`,
    });
  }

  // Claude Code pasa solo las que corren o esperan; por si acaso, se filtra igual.
  const tareas = (entrada.background_tasks || []).filter((t) => t && (!t.status || ['running', 'pending'].includes(t.status)));
  if (tareas.length) {
    const cuales = tareas.map((t) => (t.agent_type ? `${t.agent_type} (${t.description || t.id})` : t.description || t.id)).join(', ');
    e.esperando[sid] = { when: Date.now(), reason: `sigue corriendo ${cuales}`, report: true };
    e.guardar();
    return responder({
      systemMessage: `✂ El corte espera: sigue corriendo ${cuales}. Cuando llegue su informe, la IA lo guarda y lo vuelve a marcar.`,
    });
  }

  e.marcadas[sid] = { when: Date.now() };
  delete e.esperando[sid];
  e.guardar();
  responder({ systemMessage: '✂ Corte marcado. Tu próximo mensaje se frena hasta que escribas /clear.' });
}

function pedido(entrada, raiz) {
  const sid = entrada.session_id;
  const texto = String(entrada.prompt || '');
  const e = estado(raiz);

  if (e.marcadas[sid]) {
    if (/^\s*\/clear\b/.test(texto)) return;
    return responder({
      decision: 'block',
      reason: '✂ Falta /clear: el corte de esta sesión está marcado. Escribe /clear para seguir en una sesión nueva.',
    });
  }

  const avisos = [];
  const espera = e.esperando[sid];
  if (espera) {
    const esInforme = INFORME.test(texto);
    if (espera.report && esInforme) {
      avisos.push(
        'El corte esperaba este informe: ponlo entero en el archivo de trabajo, haz commit y vuelve a cerrar tu mensaje con la línea del corte. No sigas otro tema.',
      );
    } else if (!esInforme) {
      avisos.push(`El corte no se marcó: ${espera.reason}.`);
    }
    if (avisos.length) {
      delete e.esperando[sid];
      e.guardar();
    }
  }

  const usado = contexto(entrada.transcript_path);
  if (usado > TOPE) {
    avisos.push(
      `El contexto va en ${Math.round(usado / 1000)} mil tokens, pasado el tope de 300 mil. Termina lo que tienes entre manos (una decisión o un cambio, no el paso entero), actualiza el handoff, haz commit y marca el corte.`,
    );
  }
  if (avisos.length) {
    responder({ hookSpecificOutput: { hookEventName: 'UserPromptSubmit', additionalContext: avisos.join('\n\n') } });
  }
}

try {
  const modo = process.argv[2];
  const entrada = JSON.parse(readFileSync(0, 'utf8'));
  const raiz = process.env.CLAUDE_PROJECT_DIR || entrada.cwd;
  // Para comprobar lo que trae cada evento (background_tasks), sin el texto de los mensajes.
  if (modo === 'stop') {
    mkdirSync(join(raiz, '.state'), { recursive: true });
    const { last_assistant_message: m, ...resto } = entrada;
    writeFileSync(join(raiz, '.state', 'last-stop.json'), JSON.stringify({ ...resto, message_length: String(m || '').length }, null, 2));
  }
  ({ stop: fin, prompt: pedido })[modo]?.(entrada, raiz);
} catch {
  // Falla abierto.
}

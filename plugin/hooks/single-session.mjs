#!/usr/bin/env node
// El freno de chats nuevos: una sola sesión de Claude Code por carpeta.
//
//   start    SessionStart. Sin otra sesión viva, anota esta ventana en el registro; con otra, se lo avisa a la IA.
//   prompt   UserPromptSubmit. Con otra sesión viva, frena el mensaje, salvo /take-folder, que pasa el
//            registro a esta ventana. Sin otra sesión viva, /take-folder se frena con «no hace falta tomarla».
//            /complementairy:take-folder, su nombre en el plugin, vale igual.
//   end      SessionEnd. Si el registro es de esta ventana y no fue un /clear, lo borra.
//
// La ventana es el proceso de Claude Code que corre la sesión (SINGLE_SESSION_PID, o el primer antepasado que lo sea:
// llamado «claude», o node con el cli.js de Claude Code instalado con npm). El registro vive en
// .claude/active-session.json; quien lo escribe o lo borra toma antes el candado, .claude/active-session.json.lock,
// para que dos chats a la vez no pasen los dos. Falla abierto: ante cualquier error, deja pasar, sale con 0 y no
// imprime nada en la salida estándar.

import { randomUUID } from 'node:crypto';
import {
  closeSync,
  linkSync,
  lstatSync,
  mkdirSync,
  openSync,
  readFileSync,
  realpathSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { basename, dirname, join } from 'node:path';

// El comando que nombran los avisos: el que sirve aquí. En el plugin (Claude Code pasa CLAUDE_PLUGIN_ROOT) lleva el
// prefijo. Escritos, los dos toman la carpeta siempre (esTomarCarpeta).
const TOMAR = process.env.CLAUDE_PLUGIN_ROOT ? '/complementairy:take-folder' : '/take-folder';

// Un candado más viejo que esto quedó de un control que se cortó (el control lo tiene tomado milisegundos). Es el único
// sitio donde se fija (decisión de la IA, para confirmar).
const VENCE_MS = 5_000;
// Cuánto espera antes de intentar de nuevo un candado tomado.
const REINTENTO_MS = 10;
// `end` corre al cerrar Claude Code, que lo corta pasado su `timeout` de settings.json, más corto que VENCE_MS: espera
// el candado como mucho esto y, si no lo toma, deja el registro, con el número de una ventana que ya se cierra y que
// después cuenta como un proceso que ya no existe (decisión de la IA, para confirmar).
const FIN_ESPERA_MS = 1_000;

const responder = (objeto) => process.stdout.write(JSON.stringify(objeto));

// Cada aviso de `prompt` frena el mensaje y le pide a Claude Code que no lo muestre debajo del aviso.
const aviso = (reason) => ({
  decision: 'block',
  reason,
  hookSpecificOutput: { hookEventName: 'UserPromptSubmit', suppressOriginalPrompt: true },
});

// Una nota que VS Code suma al comienzo del mensaje: <ide_algo>…</ide_algo>, con los espacios en blanco de antes.
// Cierra con la primera etiqueta igual a la que abrió; sin atributos. Lo que no tenga esa forma no es una nota y
// corta la búsqueda.
const NOTA_DE_VSCODE = /\s*<(ide_[^\s<>/]*)>[\s\S]*?<\/\1>/y;
const CIERRE_DE_NOTA = /<\/ide_[^\s<>/]*>/;

// El mensaje es /take-folder: sin las notas de VS Code del comienzo y sin los espacios en blanco de los bordes,
// empieza con /take-folder o /complementairy:take-folder y después no viene nada o viene un espacio en blanco. Si se quitó alguna nota y después
// queda el cierre de otra, no lo es: una nota pudo traer su propio cierre, y ese /take-folder sería de su texto.
function esTomarCarpeta(prompt) {
  const texto = String(prompt ?? '');
  let desde = 0;
  for (;;) {
    NOTA_DE_VSCODE.lastIndex = desde;
    if (!NOTA_DE_VSCODE.test(texto)) break;
    desde = NOTA_DE_VSCODE.lastIndex;
  }
  const resto = texto.slice(desde).trim();
  return /^\/(complementairy:)?take-folder(\s|$)/.test(resto) && !(desde > 0 && CIERRE_DE_NOTA.test(resto));
}

// La ventana: el número de proceso de Claude Code que corre esta sesión.
function ventana() {
  const fijada = process.env.SINGLE_SESSION_PID;
  if (fijada !== undefined && fijada !== '') {
    const pid = Number(fijada);
    if (!Number.isInteger(pid) || pid <= 0) throw new Error(`SINGLE_SESSION_PID no es un número de proceso: ${fijada}`);
    return pid;
  }
  // Sube por los antepasados hasta el primero que sea Claude Code (Linux, /proc).
  let pid = process.ppid;
  for (let vueltas = 0; pid > 1 && vueltas < 64; vueltas++) {
    if (readFileSync(`/proc/${pid}/comm`, 'utf8').trim() === 'claude' || esClaudeDeNpm(pid)) return pid;
    const stat = readFileSync(`/proc/${pid}/stat`, 'utf8');
    // El nombre va entre paréntesis y puede traer espacios: los campos siguen después del último «)».
    const campos = stat.slice(stat.lastIndexOf(')') + 2).split(' ');
    pid = Number(campos[1]);
  }
  throw new Error('No se encontró el proceso de Claude Code entre los antepasados');
}

// Claude Code instalado con npm: node corre …/@anthropic-ai/claude-code/cli.js, o el enlace «claude» que lleva a él.
const CLI_DE_NPM = /[\\/]@anthropic-ai[\\/]claude-code[\\/]cli\.js$/;
function esClaudeDeNpm(pid) {
  const argumentos = readFileSync(`/proc/${pid}/cmdline`, 'utf8').split('\0').slice(1);
  return argumentos.some((argumento) => {
    if (CLI_DE_NPM.test(argumento)) return true;
    if (basename(argumento) !== 'claude') return false;
    try {
      return CLI_DE_NPM.test(realpathSync(argumento));
    } catch {
      return false;
    }
  });
}

function vive(pid) {
  try {
    process.kill(pid, 0);
    return true;
  } catch (e) {
    return e.code === 'EPERM';
  }
}

// Una fecha real, en el formato en que el freno anota la hora (el de toISOString: 2026-12-14T10:42:00.000Z).
// Un número, otro formato o una fecha que no existe (el 30 de febrero) no lo son.
function esHora(desde) {
  if (typeof desde !== 'string') return false;
  const fecha = new Date(desde);
  return !Number.isNaN(fecha.getTime()) && fecha.toISOString() === desde;
}

const esRegistro = (r) =>
  r !== null &&
  typeof r === 'object' &&
  !Array.isArray(r) &&
  Number.isInteger(r.pid) &&
  r.pid > 0 &&
  typeof r.session_id === 'string' &&
  esHora(r.since);

// El registro, o null si no hay. Un registro roto (no se puede leer como registro) y una carpeta en su lugar
// cuentan como si no hubiera: `start` y `prompt` lo escriben de nuevo, y `end` no lo toca.
function leerRegistro(ruta) {
  let texto;
  try {
    texto = readFileSync(ruta, 'utf8');
  } catch (e) {
    if (e.code === 'ENOENT' || e.code === 'EISDIR') return null;
    throw e;
  }
  let r;
  try {
    r = JSON.parse(texto);
  } catch {
    return null;
  }
  return esRegistro(r) ? r : null;
}

// Escribe el registro, solo si el candado sigue siendo de este control (`sigueMio`). Devuelve si lo escribió.
function escribirRegistro(ruta, { pid, sessionId, desde }, sigueMio) {
  // Nunca anota un registro que el freno mismo leería como roto.
  if (typeof sessionId !== 'string') throw new Error('El evento no trae session_id');
  mkdirSync(join(ruta, '..'), { recursive: true });
  const temporal = `${ruta}.${process.pid}.tmp`;
  writeFileSync(temporal, JSON.stringify({ pid, session_id: sessionId, since: desde ?? new Date().toISOString() }));
  const enSuLugar = lstatSync(ruta, { throwIfNoEntry: false });
  // Lo último antes de escribir: entre comprobarlo y escribir pasa lo menos posible.
  if (!sigueMio()) {
    rmSync(temporal, { force: true });
    return false;
  }
  // Si en lugar del registro hay una carpeta, la borra con lo que tenga adentro.
  if (enSuLugar?.isDirectory()) rmSync(ruta, { recursive: true, force: true });
  renameSync(temporal, ruta);
  return true;
}

// La hora de la computadora, HH:MM.
function hora(desde) {
  const d = new Date(desde);
  const dos = (n) => String(n).padStart(2, '0');
  return `${dos(d.getHours())}:${dos(d.getMinutes())}`;
}

// El candado: se toma creándolo solo si no existe, con una ficha adentro que dice de qué control es. Si ya existe,
// espera y lo intenta de nuevo, hasta tomarlo o hasta que venza; uno vencido lo quita y lo toma. Con `esperaMaxMs`,
// pasado ese rato sin tomarlo se da por vencido y sale con un error. Cualquier error sale de aquí y el freno deja pasar.
//
// Si este control se detuvo (la computadora se durmió, por ejemplo) y mientras tanto el candado venció, puede ser ya de
// otro. Por eso `hacer` recibe `sigueMio`, para preguntarlo justo antes de escribir o borrar el registro, y devuelve
// false si lo perdió: entonces toma el candado otra vez y `hacer` decide de nuevo. Y solo suelta el candado si es suyo.
function conCandado(candado, hacer, esperaMaxMs = Infinity) {
  mkdirSync(dirname(candado), { recursive: true });
  const ficha = `${process.pid} ${randomUUID()}`;
  const sigueMio = () => tieneFicha(candado, ficha);
  const hasta = Date.now() + esperaMaxMs;
  for (;;) {
    tomarCandado(candado, ficha, hasta);
    try {
      if (hacer(sigueMio) !== false) return;
    } finally {
      if (sigueMio()) rmSync(candado, { force: true });
    }
  }
}

function tomarCandado(candado, ficha, hasta) {
  const sonda = `${candado}.${process.pid}.hora`;
  try {
    for (;;) {
      if (crearCandado(candado, ficha)) return;
      // Otro control lo apartó por error y lo devolvió a su lugar (quitarVencido): sigue siendo de este.
      if (tieneFicha(candado, ficha)) return;
      const visto = lstatSync(candado, { throwIfNoEntry: false });
      if (visto && vencido(visto, sonda)) quitarVencido(candado, sonda);
      else if (Date.now() >= hasta) throw new Error('El candado siguió tomado: no se tocó el registro');
      else dormir(REINTENTO_MS);
    }
  } finally {
    rmSync(sonda, { force: true });
  }
}

// Crea el candado solo si no existe. Devuelve si lo creó.
function crearCandado(candado, ficha) {
  let archivo;
  try {
    archivo = openSync(candado, 'wx');
  } catch (e) {
    if (e.code === 'EEXIST') return false;
    throw e;
  }
  try {
    writeFileSync(archivo, ficha);
  } catch (e) {
    rmSync(candado, { force: true });
    throw e;
  } finally {
    closeSync(archivo);
  }
  return true;
}

function tieneFicha(candado, ficha) {
  if (!lstatSync(candado, { throwIfNoEntry: false })?.isFile()) return false;
  try {
    return readFileSync(candado, 'utf8') === ficha;
  } catch (e) {
    if (e.code === 'ENOENT') return false;
    throw e;
  }
}

// Su edad se cuenta por la hora del archivo (la del enlace mismo, si es un enlace: nunca toca nada de afuera), contra
// la hora que recibe ahora un archivo escrito al lado (`sonda`), no contra el reloj de este proceso: en una carpeta
// montada desde otra máquina pueden ir separados. Una hora de más de VENCE_MS en el futuro tampoco es de un control vivo.
function vencido(stat, sonda) {
  writeFileSync(sonda, '.');
  return Math.abs(lstatSync(sonda).mtimeMs - stat.mtimeMs) > VENCE_MS;
}

// Lo aparta con otro nombre antes de borrarlo. Si lo apartado ya no está vencido, otro control lo cambió por uno
// nuevo entre medio: lo devuelve a su lugar, salvo que ya haya otro.
function quitarVencido(candado, sonda) {
  const apartado = `${candado}.${process.pid}.vencido`;
  try {
    renameSync(candado, apartado);
  } catch (e) {
    if (e.code === 'ENOENT') return;
    throw e;
  }
  if (!vencido(lstatSync(apartado), sonda)) {
    try {
      linkSync(apartado, candado);
    } catch {
      // Ya hay otro candado: queda ese.
    }
  }
  rmSync(apartado, { force: true });
}

const dormir = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);

// Cada modo decide, con el registro que leyó (o null), qué hace: si escribe el registro con esta ventana
// (`escribir`, y `desde` si no es la hora de ahora), si lo borra (`borrar`) y qué imprime (`salida`).

function inicio(entrada, r, pid) {
  if (r && r.pid !== pid && vive(r.pid)) {
    return {
      salida: {
        hookSpecificOutput: {
          hookEventName: 'SessionStart',
          additionalContext:
            `Hay otra sesión de Claude Code abierta en esta carpeta desde las ${hora(r.since)}. ` +
            'Esta sesión queda frenada: los mensajes de la persona no pasan hasta que cierre la otra sesión ' +
            `o escriba ${TOMAR}.`,
        },
      },
    };
  }
  // Compactarse no es abrir: la sesión sigue abierta desde la hora que ya tenía.
  const sigueAbierta = r && r.pid === pid && entrada.source === 'compact';
  return { escribir: true, desde: sigueAbierta ? r.since : undefined };
}

function mensaje(entrada, r, pid) {
  const otraViva = r && r.pid !== pid && vive(r.pid);
  const tomar = esTomarCarpeta(entrada.prompt);
  if (!otraViva) {
    // Sin registro, o con el de un proceso que ya no existe: esta ventana pasa a ser la sesión de la carpeta.
    return {
      escribir: !r || r.pid !== pid,
      salida: tomar ? aviso('No hay otra sesión abierta en esta carpeta: no hace falta tomarla.') : null,
    };
  }
  if (tomar) {
    return {
      escribir: true,
      salida: aviso('Listo: ahora la sesión de esta carpeta es esta. Escribe tu mensaje de nuevo.'),
    };
  }
  return {
    salida: aviso(
      `Hay otra sesión abierta en esta carpeta desde las ${hora(r.since)}. Ciérrala para seguir aquí. ` +
        `Si ya no está, escribe ${TOMAR}.`,
    ),
  };
}

function fin(entrada, r, pid) {
  return { borrar: Boolean(r && r.pid === pid && entrada.reason !== 'clear') };
}

try {
  const modo = process.argv[2];
  const accion = { start: inicio, prompt: mensaje, end: fin }[modo];
  if (!accion) throw new Error(`Modo desconocido: ${modo}`);
  const entrada = JSON.parse(readFileSync(0, 'utf8'));
  const raiz = process.env.CLAUDE_PROJECT_DIR || entrada.cwd;
  if (!raiz) throw new Error('No se sabe la carpeta del proyecto');
  const ruta = join(raiz, '.claude', 'active-session.json');
  const pid = ventana();
  // Lo que solo lee no espera el candado (para frenar alcanza con leer). Lo que escribe o borra el registro toma el
  // candado, lo lee de nuevo y decide otra vez, para que otro control no lo cambie entre que lo lee y lo escribe.
  let paso = accion(entrada, leerRegistro(ruta), pid);
  if (paso.escribir || paso.borrar) {
    conCandado(
      `${ruta}.lock`,
      (sigueMio) => {
        paso = accion(entrada, leerRegistro(ruta), pid);
        if (paso.escribir) {
          return escribirRegistro(ruta, { pid, sessionId: entrada.session_id, desde: paso.desde }, sigueMio);
        }
        if (paso.borrar) {
          if (!sigueMio()) return false;
          rmSync(ruta, { force: true });
        }
        return true;
      },
      modo === 'end' ? FIN_ESPERA_MS : Infinity,
    );
  }
  // Imprime solo después de escribir: nunca un «Listo» que no se cumplió.
  if (paso.salida) responder(paso.salida);
} catch (e) {
  // Falla abierto: deja pasar.
  process.stderr.write(`single-session.mjs: ${e?.message ?? e}\n`);
}
process.exitCode = 0;

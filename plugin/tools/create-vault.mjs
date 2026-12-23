#!/usr/bin/env node
// Crea la bóveda personal de la persona y la del proyecto, la primera vez que se usa complementAIry.
//
//   node create-vault.mjs --at <carpeta> [--project <raíz del proyecto>]
//
// --at es una ruta completa, o empieza con ~/. Sin --project, el proyecto es CLAUDE_PROJECT_DIR o la carpeta actual.
//
// Crea solo lo que falta: lo que ya está no se cambia ni se borra, así que sirve también una bóveda que la persona ya
// tenía. Anota dónde quedó en ~/.complementairy/vault, para que los controles la encuentren en todos los proyectos. Si el
// proyecto usa git, deja fuera los archivos de trabajo de los controles con info/exclude, que es solo de esta
// computadora: .gitignore se comparte con otras personas, y no se toca. Dentro del plugin, muda a la bóveda los sobres
// que ya había en el proyecto. Se puede correr de nuevo: si algo se cortó, termina lo que faltó.

import { spawnSync } from 'node:child_process';
import {
  constants,
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { dentroDelPlugin, esCarpeta, nombreDelProyecto, rutaAnotada, rutaCompleta, sobresEnBoveda } from '../hooks/vault.mjs';

const USO = `Uso: node "${fileURLToPath(import.meta.url)}" --at <carpeta> [--project <raíz del proyecto>]`;
const FUERA_DE_GIT = ['.state/', '.envelopes/', '.claude/active-session.json'];

const README = `# Tu ComplementarIA

Es tu bóveda personal: una sola para todos tus proyectos. Aquí guarda complementAIry lo que es tuyo y no de un proyecto. Son archivos de texto: se leen con cualquier programa, y con [Obsidian](https://obsidian.md) se abre la carpeta entera como una bóveda.

- \`profile.md\`: cómo quieres que la IA trabaje contigo. Lo escribes tú.
- \`projects/\`: una carpeta por proyecto. Adentro, \`sessions/\` guarda en qué quedó cada sesión, y \`.envelopes/\`, los sobres: lo que la IA anota que elegiría, cerrado hasta que tú decides.

Las decisiones de cada proyecto no van aquí: quedan en su ComplementAIry Vault, dentro del proyecto, en \`complementairy/decisions/\`.

Es personal: si la guardas en internet, que sea en un lugar privado.
`;

const PERFIL = `# Tu perfil

La IA lee esto para saber cómo trabajar contigo, en todos tus proyectos. Escribe lo que quieras, o déjalo así.

## Cómo te llamo

## En qué idioma te hablo

## Cómo prefieres que te explique las cosas

## Si programas

## Si ya conoces complementAIry, y qué te explicaron ya
`;

class Aviso extends Error {}
const negar = (mensaje) => {
  throw new Aviso(mensaje);
};

const misma = (a, b) => a === b || (existsSync(a) && existsSync(b) && realpathSync(a) === realpathSync(b));
const lineas = (ruta) => (existsSync(ruta) ? readFileSync(ruta, 'utf8').split('\n').map((l) => l.trim()).filter(Boolean) : []);

// ---------- Crear lo que falta ----------

const creado = [];
function crearCarpeta(ruta) {
  if (esCarpeta(ruta)) return;
  mkdirSync(ruta, { recursive: true });
  creado.push(`${ruta}/`);
}
function crearArchivo(ruta, texto) {
  if (existsSync(ruta)) return;
  writeFileSync(ruta, texto, { flag: 'wx' });
  creado.push(ruta);
}

// ---------- git ----------

// Agrega lo que falte al info/exclude del repositorio. Se lo pregunta a git, porque en un worktree o en una subcarpeta
// no está en <raíz>/.git/. Devuelve un aviso si el proyecto usa git y no se pudo.
function dejarFueraDeGit(raiz) {
  const git = (...args) => spawnSync('git', ['-C', raiz, 'rev-parse', ...args], { encoding: 'utf8', timeout: 10000 });
  const r = git('--git-path', 'info/exclude');
  if (r.status !== 0) {
    if (!existsSync(join(raiz, '.git'))) return null;
    return `git no respondió, así que no quedaron fuera de git ${FUERA_DE_GIT.join(', ')}: ${(r.stderr || r.error?.message || '').trim()}`;
  }
  const exclude = resolve(raiz, r.stdout.replace(/\r?\n$/, ''));
  // Una ruta con una barra en medio vale solo desde la raíz del repositorio: si el proyecto es una subcarpeta, hace
  // falta también la que vale en cualquier carpeta.
  const enSubcarpeta = git('--show-prefix').stdout?.trim() ? ['**/.claude/active-session.json'] : [];
  const antes = existsSync(exclude) ? readFileSync(exclude, 'utf8') : '';
  const ya = antes.split(/\r?\n/);
  const faltan = [...FUERA_DE_GIT, ...enSubcarpeta].filter((l) => !ya.includes(l));
  if (!faltan.length) return null;
  mkdirSync(dirname(exclude), { recursive: true });
  const salto = antes && !antes.endsWith('\n') ? '\n' : '';
  writeFileSync(exclude, `${antes}${salto}${faltan.join('\n')}\n`);
  return null;
}

// ---------- Mudar los sobres ----------

// Las listas de sobres (cerrados, los de la última pregunta y los sin responder) guardan rutas completas: al mudarlas,
// cada una pasa a la ruta nueva, así un sobre cerrado sigue cerrado.
const LISTAS = ['pending', 'unanswered', 'last'].map((n) => join('sealed', n));

const archivosDe = (carpeta, prefijo = '') =>
  readdirSync(join(carpeta, prefijo), { withFileTypes: true }).flatMap((e) => {
    const relativa = join(prefijo, e.name);
    if (e.isDirectory()) return archivosDe(carpeta, relativa);
    return e.isFile() ? [relativa] : []; // un enlace se queda donde está
  });

const iguales = (a, b) => readFileSync(a).equals(readFileSync(b));

// El mismo nombre con un número. En un sobre sellado, la huella sigue al final: de ahí la lee el control.
const otroNombre = (relativa, n) =>
  /-[0-9a-f]{12}\.md$/.test(relativa)
    ? relativa.replace(/-([0-9a-f]{12}\.md)$/, `-moved${n}-$1`)
    : relativa.replace(/(\.[^./]*)?$/, `-${n}$1`);

const leerJson = (ruta) => {
  try {
    return JSON.parse(readFileSync(ruta, 'utf8'));
  } catch {
    return null;
  }
};

// Dos registros que tienen el mismo nombre en los dos lados y se pueden juntar sin perder nada: las huellas de los
// apartados y las preguntas vistas sin responder. null si no se puede: entonces se muda con otro nombre.
function juntar(relativa, deAqui, deAlla) {
  const [a, b] = [leerJson(deAqui), leerJson(deAlla)];
  if (!a || !b) return null;
  if (relativa === join('sealed', 'set-aside.json')) {
    return Object.keys(a).some((k) => k in b && a[k] !== b[k]) ? null : { ...b, ...a };
  }
  if (relativa === 'viewed.json' && Array.isArray(a) && Array.isArray(b)) {
    const ya = new Set(b.map((p) => p.header));
    return [...b, ...a.filter((p) => !ya.has(p.header))];
  }
  return null;
}

// Copia todo, pone al día las listas y recién entonces borra lo del proyecto: si se corta, no se pierde nada.
function mudarSobres(origen, destino) {
  if (!esCarpeta(origen) || misma(origen, destino)) return null;
  const todos = archivosDe(origen);
  const aqui = (r) => join(origen, r);
  const alla = (r) => join(destino, r);
  const libre = (desde, r) => !existsSync(alla(r)) || iguales(aqui(desde), alla(r));
  const mudados = new Map();
  const renombrados = [];

  for (const r of todos) {
    if (LISTAS.includes(r)) continue;
    // Las preguntas de un sobre (<sobre>.md.json) van con él, con el mismo nombre.
    if (r.endsWith('.md.json') && todos.includes(r.slice(0, -'.json'.length))) continue;
    const juntos = existsSync(alla(r)) && !iguales(aqui(r), alla(r)) ? juntar(r, aqui(r), alla(r)) : null;
    if (juntos) {
      writeFileSync(alla(r), JSON.stringify(juntos));
      continue;
    }
    const partes = ['', ...(todos.includes(`${r}.json`) ? ['.json'] : [])];
    let nombre = r;
    for (let n = 2; !partes.every((p) => libre(`${r}${p}`, `${nombre}${p}`)); n++) nombre = otroNombre(r, n);
    if (nombre !== r) renombrados.push(nombre);
    mudados.set(basename(r), alla(nombre));
    mkdirSync(dirname(alla(nombre)), { recursive: true });
    for (const p of partes) {
      if (!existsSync(alla(`${nombre}${p}`))) copyFileSync(aqui(`${r}${p}`), alla(`${nombre}${p}`), constants.COPYFILE_EXCL);
    }
  }

  for (const r of LISTAS.filter((l) => todos.includes(l))) {
    const suyas = lineas(aqui(r)).map((ruta) => mudados.get(basename(ruta)) ?? ruta);
    const deAlla = lineas(alla(r));
    // La de la última pregunta es de una sola: si en la bóveda ya hay una, queda esa.
    const quedan = r === join('sealed', 'last') && deAlla.length ? deAlla : [...new Set([...deAlla, ...suyas])];
    mkdirSync(dirname(alla(r)), { recursive: true });
    writeFileSync(alla(r), quedan.join('\n'));
  }

  for (const r of todos) rmSync(aqui(r));
  borrarVacias(origen);
  return { cuantos: todos.length, renombrados };
}

function borrarVacias(carpeta) {
  for (const e of readdirSync(carpeta, { withFileTypes: true })) if (e.isDirectory()) borrarVacias(join(carpeta, e.name));
  try {
    rmdirSync(carpeta);
  } catch {
    // Quedó algo que no se mudó (un enlace): la carpeta se queda.
  }
}

// ---------- Todo junto ----------

function crear() {
  let opciones;
  try {
    opciones = parseArgs({ options: { at: { type: 'string' }, project: { type: 'string' } } }).values;
  } catch (e) {
    negar(`${e.message}\n${USO}`);
  }
  // Primero se comprueba todo: si algo no sirve, no se crea nada.
  if (!opciones.at?.trim()) negar(`Falta --at: la carpeta de la bóveda.\n${USO}`);
  const boveda = rutaCompleta(opciones.at);
  if (!boveda) negar(`«${opciones.at}» no es una ruta completa: tiene que empezar con / o con ~/. No se creó nada.`);
  if (existsSync(boveda) && !esCarpeta(boveda)) negar(`${boveda} es un archivo, no una carpeta. No se creó nada.`);
  const deLaVariable = rutaCompleta(process.env.COMPLEMENTAIRY_VAULT);
  if (deLaVariable && !misma(deLaVariable, boveda)) {
    negar(
      `La variable COMPLEMENTAIRY_VAULT dice que la bóveda es ${deLaVariable}, no ${boveda}, y es la que vale. ` +
        'Usa esa carpeta, o cambia la variable en los ajustes de Claude Code. No se creó nada.',
    );
  }
  const raiz = rutaCompleta(opciones.project) ?? resolve(opciones.project || process.env.CLAUDE_PROJECT_DIR || '.');
  if (!esCarpeta(raiz)) negar(`No existe la carpeta del proyecto: ${raiz}. No se creó nada.`);
  if (!nombreDelProyecto(raiz)) negar(`${raiz} no sirve como carpeta de un proyecto: no tiene nombre. No se creó nada.`);

  crearCarpeta(boveda);
  crearCarpeta(join(boveda, '.obsidian'));
  crearArchivo(join(boveda, 'README.md'), README);
  crearArchivo(join(boveda, 'profile.md'), PERFIL);
  crearCarpeta(join(boveda, 'projects', nombreDelProyecto(raiz), 'sessions'));
  crearCarpeta(join(raiz, 'complementairy', '.obsidian'));
  crearCarpeta(join(raiz, 'complementairy', 'decisions', 'notes'));

  mkdirSync(dirname(rutaAnotada()), { recursive: true });
  writeFileSync(rutaAnotada(), `${boveda}\n`);

  const avisoDeGit = dejarFueraDeGit(raiz);
  const sobres = sobresEnBoveda(boveda, raiz);
  const mudanza = dentroDelPlugin() ? mudarSobres(join(raiz, '.envelopes'), sobres) : null;

  console.log(`Tu ComplementarIA está en ${boveda}`);
  console.log(creado.length ? `Se creó:\n${creado.map((r) => `  ${r}`).join('\n')}` : 'No faltaba nada: no se creó nada nuevo.');
  if (mudanza?.cuantos) console.log(`Los sobres del proyecto pasaron a ${sobres}/`);
  if (mudanza?.renombrados.length) {
    console.log(`Con otro nombre, porque ya había uno llamado igual:\n${mudanza.renombrados.map((r) => `  ${r}`).join('\n')}`);
  }
  if (dentroDelPlugin()) console.log(`Desde ahora, el borrador de cada sobre va en ${join(sobres, 'new.md')}`);
  if (avisoDeGit) console.error(avisoDeGit);
}

try {
  crear();
} catch (e) {
  console.error(e instanceof Aviso ? e.message : `No se pudo terminar de crear la bóveda: ${e.message}`);
  process.exitCode = 1;
}

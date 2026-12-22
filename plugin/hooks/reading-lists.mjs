#!/usr/bin/env node
// Lo que ve cada subagente: lo que no puede leer lo frena un control, no solo su texto.
//
//   leer   Antes de cada Read, Grep o Glob:
//          - nadie lee los sobres sellados (.envelopes/sealed), estén en la carpeta que estén;
//          - una subagente con lista (`reads:` en .claude/agents/<nombre>.md; la de una del plugin,
//            complementairy:<nombre>, en $CLAUDE_PLUGIN_ROOT/agents/<nombre>.md) solo lee lo que está en ella.
//            Un Grep o un Glob sin `path` busca en todo el proyecto, así que se frena.
//
// Formato de la lista, en el frontmatter de cada subagente:
//
//   reads:
//     - complementairy/          una carpeta (termina en /): todo lo de adentro
//     - docs/revision-*.md       con * : cualquier texto sin /
//     - CLAUDE.md                un archivo
//     - /datos/notas.md          una ruta absoluta: fuera del proyecto
//     - <vault>/profile.md       <vault> es la bóveda de la persona, esté donde esté
//     - <vault>/projects/<project>/   <project> es el nombre de la carpeta del proyecto, en minúsculas
//     - <tests>                  las pruebas del proyecto que no son de ataque
//     - <attack-tests>           las pruebas de ataque (con .attack. en el nombre)
//     - <code>                   el código: lo que no es prueba, ni .md, ni de las carpetas de FUERA_DEL_CODIGO
//
// Con los tres últimos la misma lista sirve en cualquier proyecto, tenga las carpetas que tenga.

import { existsSync, readFileSync, statSync } from 'node:fs';
import { basename, isAbsolute, join, relative, resolve } from 'node:path';
import { boveda as bovedaDelPlugin, dentroDelPlugin, rutaCompleta } from './vault.mjs';

const entrada = JSON.parse(readFileSync(0, 'utf8'));
const raiz = process.env.CLAUDE_PROJECT_DIR || entrada.cwd;
const herramienta = entrada.tool_name;
const datos = entrada.tool_input || {};
const papel = entrada.agent_type;

function negar(razon) {
  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: 'PreToolUse',
        permissionDecision: 'deny',
        permissionDecisionReason: razon,
      },
    }),
  );
  process.exit(0);
}

// La ruta que toca la herramienta: absoluta, y relativa a la raíz del proyecto ('' es la raíz). Los tramos «.» y «..»
// se resuelven antes de comparar nada: si no, <vault>/projects/../profile.md pasaría por estar en <vault>/projects/.
// Una subagente que trabaja en su propia copia (`isolation: worktree`, en .claude/worktrees/<nombre>/) ve su copia
// como el proyecto: la lista vale dentro de ella. `conCopias` dice si la ruta es la carpeta de todas las copias, o la
// que la contiene.
function rutasDe() {
  const cruda = herramienta === 'Read' ? datos.file_path : datos.path;
  if (!cruda) return { ruta: '', absoluta: '', conCopias: true };
  const absoluta = resolve(entrada.cwd || raiz, cruda.split('\\').join('/')).split('\\').join('/');
  const ruta = relative(raiz, absoluta).split('\\').join('/');
  return {
    ruta: ruta.replace(/^\.claude\/worktrees\/[^/]+(\/|$)/, ''),
    absoluta,
    conCopias: ['', '.claude', '.claude/worktrees'].includes(ruta),
  };
}

const { ruta, absoluta, conCopias } = rutasDe();
const fuera = ruta.startsWith('..');
const patron = `${datos.pattern || ''} ${datos.glob || ''}`;

// 1. Los sobres sellados no los lee nadie: los de este proyecto, los de otra carpeta y los de la bóveda.
const SELLADOS = /(^|\/)\.envelopes\/sealed(\/|$)/;
if (SELLADOS.test(ruta) || SELLADOS.test(absoluta) || /\.envelopes/.test(patron)) {
  negar('Los sobres sellados no se leen: ni la IA que conversa ni las subagentes.');
}

// 2. Una subagente con lista lee solo lo que está en ella.
// La de una subagente del plugin (complementairy:<nombre>) está en la carpeta del plugin, y vale solo esa, aunque el
// proyecto tenga una con el mismo nombre. Devuelve la ruta para abrirla y la que se muestra al frenar.
const PREFIJO = 'complementairy:';
function declaracion() {
  if (!papel) return null;
  if (papel.startsWith(PREFIJO)) {
    const plugin = process.env.CLAUDE_PLUGIN_ROOT;
    if (!plugin) return null;
    const archivo = join(plugin, 'agents', `${papel.slice(PREFIJO.length)}.md`);
    return { archivo, visible: archivo };
  }
  return { archivo: join(raiz, '.claude', 'agents', `${papel}.md`), visible: `.claude/agents/${papel}.md` };
}

const definicion = declaracion();
if (!definicion || !existsSync(definicion.archivo)) process.exit(0);

const texto = readFileSync(definicion.archivo, 'utf8');
const frontmatter = texto.startsWith('---\n') ? texto.slice(4, texto.indexOf('\n---', 4)) : '';
const lista = [];
let enLista = false;
for (const linea of frontmatter.split('\n')) {
  if (/^reads:\s*$/.test(linea)) enLista = true;
  else if (enLista && /^\s+-\s+/.test(linea)) lista.push(linea.replace(/^\s+-\s+/, '').trim());
  else if (enLista && /^\S/.test(linea)) enLista = false;
}
if (lista.length === 0) process.exit(0);

// La bóveda de la persona: COMPLEMENTAIRY_VAULT; si falta, está vacía o no es una ruta completa, /vault. Solo se
// comparan rutas: no se mira si existe.
// Dentro del plugin, la misma que encuentran los demás controles; si no hay ninguna, la entrada no deja pasar nada.
function boveda() {
  if (dentroDelPlugin()) return rutaCompleta(process.env.COMPLEMENTAIRY_VAULT) ?? bovedaDelPlugin() ?? '<vault>';
  const valor = process.env.COMPLEMENTAIRY_VAULT || '';
  return isAbsolute(valor) ? resolve(valor) : '/vault';
}

// Una entrada con <vault> (al comienzo) y <project> ya reemplazados. `ajustar` se aplica a cada valor puesto.
const reemplazar = (e, ajustar = (valor) => valor) =>
  e
    .replace(/<project>/g, () => ajustar(basename(raiz).toLowerCase()))
    .replace(/^<vault>(?=\/|$)/, () => ajustar(boveda().replace(/\/$/, '')));

// Qué es una ruta del proyecto, para <tests>, <attack-tests> y <code>.
const CARPETAS_DE_PRUEBAS = ['test', 'tests', '__tests__', 'spec', 'specs', 'e2e'];
const NOMBRE_DE_PRUEBA = /\.(test|spec)\.|_test\.|^test_/;
const NUNCA = ['node_modules', '.git']; // a cualquier profundidad, tampoco como pruebas
const FUERA_DEL_CODIGO = ['complementairy', 'docs', '.envelopes', '.state']; // solo en la raíz del proyecto

function esArchivo() {
  if (herramienta === 'Read') return true;
  // Grep y Glob: lo que no existe cuenta como carpeta.
  return statSync(absoluta, { throwIfNoEntry: false })?.isFile() ?? false;
}

function pasaMarcador(marcador) {
  const tramos = ruta.split('/');
  if (fuera || tramos.some((t) => NUNCA.includes(t))) return false;
  const archivo = esArchivo();
  const nombre = archivo ? tramos.at(-1) : '';
  const carpetas = archivo ? tramos.slice(0, -1) : tramos;
  const prueba =
    tramos[0] !== 'complementairy' && (carpetas.some((c) => CARPETAS_DE_PRUEBAS.includes(c)) || NOMBRE_DE_PRUEBA.test(nombre));
  const ataque = nombre.includes('.attack.');
  if (marcador === '<tests>') return prueba && !ataque;
  if (marcador === '<attack-tests>') return prueba && ataque;
  // Buscar en la carpeta de las copias mostraría las specs y las pruebas de cada una.
  if (!archivo && conCopias) return false;
  return !prueba && !nombre.endsWith('.md') && !FUERA_DEL_CODIGO.includes(tramos[0]);
}

const escapar = (s) => s.replace(/[.+?^${}()|[\]\\]/g, '\\$&');
// Una entrada absoluta (empieza con / o con <vault>) se compara con la ruta absoluta; las demás, con la del proyecto.
// Solo es comodín el * escrito en la lista: el que venga en la ruta de la bóveda o del proyecto vale como él mismo.
const permitida = () =>
  lista.some((e) => {
    if (['<tests>', '<attack-tests>', '<code>'].includes(e)) return pasaMarcador(e);
    const entera = reemplazar(e);
    const r = /^(\/|<vault>(\/|$))/.test(e) ? absoluta : fuera ? null : ruta;
    if (r === null) return false;
    if (e.endsWith('/')) return r === entera.slice(0, -1) || r.startsWith(entera);
    if (e.includes('*')) {
      const literal = (s) => escapar(s).replace(/\*/g, '\\*');
      const comodines = escapar(e).replace(/\*/g, '[^/]*');
      return new RegExp(`^${reemplazar(comodines, literal)}$`).test(r);
    }
    return r === entera;
  });

if (ruta === '' || !permitida()) {
  const donde = ruta === '' ? 'todo el proyecto (sin `path`)' : fuera ? absoluta : ruta;
  negar(
    `«${papel}» no ve ${donde}. Su lista (en ${definicion.visible}): ${lista.map((e) => reemplazar(e)).join(', ')}. ` +
      'Abre o busca solo dentro de ella, y con Grep o Glob, pasa un `path` de la lista. ' +
      'Para saber si un archivo de la lista existe, ábrelo con Read, sin listar su carpeta.',
  );
}

// Dónde está la bóveda personal de la persona, y dónde van los sobres. Lo usan los controles y las herramientas: todos
// tienen que encontrar la misma. No es un control: no se llama sola, y aquí no se escribe nada.
//
// Dentro del plugin (instalado en el proyecto de otra persona), la bóveda es la primera de estas que exista:
//   1. la de COMPLEMENTAIRY_VAULT, si es una ruta completa o empieza con ~/;
//   2. la anotada en ~/.complementairy/vault, una línea que escribe create-vault.mjs;
//   3. /vault (COMPLEMENTAIRY_VAULT_FALLBACK la reemplaza: es solo para las pruebas).
// Si no hay ninguna, no hay bóveda, y el control del inicio hace que se le pregunte a la persona dónde la quiere.
//
// Fuera del plugin (las sesiones donde se construye), la de COMPLEMENTAIRY_VAULT o, si no es una ruta completa, /vault,
// exista o no.

import { existsSync, readFileSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, dirname, isAbsolute, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// La carpeta de arriba de hooks/ y tools/: la del plugin, si está instalado.
const PROPIA = dirname(dirname(fileURLToPath(import.meta.url)));
const INSTALADO = existsSync(join(PROPIA, '.claude-plugin', 'plugin.json'));

// Claude Code pasa CLAUDE_PLUGIN_ROOT a los controles, pero no a lo que la IA corre en la terminal: por eso se mira
// también el archivo.
export const dentroDelPlugin = () => INSTALADO || Boolean(process.env.CLAUDE_PLUGIN_ROOT);
export const carpetaDelPlugin = () => resolve(process.env.CLAUDE_PLUGIN_ROOT || PROPIA);
// Las carpetas donde vive el plugin, para protegerlas. Fuera del plugin, ninguna.
export const carpetasDelPlugin = () =>
  [...new Set([process.env.CLAUDE_PLUGIN_ROOT, INSTALADO && PROPIA].filter(Boolean).map((r) => resolve(r)))];
export const herramienta = (nombre) => join(PROPIA, 'tools', nombre);

export function esCarpeta(ruta) {
  try {
    return statSync(ruta).isDirectory();
  } catch {
    return false;
  }
}

// La ruta completa de un texto, con ~ como la carpeta personal, o null si es relativa o está vacía.
export function rutaCompleta(texto) {
  const valor = (texto || '').trim();
  const ruta = /^~(?=\/|$)/.test(valor) ? join(homedir(), valor.slice(1)) : valor;
  return isAbsolute(ruta) ? resolve(ruta) : null;
}

export const rutaAnotada = () => join(homedir(), '.complementairy', 'vault');

function anotada() {
  try {
    return rutaCompleta(readFileSync(rutaAnotada(), 'utf8').split('\n')[0]);
  } catch {
    return null; // sin anotar todavía
  }
}

// La bóveda, o null si no hay (solo dentro del plugin).
export function boveda() {
  const deLaVariable = rutaCompleta(process.env.COMPLEMENTAIRY_VAULT);
  if (!dentroDelPlugin()) return deLaVariable ?? '/vault';
  const respaldo = process.env.COMPLEMENTAIRY_VAULT_FALLBACK || '/vault';
  return [deLaVariable, anotada(), respaldo].find((ruta) => ruta && esCarpeta(ruta)) ?? null;
}

export const faltaLaBoveda = () => dentroDelPlugin() && !boveda();

// La carpeta de un proyecto dentro de una bóveda: su nombre, en minúsculas.
export const nombreDelProyecto = (raiz) => basename(raiz).toLowerCase();
export const sobresEnBoveda = (unaBoveda, raiz) => join(unaBoveda, 'projects', nombreDelProyecto(raiz), '.envelopes');

// Los sobres van en la bóveda, fuera del proyecto, para que no se compartan con él. Sin bóveda, o fuera del plugin, en
// el proyecto.
export function carpetaDeSobres(raiz) {
  const suya = dentroDelPlugin() && nombreDelProyecto(raiz) ? boveda() : null;
  return suya ? sobresEnBoveda(suya, raiz) : join(raiz, '.envelopes');
}

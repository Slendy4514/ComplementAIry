// La pregunta de temas armada: dónde está y cómo se reconoce.
// La usan el control del inicio (plan.mjs) y el del sobre (envelope.mjs). No es un control: no se llama sola.
//
// Dónde: <bóveda>/projects/<proyecto>/topics-question.json. Dónde está la bóveda lo dice vault.mjs; sin bóveda, no hay
// pregunta armada. <proyecto> es el último tramo de la carpeta del proyecto, en minúsculas. Solo se lee: aquí nunca se
// escribe en la bóveda.
//
// Hay pregunta armada si el archivo existe y tiene la forma del formato: un objeto
// con `questionnaires`, una lista de 1 o más cuestionarios; cada uno con `questions`, de 1 a 4 preguntas; cada pregunta
// con `question` y `header` (textos no vacíos) y `options`, de 2 a 4, cada una con `label` (texto no vacío). Es lo que
// la herramienta de preguntas acepta: una armada que no se puede mostrar dejaría a la IA frenada todo el chat. Si no
// es JSON o no tiene esa forma, el archivo está roto, y cuenta como que no hay (decisión de la IA, para
// confirmar). Un BOM al comienzo no lo rompe (decisión de la IA, para confirmar).
//
// Igual a la armada: tantas preguntas como las del cuestionario
// armado, en el mismo orden, cada una con el mismo header y tantas opciones, en el mismo orden, cada una con el
// mismo label. Sin contar los espacios en blanco de los bordes; los de adentro cuentan. No se comparan el texto de
// la pregunta, multiSelect ni las description. Si la armada trae más de un cuestionario, cuenta cualquier pregunta
// igual a uno de ellos, cada uno por separado y en cualquier orden (decisión de la IA, para confirmar).

import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { boveda, nombreDelProyecto } from './vault.mjs';

export function rutaArmada(raiz) {
  const proyecto = raiz ? nombreDelProyecto(raiz) : null;
  const suya = proyecto ? boveda() : null;
  return suya ? join(suya, 'projects', proyecto, 'topics-question.json') : null;
}

const esTexto = (v) => typeof v === 'string' && v.trim() !== '';
const esObjeto = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const entre = (lista, min, max) => Array.isArray(lista) && lista.length >= min && lista.length <= max;

function preguntaValida(p) {
  return (
    esObjeto(p) &&
    esTexto(p.question) &&
    esTexto(p.header) &&
    entre(p.options, 2, 4) &&
    p.options.every((o) => esObjeto(o) && esTexto(o.label))
  );
}

const cuestionarioValido = (c) => esObjeto(c) && entre(c.questions, 1, 4) && c.questions.every(preguntaValida);

// Una lista de textos (explanation, topic_status): lo que no es texto no cuenta; si no es una lista, va vacía.
const textos = (v) => (Array.isArray(v) ? v.filter((s) => typeof s === 'string') : []);

// El archivo armado: { ruta, estado } con estado 'falta' (no hay archivo), 'roto' o 'bien'; con 'bien', además la
// armada: { ruta, cuestionarios, explicacion, enQueQuedo, commit }. Nunca falla.
export function leerArchivoArmado(raiz) {
  let ruta = null;
  try {
    ruta = rutaArmada(raiz);
    if (!ruta || !existsSync(ruta)) return { ruta, estado: 'falta' };
    let texto = readFileSync(ruta, 'utf8');
    if (texto.charCodeAt(0) === 0xfeff) texto = texto.slice(1);
    const datos = JSON.parse(texto);
    if (!esObjeto(datos) || !Array.isArray(datos.questionnaires) || !datos.questionnaires.length) return { ruta, estado: 'roto' };
    if (!datos.questionnaires.every(cuestionarioValido)) return { ruta, estado: 'roto' };
    return {
      ruta,
      estado: 'bien',
      armada: {
        ruta,
        cuestionarios: datos.questionnaires,
        explicacion: textos(datos.explanation),
        enQueQuedo: textos(datos.topic_status),
        commit: typeof datos.commit === 'string' ? datos.commit.trim() : null,
      },
    };
  } catch {
    return { ruta, estado: 'roto' };
  }
}

// La armada, o null si no hay: sin archivo, o roto (cuenta como que no hay).
export function leerArmada(raiz) {
  const archivo = leerArchivoArmado(raiz);
  return archivo.estado === 'bien' ? archivo.armada : null;
}

const borde = (texto) => (typeof texto === 'string' ? texto.trim() : null);

export function igualALaArmada(preguntas, cuestionario) {
  const armadas = cuestionario?.questions;
  if (!Array.isArray(preguntas) || !Array.isArray(armadas) || preguntas.length !== armadas.length) return false;
  return armadas.every((a, i) => {
    const p = preguntas[i];
    if (borde(p?.header) === null || borde(p?.header) !== borde(a?.header)) return false;
    const opciones = Array.isArray(p.options) ? p.options : [];
    const armadasOpciones = Array.isArray(a.options) ? a.options : [];
    if (opciones.length !== armadasOpciones.length) return false;
    return armadasOpciones.every((o, j) => borde(opciones[j]?.label) !== null && borde(opciones[j]?.label) === borde(o?.label));
  });
}

// ¿La pregunta que llega es la de temas (igual a alguno de los cuestionarios armados)? Nunca falla: si algo sale
// mal, no lo es.
export function esLaDeTemas(raiz, preguntas) {
  try {
    const armada = leerArmada(raiz);
    return Boolean(armada) && armada.cuestionarios.some((c) => igualALaArmada(preguntas, c));
  } catch {
    return false;
  }
}

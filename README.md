# complementAIry

Un plugin de Claude Code para trabajar con la IA sin dejar de decidir tú: reparte el trabajo entre subagentes, cada una con su papel, y suma controles que corren solos durante la sesión.

**Es una versión 0.1, en prueba.** Puede fallar y va a cambiar. Pruébala primero en un proyecto donde eso no sea un problema.

## Qué trae

Subagentes:

- `complementairy:attacker`
- `complementairy:batch-reviewer`
- `complementairy:coder`
- `complementairy:comprehension-builder`
- `complementairy:housekeeper`
- `complementairy:plan-reviewer`
- `complementairy:proposal-reviewer`
- `complementairy:pseudocode-writer`
- `complementairy:separate-proposer`
- `complementairy:test-writer`
- `complementairy:verifier`
- `complementairy:weak-point-finder`

Comandos:

- `/complementairy:take-folder`

Skills:

- `/complementairy:way-of-working`

Controles, que corren solos:

- `cut`: al cerrar una sesión, comprueba que no queden preguntas abiertas, tareas corriendo ni cambios sin commit.
- `envelope`: antes de una pregunta con opciones, la IA deja anotada en un sobre cerrado la que elegiría; se abre cuando respondes.
- `keep-going`: si la IA termina sin nada en marcha, sin una pregunta para ti y sin el corte, la hace seguir una vez.
- `new-version`: una vez al día mira en GitHub si salió una versión nueva y, si la hay, se lo dice a la IA para que te lo cuente; no instala nada y se puede apagar.
- `plan`: al empezar una sesión, le recuerda a la IA por dónde arrancar.
- `plugin-updated`: si complementAIry cambió de versión, se lo dice a la IA para que te cuente qué cambió y te pregunte antes de adaptar tu proyecto.
- `reading-lists`: una subagente que tiene lista de lectura solo lee lo que está en ella.
- `single-session`: frena un segundo chat abierto en la misma carpeta.
- `way-of-working`: al abrir un chat, le da a la IA la forma de trabajo.

También trae herramientas que usa la IA, en `plugin/tools/`.

## Qué necesita

- Claude Code.
- [Node.js](https://nodejs.org/): los controles son programas de Node, así que `node` tiene que funcionar en tu terminal.

## Cómo se instala

Abre Claude Code en el proyecto donde lo quieres usar y escribe, uno por vez:

```
/plugin marketplace add Slendy4514/ComplementAIry
/plugin install complementairy@complementairy
```

Cuando pregunte el alcance, elige el **local**: así queda activo solo para ti y solo en ese proyecto.

## Cómo se actualiza

En el chat, escribe `/plugin`, ve a la pestaña **Marketplaces**, elige `complementairy` y después **Update marketplace**. Para que lo nuevo se cargue, escribe `/reload-plugins` o abre un chat nuevo.

O en la terminal, desde la carpeta del proyecto:

```
claude plugin marketplace update complementairy
claude plugin update complementairy@complementairy
```

## Licencia

[MIT](LICENSE).

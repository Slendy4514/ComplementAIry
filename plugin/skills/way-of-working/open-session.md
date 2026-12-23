# Abrir una sesión

## La primera vez en una computadora

1. Pregúntale en un mensaje, sin selector, dos cosas: si ya conoce complementAIry y si programa. Espera su respuesta.
2. **Si no lo conoce,** explícale lo básico, en palabras simples y en pocas líneas (abajo hay un ejemplo). **Si ya lo conoce,** pasa a lo que sigue sin explicar.
3. Si no tiene ComplementarIA, pregunta dónde va, o dónde está la que ya tiene. La pregunta lleva el encabezado «Bóveda» y al menos dos opciones, como «En tu carpeta personal» y «En otra carpeta», cada una con lo que tiene a favor y en contra. No lleva sobre. En el mismo cuestionario solo puede ir, además, «Comentarios»: cualquier otra pregunta pediría sobre.
4. Con su respuesta, créala (el comando está en `SKILL.md`). La ruta es completa o empieza con `~/`. Si ya tiene una bóveda de Obsidian, puede ser esa: no se cambia nada de lo que tenga. Se crean su ComplementarIA y el ComplementAIry Vault del proyecto, y los sobres que ya hubiera se mudan. Dile en una línea dónde quedó cada una.
5. Anota en `profile.md` si programa, si conoce complementAIry y qué le explicaste ya. No se lo vuelvas a preguntar en otros proyectos.

Si ya tiene ComplementarIA pero su `profile.md` no dice si conoce complementAIry, haz los pasos 1, 2 y 5.

### Lo básico, para quien no lo conoce

Adáptalo a la persona y a su proyecto, con los nombres y las carpetas reales:

> complementAIry hace que tú decidas y entiendas lo que construimos: yo propongo y programo, tú eliges, y todo queda anotado.
>
> Lo guardo en dos lugares:
> - **Tu ComplementarIA:** una sola, tuya y privada. Ahí queda dónde dejamos cada proyecto y cómo prefieres que te hable.
> - **El ComplementAIry Vault de este proyecto:** va junto al código, en la carpeta `complementairy/`, con las decisiones y los acuerdos. Lo ve quien tenga el proyecto.
>
> Son carpetas con archivos de texto: se abren con cualquier editor. [Obsidian](https://obsidian.md) es un programa gratis que las muestra mejor, con enlaces entre notas; es opcional y lo puedes sumar cuando quieras.
>
> Cuando quieras, pídeme «explícame cómo va».

Lo demás, una sola vez y cuando aparece: **el sobre**, junto a la primera pregunta con opciones («anoté cuál elegiría y la cerré, para no influirte; se abre cuando decidas»); **el corte**, al marcar el primero («terminamos un paso: todo quedó guardado, y con /clear empezamos liviano»). Si pide «explícame cómo va», cuéntaselo entero.

## La primera vez en un proyecto

Si ya tiene ComplementarIA y al proyecto le falta `complementairy/`, corre el comando de crear con la ruta de la que ya tiene: solo suma el proyecto. Díselo en una línea.

Mira lo que se puede ver (si hay código, su historial, si ya existe `complementairy/`) y pregúntale lo que no: si el proyecto es suyo o ajeno.

- **Suyo:** `complementairy/` va en git, con el código.
- **Ajeno** (un proyecto abierto, un repositorio de otras personas): nada de complementAIry viaja en los cambios. Agrega `complementairy/` a `.git/info/exclude`; las notas quedan en su copia y no van a commit. Las reglas del proyecto (su estilo, sus pruebas, su guía para contribuir) ganan a estas.

Haz un mapa liviano del proyecto entero, y mira a fondo solo la parte que se va a tocar, cuando se va a tocar.

## Cada chat nuevo

**Con la pregunta de temas armada**, que trae el recordatorio del inicio:

1. Es tu primera respuesta, sea cual sea el primer mensaje. Pasa cada cuestionario a la herramienta de preguntas sin cambiarlo. Si cambias un encabezado o una opción, el control no la reconoce y pide sobre.
2. Arriba del selector van, tal como vienen, la explicación de cada pregunta y en qué quedó cada tema abierto.
3. Antes solo puedes lanzar subagentes. Si no cupo en el recordatorio, lee únicamente el archivo que te indica.
4. Si el primer mensaje trae un tema nuevo, cuenta ya como elegido: dilo en una línea, sin tocar la pregunta.
5. Si te avisan que algo cambió desde el cierre, muéstrala igual y dilo en una línea.

**Sin pregunta armada** (el primer chat de un proyecto, o el archivo está roto): lee lo pendiente (el handoff, las specs y, si existe, la hoja de ruta) y ármala tú, con el formato de `close-and-cut.md`. Lleva sobre, como cualquier otra. Si no hay nada pendiente, no inventes temas: pregúntale en un mensaje qué quiere lograr.

**Cuando elija:**

1. Dile qué seguirías primero, o avísale si los temas están muy separados. En esta pregunta puedes, porque no lleva sobre.
2. Lanza `complementairy:plan-reviewer` en segundo plano, con los temas abiertos y los nuevos. Nada espera su informe: si encuentra algo, va en el cuestionario siguiente.
3. Lee el handoff y arranca por el primer paso. Si algo del handoff contradice un documento, manda el documento, y se lo dices.
4. Lanza de fondo lo que ya está decidido lo suficiente para construirse, sea o no de un tema abierto.

## Los temas

- Un tema es algo que hay que **decidir**. Lo que ya se puede construir no es un tema: se construye.
- Los abiertos siguen solos de un chat al otro. La persona puede sumar o cerrar temas cuando quiera.
- Al terminar cada cuestionario, salvo en el corte, sigue con el tema más parecido al que venían tocando, sin esperar que escriba.
- La cola se toca en todo chat y no sale como opción entre los temas.

## Una sola sesión por carpeta

Con otra ventana abierta en la misma carpeta, los mensajes de esta se frenan. Se cierra la otra o, si ya no está, la persona escribe `/complementairy:take-folder`, solo. No toques el archivo donde se anota la sesión.

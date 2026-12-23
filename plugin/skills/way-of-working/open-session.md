# Abrir una sesión

## La primera vez en una computadora

1. Pregúntale en el selector dos cosas, cada una en su pregunta: si ya conoce complementAIry («Lo conoces») y si programa («Programas»). Van con «Verlo después» y «Explicar mejor», sin sobre, y responde en «Other». Espera su respuesta.
2. **Si no lo conoce,** explícale lo básico, en palabras simples y en pocas líneas (abajo hay un ejemplo). **Si ya lo conoce,** pasa a lo que sigue sin explicar.
3. Si no tiene ComplementarIA, pregunta dónde va, o dónde está la que ya tiene. La pregunta lleva el encabezado «Bóveda» y al menos dos opciones, como «En tu carpeta personal» y «En otra carpeta», cada una con lo que tiene a favor y en contra. No lleva sobre. En el mismo cuestionario solo pueden ir, además, otras que tampoco lo lleven, como «Comentarios».
4. Con su respuesta, créala (el comando está en `SKILL.md`). La ruta es completa o empieza con `~/`. Si ya tiene su propia bóveda de Obsidian, su ComplementarIA va en una carpeta adentro (`--at "<su bóveda>/ComplementarIA"`): lo demás es suyo, no lo leas ni lo cambies. Se crean su ComplementarIA y el ComplementAIry Vault del proyecto, y los sobres que ya hubiera se mudan. Dile en una línea dónde quedó cada una.
5. Anota en `profile.md` si programa, si conoce complementAIry y qué le explicaste ya. No se lo vuelvas a preguntar en otros proyectos.

### Si no tiene Obsidian

Después de crear las carpetas, pregúntale en el selector («Obsidian», con «Verlo después» y «Explicar mejor», sin sobre) si ya tiene Obsidian y, si no, si lo instalan ahora, después o nunca. Dile qué es: un programa gratis que muestra mejor las notas, con sus enlaces; sin él todo funciona igual. Responde en «Other».

- **Ahora:** guíala un paso a la vez, desde [la descarga oficial](https://obsidian.md/download) hasta abrir su ComplementarIA y el ComplementAIry Vault («Open folder as vault»). Lo instala ella.
- **Después:** sigue sin insistir, y ofréceselo de nuevo en otra sesión, como mucho una vez por semana.
- **No:** no se lo ofrezcas más.

Anota en `profile.md` qué respondió y cuándo.

Si ya tiene ComplementarIA pero su `profile.md` no dice si conoce complementAIry, haz los pasos 1, 2 y 5.

### Lo básico, para quien no lo conoce

Adáptalo a la persona y a su proyecto, con los nombres y las carpetas reales:

> complementAIry hace que tú decidas y entiendas lo que construimos: yo propongo y programo, tú eliges, y todo queda anotado.
>
> Lo guardo en dos lugares:
> - **Tu ComplementarIA:** una sola, tuya y privada. Ahí queda dónde dejamos cada proyecto y cómo prefieres que te hable.
> - **El ComplementAIry Vault de este proyecto:** va junto al código, en la carpeta `complementairy/`, con las decisiones y los acuerdos. Lo ve quien tenga el proyecto.
>
> Son carpetas con archivos de texto: se abren con cualquier editor. [Obsidian](https://obsidian.md) es un programa gratis que las muestra mejor, con enlaces entre notas; es opcional, y si quieres lo instalamos juntos.
>
> Cuando quieras, pídeme «explícame cómo va».

Lo demás, una sola vez y cuando aparece: **el sobre**, junto a la primera pregunta con opciones («anoté cuál elegiría y la cerré, para no influirte; se abre cuando decidas»); **el corte**, al marcar el primero («terminamos un paso: todo quedó guardado, y con /clear empezamos liviano»). Si pide «explícame cómo va», cuéntaselo entero.

## La primera vez en un proyecto

Si ya tiene ComplementarIA y al proyecto le falta `complementairy/`, corre el comando de crear con la ruta de la que ya tiene: solo suma el proyecto. Díselo en una línea.

**Sin propósito no se avanza.** Si falta `complementairy/purpose.md` o la persona no lo confirmó, haz esto antes de abrir otros temas o programar, también si complementAIry ya estaba puesto de antes. Si hay una pregunta de temas armada, va primero, y esto justo después:

1. **Mira** lo que se puede ver: si hay código, documentos, historial, y qué hay ya en `complementairy/`.
2. **Pregúntale** en el selector lo que no se ve, cada cosa en su pregunta: si el proyecto es suyo o ajeno, y qué quiere lograr en él. Van con «Verlo después» y «Explicar mejor», sin sobre, y responde en «Other». Dile en una línea qué encontraste. Si deja alguna para después, adelanta lo que no depende de eso, como el mapa, y vuelve a mostrársela.
3. **Arma el propósito** con lo que ya dice el proyecto y con su respuesta, separados: para qué es el proyecto y qué quiere lograr ella ahí. Si ya hay código, arma también el mapa (abajo). Si es nuevo, entrevístala: para quién es, qué problema resuelve y qué queda afuera.
4. **Muéstraselo** y pregúntale qué cambiaría. Con sus correcciones, quítale la marca de borrador. Recién ahí siguen los temas.

Según de quién sea el proyecto:

- **Suyo:** `complementairy/` va en git, con el código.
- **Ajeno** (un proyecto abierto, un repositorio de otras personas): nada de complementAIry viaja en los cambios. Agrega `complementairy/` a `.git/info/exclude`; las notas quedan en su copia y no van a commit. Las reglas del proyecto (su estilo, sus pruebas, su guía para contribuir) ganan a estas.

### El mapa de un proyecto que ya tiene código

Si hay código y falta `complementairy/architecture.md`, arma el mapa en ese mismo chat, sin que te lo pidan, también si complementAIry ya estaba puesto de antes. Díselo en una línea y encárgaselo a una subagente en segundo plano, mientras sigues con la persona. Lee el README, los documentos, las specs que ya haya, la configuración, las carpetas y el historial; del código, lo justo para saber qué hace cada parte. No abre archivos con contraseñas o claves.

Deja tres documentos en `complementairy/`, cortos:

- `purpose.md`: para qué es el proyecto, según lo que dice de sí mismo.
- `architecture.md`: una tabla con cada parte, qué hace, en qué carpeta está y si ya tiene spec.
- `tech.md`: con qué está hecho, cómo se corre y cómo se prueba.

Cada uno empieza con «*Borrador: leído del proyecto el <fecha>, sin confirmar.*» y dice de qué archivo salió cada cosa. Cuenta lo que el código **hace**, que puede no ser lo que debería hacer: lo que parezca un error va aparte, como duda. Lo que no se pudo saber, se dice. Si uno de esos documentos ya existe, no lo cambies: muestra qué le sumarías.

Al terminar, muéstrale en pocas líneas qué partes encontraste y cuáles no tienen spec, y pregúntale qué está mal.

**Con el propósito confirmado, la persona marca de qué partes quiere la spec ya.** Es una pregunta de selección múltiple, con sobre; si hay más de cuatro partes, junta las parecidas. Por cada una que marque, entrevístala sobre qué se hará en ella y escribe la spec, corta o detallada según lo que pida esa parte. Las que no marque se quedan sin spec hasta que se vayan a tocar: a fondo se mira solo la parte que se va a tocar.

## Cada chat nuevo

**Con la pregunta de temas armada**, que trae el recordatorio del inicio:

1. Es tu primera respuesta, sea cual sea el primer mensaje. Pasa cada cuestionario a la herramienta de preguntas sin cambiarlo. Si cambias un encabezado o una opción, el control no la reconoce y pide sobre.
2. Arriba del selector van, tal como vienen, la explicación de cada pregunta y en qué quedó cada tema abierto.
3. Antes solo puedes lanzar subagentes. Si no cupo en el recordatorio, lee únicamente el archivo que te indica.
4. Si el primer mensaje trae un tema nuevo, cuenta ya como elegido: dilo en una línea, sin tocar la pregunta.
5. Si te avisan que algo cambió desde el cierre, muéstrala igual y dilo en una línea.

**Sin pregunta armada** (el primer chat de un proyecto, o el archivo está roto): lee lo pendiente (el handoff, las specs y, si existe, la hoja de ruta) y ármala tú, con el formato de `close-and-cut.md`. Lleva sobre, como cualquier otra. Si no hay nada pendiente, no inventes temas: pregúntale qué quiere lograr, en el selector, con «Verlo después» y «Explicar mejor».

**Cuando elija:**

1. Dile qué seguirías primero, o avísale si los temas están muy separados. En esta pregunta puedes, porque no lleva sobre.
2. Lanza `complementairy:plan-reviewer` en segundo plano, con los temas abiertos y los nuevos. Nada espera su informe: si encuentra algo, va en el cuestionario siguiente.
3. Lee el handoff y arranca por el primer paso. Lo aprobado y sin hacer va antes que cualquier pregunta nueva. Si crees que algo lo frena, compruébalo ahora; si no lo frena, hazlo. Si algo del handoff contradice un documento, manda el documento, y se lo dices.
4. Lanza de fondo cada función o archivo que ya tenga lo suyo decidido, sea o no de un tema abierto. Lanza también una subagente por tema abierto que prepare sus preguntas en un archivo: qué es, un caso inventado, qué falta, por qué ahora y lo que gana y pierde cada opción. Repasa qué más se puede lanzar al empezar, con cada informe y después de cada cuestionario.

## Los temas

- Un tema es algo que hay que **decidir**. Lo que ya se puede construir no es un tema: se construye.
- Los abiertos siguen solos de un chat al otro. La persona puede sumar o cerrar temas cuando quiera.
- Al terminar cada cuestionario, salvo en el corte, sigue con el tema más parecido al que venían tocando, sin esperar que escriba.
- La cola se toca en todo chat y no sale como opción entre los temas.

## Una sola sesión por carpeta

Con otra ventana abierta en la misma carpeta, los mensajes de esta se frenan. Se cierra la otra o, si ya no está, la persona escribe `/complementairy:take-folder`, solo. No toques el archivo donde se anota la sesión.

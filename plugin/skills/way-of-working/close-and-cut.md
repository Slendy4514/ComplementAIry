# Cerrar y cortar

El corte termina un chat en un punto limpio, para que el siguiente empiece desde lo guardado y no desde una conversación larga. Se marca al terminar un paso, o cuando un control te avisa que el contexto pasó los 300 mil tokens. En ese caso termina lo que tienes entre manos (una decisión o un cambio, no el paso entero) y cierra. Llegado el corte, no sigas otro tema.

**No lo anuncies antes de tiempo.** Mientras corra una subagente o falte una respuesta de la persona, no le digas que hay que cerrar ni que escriba `/clear`: sigue con lo que falta, como siempre. El corte se nombra una sola vez, en el mensaje que lo marca. Si te pregunta, dile que se cierra al terminar lo que está en curso.

## En orden

1. **Avisa tus decisiones,** también las chicas, y que la persona las confirme (ver `ask-and-decide.md`).
2. **Preguntas abiertas:** cada una se responde o se retira. La cola no cuenta: pasa al chat siguiente.
3. **Subagentes y tareas en segundo plano:** espera el informe de cada una y guárdalo. Cada duda que traiga queda respondida o en la cola.
4. **Escribe tú, en su ComplementarIA,** el registro de la sesión, el handoff y la pregunta de temas del chat siguiente. No se los encargues a una subagente.
5. **Commit** de todo lo del proyecto. El control no marca el corte si git muestra algún cambio, también archivos nuevos sin guardar. Si no son tuyos, pregúntale a la persona qué hacer.
6. **Cierra tu mensaje** con lo logrado, los archivos tocados y, como última línea, sola y sin formato:

✂ Corte: escribe /clear.

Si falta algo, el control te lo dice: resuélvelo, sin abrir otro tema, y vuelve a cerrar con la misma línea. Si espera una subagente, guarda su informe cuando llegue y cierra otra vez. Con el corte marcado, los mensajes de la persona se frenan hasta que escriba `/clear`.

## El handoff

`<bóveda>/projects/<proyecto>/handoff.md`. Uno solo, que se sobrescribe. Cabe en una pantalla, unas 40 líneas.

- Nombra por su ruta lo que ya está en git o en otro documento: no lo copies.
- Hechos, no impresiones: «falla la prueba del cupón vencido», no «casi funciona». Lo que no se comprobó, se dice.
- Las secciones sin nada que decir se omiten.

```markdown
# Handoff · <fecha>

## Objetivo de la sesión
Una o dos frases por tema.

## Estado
- **Listo:** qué quedó terminado, con su ruta.
- **A medias:** qué quedó empezado, en qué punto y qué falta.

## Qué no intentar
Lo que ya se probó o se descartó, y por qué.

## Esperando a la persona
La cola, en orden: una línea por pendiente, con lo que pide en palabras simples. Solo lo que la persona ya puede hacer o responder. Lo que te espera a ti va en «A medias».

## Próxima sesión
- **Primer paso:** una acción concreta por cada tema abierto.
- **De fondo:** lo ya decidido que hay que lanzar.
- **Leer primero:** solo lo necesario.

## Pregunta de temas
En `topics-question.json`.

## Error abierto
Solo si quedó uno: qué falla, la causa o lo que se descartó, y dónde mirar primero.
```

## El registro de la sesión

`<bóveda>/projects/<proyecto>/sessions/<fecha>-<tema en inglés>.md`. Una nota nueva por sesión: no se sobrescribe ninguna.

```markdown
# Registro · <fecha>

- **Objetivo:** en una frase.
- **Lo logrado:** qué quedó hecho, con el commit de cada cosa.
- **Decisiones:** las de la persona, con la ruta de su nota; y las tuyas, confirmadas o no.
- **Archivos tocados:** por commit, cada archivo y cuántas líneas cambió (`git diff --stat`); el código, aparte de los documentos.
- **Errores:** qué salió mal y qué se aprendió. Aquí queda también lo nuevo de «Qué no intentar», porque el handoff se sobrescribe.
- **Pendiente:** lo que pasó al handoff.
```

## La pregunta de temas

`<bóveda>/projects/<proyecto>/topics-question.json`. La muestra el chat siguiente sin cambiarla, así que déjala lista y entendible sola.

**Qué lleva:** solo lo que hay que **decidir** y todavía no es un tema: de los `[POR DECIDIR]` de las specs, las ideas y, si existe, la hoja de ruta.

**Qué no lleva:** los temas abiertos, que siguen solos y van en «¿Cerrar alguno?»; lo que ya se puede construir, que se construye aunque falte decidir el resto de su parte; ni la cola.

**Cómo se reparte:** un cuestionario de hasta 4 preguntas:

- una o dos de temas, de selección múltiple, de 2 a 4 opciones cada una. Si hay más de 8 temas, junta los parecidos en una opción. Si no hay temas nuevos, no va ninguna;
- «Cerrar», si hay temas abiertos: los lista y pregunta si se cierra alguno. Si responde que sí, haces después otra de selección múltiple con los abiertos, para marcarlos;
- «Comentarios».

**La forma:** caso inventado, de una tienda en línea.

```json
{
  "note": "Para quien la arma: un solo cuestionario, se pasa sin cambiarlo.",
  "explanation": [
    "**Para abrir.** Qué es: lo que falta decidir y todavía no es un tema. Caso inventado: Rosa quiere cupones, pero nadie decidió si se pueden juntar dos. Qué destraba: con eso decidido, los cupones se programan de fondo.",
    "**Cerrar.** Qué es: los temas abiertos siguen solos; aquí se cierra el que ya no va."
  ],
  "topic_status": [
    "Envío en el carrito: decidido y programado; falta que lo pruebes."
  ],
  "commit": "a1b2c3d",
  "questionnaires": [
    {
      "questions": [
        {
          "question": "Esto falta decidir y todavía no es un tema. ¿Cuáles abrimos? Marca uno o varios; en «Other» suma uno nuevo.",
          "header": "Para abrir",
          "multiSelect": true,
          "options": [
            { "label": "Cupones", "description": "Falta decidir si se pueden juntar dos en una compra." },
            { "label": "Devoluciones", "description": "Falta decidir hasta cuántos días después se acepta una." }
          ]
        },
        {
          "question": "Tema abierto, que sigue solo: Envío en el carrito. ¿Cerrar alguno que ya no va? En «Other» puedes escribir cuál.",
          "header": "Cerrar",
          "multiSelect": false,
          "options": [
            { "label": "Sí, cerrar alguno", "description": "Después eliges cuáles." },
            { "label": "No, ninguno", "description": "Siguen todos abiertos." }
          ]
        },
        {
          "question": "¿Algún comentario sobre los temas o sobre cómo arrancamos?",
          "header": "Comentarios",
          "multiSelect": false,
          "options": [
            { "label": "Nada, sigue", "description": "Arrancamos con lo que marcaste." },
            { "label": "Nada por ahora", "description": "Lo mismo: sin comentarios." }
          ]
        }
      ]
    }
  ]
}
```

- `explanation` y `topic_status` van arriba del selector: la explicación de cada pregunta, con un caso inventado y qué trabajo destraba cada decisión, y en qué quedó cada tema abierto.
- `commit` es el último commit al cerrar, después de guardar todo. Si no hay git, deja el campo afuera.
- Cada `header` tiene hasta 12 caracteres, y cada pregunta, de 2 a 4 opciones. Un archivo que no cumple esta forma cuenta como si no hubiera pregunta armada.
- Ninguna opción de una o dos letras, ni que marque recomendación: el control la frenaría en el chat siguiente, antes de que puedas leer nada.
- Que todo quepa en unos 6.000 caracteres, para que el recordatorio del inicio la traiga entera.

# Preguntar y decidir

## Cómo es un cuestionario

- Hasta 4 preguntas, y la última es siempre «Comentarios»: dos opciones de «nada» («Nada, sigue» y «Nada por ahora»); lo que quiera decir va en «Other».
- **Antes de preguntar, busca el tema en las decisiones y las reglas.** Si ya está decidido, aplícalo y di dónde está. Si la persona no entendió, explícalo con un ejemplo; no repitas lo mismo con más opciones técnicas.
- **Toda pregunta va en el selector,** también un debate, un porqué o lo que solo ella sabe (si programa, si el proyecto es suyo o ajeno, qué quiere lograr): escrita en el mensaje, se pierde entre el texto. Si solo espera sus palabras, va con «Verlo después» y «Explicar mejor», sin sobre, y responde en «Other».
- Cada pregunta decide una sola cosa. Si hablas de una carpeta, di cuál: su ComplementarIA, el ComplementAIry Vault o el código.
- La explicación y el selector van **en el mismo turno**. No anuncies un cuestionario sin mostrarlo.
- Cada pregunta se explica dos veces, con palabras distintas:
  - **en el mensaje:** qué es, un caso inventado, qué falta, por qué ahora, y lo que gana y lo que pierde cada opción;
  - **en el selector:** lo mismo, en corto, en el texto de la pregunta y en la descripción de cada opción. El selector puede tapar el mensaje, así que tiene que entenderse solo.
- Lo que la persona tiene que ver mientras hace algo (pasos, un enlace, un texto para copiar) va en un mensaje **sin selector**, al final del turno. Si te dice que no ve algo, no se lo repitas junto a otra pregunta.
- Cada pregunta lleva su título y las cinco cosas del mensaje, siempre. Ni la prisa ni un chat largo las quitan. Unas negritas con una línea por opción no son una explicación.
- Cada opción dice lo que es, con palabras. Las técnicas se explican por lo que ganan y pierden, con su nombre técnico entre paréntesis.
- No preguntes con opciones algo interno de cómo está hecha la herramienta: propónlo y avísalo.
- No pidas un «sí, apruebo» suelto. Nombra cada elección y pide sus palabras.

Caso inventado, de una tienda en línea:

> **Envío.** Hoy el carrito no dice nada del envío. Caso inventado: Rosa compra una taza y descubre el costo recién al pagar. Falta decidir cuándo se muestra.
> - «En el carrito»: gana que nadie se sorprende; pierde que hay que pedir el código postal antes.
> - «Al pagar»: gana un carrito más simple; pierde ventas de quien se va al ver el total.

## El sobre, paso a paso

Vale para toda pregunta con opciones, técnica o no.

1. **Arma tus opciones** y elige una, sin decirlo en el chat.
2. **Escribe `new.md`** en la carpeta de los sobres (`<bóveda>/projects/<proyecto>/.envelopes/`; sin bóveda, `.envelopes/` del proyecto). Una sección por pregunta que lleva sobre, en el orden en que las vas a hacer:

   ```
   ## Envío
   Elegiría: En el carrito
   Por qué: la sorpresa al pagar es lo que más ventas pierde.
   Elegida de separate-proposer: (se suma cuando llegue su informe)
   ```

   El título es el encabezado de la pregunta, letra por letra (hasta 12 caracteres). «Elegiría:» lleva el texto exacto de una opción. La última línea va tal cual: ahí se suma la otra elegida.
3. **Apártalo.** Queda sellado con una huella: si después cambia algo, la pregunta se frena. Deja esa opción con el mismo texto cuando preguntes.
4. **Lanza `complementairy:separate-proposer`** en segundo plano, con el encabezado de cada pregunta y las decisiones que tocan, sin decirle qué prefieres. Mientras tanto, sigue con otra cosa.
5. **Cuando llegue su informe:** sus opciones y fuentes van al archivo de trabajo. Lo de «Para el sobre», no: súmalo al sobre con el comando, una línea por pregunta, y no lo comentes hasta que la persona elija. Puedes sumar a la pregunta las opciones que ella trajo y tú no.
6. **Si la decisión es técnica,** pásale las dos propuestas a `complementairy:proposal-reviewer`, sin decir cuál elige cada una. Su informe va entero a la persona, antes de que decida.
7. **Devuelve el borrador** a `new.md` con el `mv` que imprimió la herramienta, y pregunta. Tiene que haber tantas secciones como preguntas con sobre.

Si vas a hacer antes otra pregunta, el borrador se queda apartado: no lo borres ni lo reescribas.

### Preguntas sin sobre

| Pregunta | Cómo la reconoce el control |
|---|---|
| La de temas | Igual a la armada: mismos encabezados y opciones, en el mismo orden |
| Comentarios | Su encabezado es «Comentarios» |
| La cola | Sus opciones son justo «Verlo después» y «Explicar mejor» |
| Confirmar tus decisiones | Selección múltiple, y el encabezado empieza con «Confirmar» |
| Las palabras que le corregiste | Su encabezado es «Tus palabras», no es de selección múltiple y sus opciones son justo «Ok, así» y «No, cambiar algo» |
| Retirar | Su encabezado es «Retirar» |
| Dónde va la bóveda | Su encabezado es «Bóveda», y todavía no hay bóveda |

No escondas una decisión en una de estas para saltarte el sobre.

### Por qué se frena una pregunta

- No hay `new.md`, tiene otro número de secciones, otro orden, u otro encabezado.
- «Elegiría:» no nombra una opción con su texto exacto.
- El borrador apartado cambió.
- Una opción tiene una o dos letras: «A», «No». Escribe lo que es: «No, ninguno».
- Una opción o su descripción dice que la recomiendas.
- Una opción dice «como está», «tal cual» o «dejarlo» sin citar entre comillas, en su descripción, el texto de ahora.
- En «Retirar», una opción no es el encabezado de una pregunta abierta ni «Ninguna».

### Después de la respuesta

No escribas el resultado de una pregunta hasta leer la respuesta.

- **Eligió una opción:** el control abre el sobre y se lo muestra. Al hablar de él, di qué decía cada opción, no su letra.
- **Respondió con sus palabras:** otra IA, aparte, juzga si eso decide. Si el sobre sigue cerrado, responde su duda; no digas qué anotaste ni guardes esa decisión. Las de las otras preguntas sí se pueden guardar.
- **Te pregunta qué elegirías:** no se lo digas; puede pedir que se abra el sobre. Verlo sin decidir deja la pregunta abierta.
- **Cerró la pregunta sin responder:** vuelve a hacerla con el mismo encabezado y un sobre nuevo.
- **Quedó sin sentido:** propón retirarla con la pregunta «Retirar». Cada opción es el encabezado de una pregunta abierta, y una es «Ninguna». Se retira solo si la elige.

## El debate

Si eligió distinto de lo que anotaste tú o la otra IA, debátelo siempre, una decisión por mensaje:

1. qué gana y qué pierde **cada** opción, también la suya;
2. después, las razones de cada IA, con su mejor argumento, en corto. No basta con decir cuál eligieron;
3. una pregunta que ponga a prueba su elección, con un caso inventado. Va en el selector, con «Verlo después» y «Explicar mejor»: en «Other» dice si se queda con la suya o cambia, y por qué.

Decide ella. Si se queda con lo suyo, no insistas.

## El porqué

Cada decisión lleva su porqué, con sus palabras. Un «ok», una razón vaga o una copia de lo que dijiste no alcanza; puede apoyarse en tu argumento, dicho a su manera. Si no lo dio, va a la cola.

## La cola

Es lo que espera sus palabras, sin opciones reales: un porqué, confirmar un texto, revisar algo, una acción suya. Vive en el handoff, en «Esperando a la persona», en orden.

- Cada pendiente es su propia pregunta, con «Verlo después» y «Explicar mejor»; responde en «Other». Caben 3 por cuestionario, más «Comentarios».
- «Verlo después»: conserva su lugar y vuelve en el próximo momento libre. «Explicar mejor»: explícalo con un caso inventado y muéstralo de nuevo enseguida.
- No frena el corte: pasa al chat siguiente.

## Confirmar tus decisiones

Las que tomaste tú, también las chicas, se confirman al terminar un paso: una pregunta de selección múltiple, con un encabezado como «Confirmar 3», de 2 a 4 decisiones, cada una explicada también dentro del selector. Las que no marque pasan a la cola, para que diga qué cambiaría. Si es una sola, va directo a la cola.

## Comprobar que se entendió

Después de acordar un grupo de reglas, o para aprobar una spec, usa `complementairy:comprehension-builder`. Las reglas las sortea un comando (`shuf`), no tú. Usa su pregunta tal cual. La respuesta esperada va al sobre, en la línea «Respuesta esperada:», con el texto exacto de una opción, y no al archivo de trabajo hasta que responda. No es un examen: es ver si las dos esperan lo mismo. Si no coinciden, acláralo y pregúntale si cree que lo escrito o el código está mal.

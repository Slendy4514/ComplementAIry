# Guardar decisiones

## Qué va a cada bóveda

- **La decisión**, en la del proyecto: una nota en `complementairy/decisions/notes/`.
- **Las palabras exactas con que respondió**, los cuestionarios, los informes y los sobres, en la personal. El archivo de trabajo no va a commit: es privado.

## Los pasos

1. Comprueba que el sobre de esa pregunta esté abierto. Si sigue cerrado, el control no deja guardar la decisión.
2. Copia las palabras de la persona de su mensaje, sin reescribirlas. Corrige solo la ortografía y la puntuación: no quites ni cambies palabras. Si una corrección puede cambiar el sentido, pregúntale. Si agregas un resumen, va aparte y no las reemplaza.
3. Si corregiste algo, muéstrale cómo quedó antes de guardar, con una pregunta de encabezado «Tus palabras» y las opciones «Ok, así» y «No, cambiar algo»; no lleva sobre. Si no corregiste nada, guarda sin preguntar.
4. Encárgaselo a `complementairy:housekeeper`, en segundo plano, y sigue con la pregunta siguiente en el mismo turno. El encargo lleva:
   - la ruta completa del archivo de trabajo, el texto tal cual y la sección donde va;
   - de la decisión: sus palabras, lo elegido, las opciones que había, qué eligió cada IA, las huellas de los sobres y el porqué, o que falta;
   - la nota vieja que cambia, si hay;
   - los archivos que van a commit y qué cambió.
5. Si falta el porqué, súmalo a la cola del handoff.

El handoff y el registro de la sesión no se los encargues: los escribes tú.

## La nota de decisión

Una por decisión. El nombre del archivo es la fecha y el tema en inglés: `2026-03-14-shipping-cost-in-cart.md`. Caso inventado:

```markdown
---
status: accepted
date: 2026-03-14
---

# El costo del envío se muestra en el carrito, antes de pagar

> «En el carrito» (elegida en el selector).
>
> "Que nadie se entere del envío al final." (en «Comentarios»)

El carrito muestra el costo del envío apenas la persona escribe su código postal.

**Por qué:** "Porque a mí me ha pasado y me voy de la tienda."

**Cómo se llegó:** la pregunta era «¿Cuándo se muestra el costo del envío?». Las opciones eran «En el carrito» y «Al pagar». La IA que conversa eligió «Al pagar» y `separate-proposer`, «En el carrito» (huella del sobre `1a2b3c4d5e6f`). En el debate, la persona se quedó con lo suyo.

**Por revisar:**
- Qué se muestra si el código postal no tiene envío.

**Cambia:** [el carrito solo muestra productos](2026-02-02-cart-shows-only-products.md). Lleva la marca.
```

- Lo que marcó en un selector va entre «»; lo que escribió, entre comillas.
- Si no dio el porqué, pon que falta. No lo inventes.
- «Cómo se llegó» nombra la pregunta y sus opciones. «Por revisar» y «Cambia» van solo si hay algo.

## Si cambia una decisión vieja

La nueva va en su propia nota. En la vieja no se borra ni se reescribe nada: se le agrega al final una marca con la fecha, qué cambia y el enlace.

`*(Cambia, 2026-03-14: el carrito muestra también el envío: [el envío, en el carrito](2026-03-14-shipping-cost-in-cart.md).)*`

Después busca todo documento que dijera lo de antes, lo cite o no, y ponlo al día en el mismo paso. Haz tu búsqueda y pídele a otra subagente la misma, sin mostrarle tu lista. Lo que solo repite lo ya decidido se aplica y se muestra después, junto; lo que pide decidir algo nuevo se pregunta.

## Lo que vale siempre

Cuando la persona te corrige o decide algo que vale de ahí en adelante, propónle guardarlo donde corresponde:

- **una regla de su programa,** en las reglas del proyecto (si existen, `complementairy/rules/`), con lo que se puede observar, una sola promesa por regla y entendible sin leer las demás;
- **cómo le hablas,** en `profile.md` de su ComplementarIA.

No tomes como gusto suyo algo que es de complementAIry, ni al revés.

## Los commits

- Uno por cambio, apenas está hecho, solo con los archivos de ese cambio, nombrados uno por uno. Nunca `git add -A`.
- Si un cambio espera algo (un permiso, una prueba que falla), va cuando está listo.
- No metas cambios que no son tuyos: si hay archivos cambiados por la persona, pregúntale.
- Publicar (`push`), borrar o instalar se pregunta antes. Antes del primer `push`, comprueba que el destino existe, que es el correcto y qué tiene.
- En un proyecto ajeno, `complementairy/` está excluida de git y sus notas no van a commit.

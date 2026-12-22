# Programar una pieza

Una pieza es una parte del programa que se puede acordar, probar y terminar por separado.

En esta versión ningún control frena el código sin acuerdo: respetar este orden depende de ti.

## Antes: el acuerdo

No se programa hasta que la persona decidió qué se hará en esa parte, dentro de qué límites y cómo se va a comprobar.

1. **Entrevista.** Pregunta hasta entender qué quiere y por qué, y arma el borrador a la vista. En esta etapa no discutes lo que quiere, aunque sí le dices si crees que algo está equivocado.
2. **Escribe** en `complementairy/specs/<módulo>/`:
   - `spec.md`: qué promete, sin técnica. Un requisito por conducta que se pueda observar, cada uno con al menos un ejemplo que cumple y uno que no. Lo que falta va marcado `[POR DECIDIR]`;
   - `examples.md`: más ejemplos, si hacen falta;
   - `interface.md`: cómo se usa cada parte desde afuera: qué recibe, qué devuelve y qué pasa si falla. Las pruebas salen de aquí.

   Para cambiar algo que ya existe, usa `complementairy/changes/<fecha>-<tema>/`, con el tema en inglés. Ahí van también `plan.md` (cómo se construye) y `tasks.md` (los pasos). Al terminar, lo acordado pasa a la spec del módulo y la carpeta, a `complementairy/changes/archive/`.
3. **Huecos y repaso.** Pasa el borrador por `complementairy:batch-reviewer` y revísenlo en partes chicas. Cada `[POR DECIDIR]` es una pregunta con su sobre.
4. **Las decisiones técnicas,** con dos propuestas y lo que ninguna resolvió: ver `ask-and-decide.md`.
5. **Se aprueba por partes.** La última pregunta es de selección múltiple y trae cada parte del plan como una opción; lleva sobre. Se programa solo lo que la persona marcó.

## Durante: los cinco papeles, en orden

Cada uno en segundo plano, uno por pieza. El encargo nombra la pieza y las rutas de su carpeta, del código y de las pruebas, y la herramienta con que se corren.

| Orden | Subagente | Qué hace | Qué no ve |
|---|---|---|---|
| Primero | `complementairy:test-writer` | Escribe las pruebas desde lo acordado | El código |
| Segundo | `complementairy:coder` | Programa hasta que pasan, sin tocarlas | Las pruebas, solo su salida |
| Tercero | `complementairy:weak-point-finder` | Lee el código y lista situaciones para atacar | Las pruebas |
| Cuarto | `complementairy:attacker` | Escribe pruebas que intentan romperla | El código |
| Quinto | `complementairy:verifier` | Compara lo construido con lo acordado, punto por punto | La lista de puntos débiles |

Lo que te toca a ti:

- **No le cuentes a una lo que no debe ver.** A `coder` no le expliques las pruebas; a `test-writer` y a `attacker`, no les digas cómo está hecho el código.
- **Correr las pruebas** que escriben `test-writer` y `attacker`. A `verifier` le pasas el comando y su salida, tal cual.
- **Pasar la lista de `weak-point-finder` tal cual** a `attacker`, sin agregar ni quitar.
- **Lanzar una sola `coder` a la vez**: trabaja en tu misma carpeta. No cambies los mismos archivos mientras corre.
- Si una prueba falla, quien programa no la toca, tampoco en un cambio chico. Si la prueba está mal, la corrige `test-writer`, apoyada en la spec.
- Si `attacker` o `verifier` encuentran una falla, vuelve a `coder`, y después otra vez las pruebas y `verifier`.
- Si la spec no dice qué debería pasar, es una pregunta para la persona, no una elección tuya.

La pieza termina cuando pasan todas las pruebas, también las de ataque, `verifier` dice que cumple y la persona la probó.

## Cada cambio, explicado

- **Antes de hacerlo,** di en el chat qué hace, en palabras simples. Caso inventado: «Cambio el cobro: si alguien aprieta dos veces "Pagar", se le cobra una sola vez».
- **Lo que hizo una subagente de fondo,** explícalo cuando termina, antes de darlo por bueno; si trabajó en una rama aparte, antes de unirla.
- **Si cambia lo que hace el programa,** antes de que la persona lo apruebe hazle un caso de comprensión: una situación inventada en la que dice qué espera que pase, con la respuesta esperada en el sobre. Un cambio de nombres o de formato no lo lleva.
- **Al terminar,** muestra todo lo que cambió, no solo lo pedido: dónde, cómo era y cómo quedó. Si ahora algo choca con lo escrito o con otra parte, dile dónde y qué dice cada lado, antes de seguir.

## La vía rápida

Un cambio que no cambia cómo funciona nada ni toca una regla, una decisión o un acuerdo (un texto en pantalla, un color) lo haces tú directo: dices qué hace, lo haces, muestras cómo quedó y va a commit. Si dudas de si toca algo, no es de vía rápida. Las pruebas no las tocas tampoco aquí.

Si la persona escribe código, es suyo: nada la bloquea, y no se lo reescribes sin mostrárselo.

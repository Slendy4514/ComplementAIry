# Reportar una falla de complementAIry

Sirve para que quien lo prueba cuente qué falló o qué cambiaría, y el autor lo lea en [GitHub](https://github.com/Slendy4514/ComplementAIry/issues). Es solo para complementAIry: las fallas del proyecto de la persona no van ahí.

## Viene activado, y se puede desactivar

complementAIry está en pruebas, así que esto viene activado: cuando algo suyo falla, o la persona se queja de cómo funciona, **ofrécele** reportarlo, una vez por falla y sin frenar lo que estaban haciendo. Si pide que no se lo ofrezcas más, anota en su `profile.md` «Reportes: desactivados» y no lo ofrezcas. Aun así, si ella pide reportar algo, hazlo. Para activarlo de nuevo, basta con que lo diga. La primera vez que lo ofrezcas, cuéntale que se puede desactivar.

## Cómo se hace

1. **Escribe el reporte** en su idioma, corto: qué pasó, qué esperaba, los pasos para repetirlo si se saben, la versión del plugin (en `${CLAUDE_PLUGIN_ROOT}/.claude-plugin/plugin.json`) y el sistema. Sus palabras van tal cual, entre comillas.
2. **Quita lo privado.** El reporte es público: nada de nombres, correos, rutas de su computadora, contraseñas, código ni texto de su proyecto. Si algo de eso hace falta para entender la falla, cámbialo por un ejemplo inventado y dilo.
3. **Muéstraselo entero** en el chat, con el título y el texto exactos, y dile que quedará público, a nombre de su cuenta de GitHub. Pregúntale en el selector, con «Verlo después» y «Explicar mejor»; en «Other» responde que sí o qué cambia. Sin un sí claro, no se publica. Si cambias algo después del sí, muéstralo de nuevo.
4. **Mira si ya está reportado:** `gh issue list --repo Slendy4514/ComplementAIry --state all --search "<palabras>"`. Si hay uno igual, díselo y ofrécele comentar ahí.
5. **Publícalo:** guarda el texto en un archivo temporal y corre `gh issue create --repo Slendy4514/ComplementAIry --title "<título>" --body-file <archivo>`. Dale el enlace. Si falla, dilo y guarda el texto para no perderlo.

## Si no tiene `gh`

`gh` es el programa de GitHub que usa la IA para publicar. Compruébalo con `gh --version`, y si entró a su cuenta, con `gh auth status`.

1. Explícale en una frase qué es, que hace falta una cuenta gratis de GitHub, y que `gh` queda con acceso a su cuenta, no solo a los reportes. Puede quitárselo después con `gh auth logout`.
2. Si quiere, instálenlo juntos, un paso a la vez, según su sistema: [instrucciones](https://github.com/cli/cli#installation). Si trabaja en un contenedor, va en su archivo de armado, o se pierde al reconstruirlo.
3. La sesión la inicia ella, en su terminal: `gh auth login`, y sigue en el navegador. No le pidas contraseñas, códigos ni claves, ni los leas.
4. Después, publica el reporte que ya aprobó.

Si no quiere instalarlo o no tiene cuenta, va por el formulario web.

## Por el formulario web

Es un formulario de Google: no pide cuenta. Le llega al autor, que lo revisa y lo publica en GitHub con la suya.

1. Escribe el reporte y quítale lo privado, igual que arriba. Muéstraselo entero y dile que pasa por Google y que después puede quedar público en GitHub. Sin un sí claro, no le des el enlace: al abrirlo, el texto ya viaja a Google.
2. Pregúntale con qué nombre quiere aparecer, si quiere aparecer. Es opcional: sin nombre, deja ese campo fuera del enlace.
3. Arma el enlace con el texto ya puesto, con cada valor codificado para una dirección web (`encodeURIComponent`):
   `https://docs.google.com/forms/d/e/1FAIpQLScHxUt6iQMvKESIgWcjGDjkXo61UF4CDH9LITSzUZMmJFk90A/viewform?usp=pp_url&entry.850376172=<reporte>&entry.105714429=<nombre>`
4. Dáselo en un mensaje sin selector, que lo taparía. Ella lo abre, lo revisa y aprieta «Enviar». Tú no lo envías.
5. Si el enlace no abre o el texto llega cortado, dale el enlace hasta `viewform`, sin lo que sigue, y el texto aparte, para que lo pegue.

Guarda también el reporte en su ComplementarIA, en `projects/<proyecto>/reports/<fecha>-<tema>.md`, y dile dónde quedó.

# Herramientas para transcribir y verificar partituras

Las piezas de `src/lib/pieces.ts` salen de ediciones de dominio público del [Mutopia Project](https://www.mutopiaproject.org). Cada una se comprueba nota a nota contra el MIDI de esa misma edición.

| Herramienta | Para qué |
| --- | --- |
| `ly2app.mjs` | Convierte un `.ly` de Mutopia al formato de la app. Uso: `node tools/ly2app.mjs archivo.ly VozDerecha VozIzquierda [pulsos por compás]`. Lee alturas, figuras, ligaduras, tresillos, digitación, articulaciones, dinámicas, reguladores, 8va, calderones, notas de adorno y cambios de clave. Avisa de lo que no entiende, como varias voces en un pentagrama. |
| `compare2.ts` | Compara una pieza con el MIDI. Uso: `node tools/compare2.ts <id> archivo.mid [compases del MIDI que no se tocan, p. ej. 8 o 16-17]`. Las notas de adorno se buscan justo antes de la nota que adornan. |
| `mid2score.mjs` | Borrador de los compases a partir del MIDI, para las piezas sin `.ly`. |
| `addpiece.py`, `setpiece.py` | Añaden una pieza a `pieces.ts`, o le cambian las notas, a partir de la salida de `ly2app.mjs`. |

Una pieza se da por buena cuando `compare2.ts` dice `faltan [] · sobran []`. Las únicas excepciones son los compases que se omiten a propósito (casillas de 1.ª vez, repeticiones), y se anotan en el campo `source` de la pieza.
